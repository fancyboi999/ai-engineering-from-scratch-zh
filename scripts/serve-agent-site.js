const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../vercel.json');
const SITE = path.join(__dirname, '../site');
const ROOT = path.resolve(__dirname, '..');
const handlers = {
  '/api/markdown': require('../api/markdown'), '/api/v1/markdown': require('../api/v1/markdown'),
  '/api/v1': require('../api/v1/index'), '/api/v1/catalog': require('../api/v1/catalog'), '/api/v1/search': require('../api/v1/search'), '/api/v1/resource': require('../api/v1/resource'),
  '/api/mcp': require('../api/mcp'), '/api/not-found': require('../api/not-found'), '/api/page-not-found': require('../api/page-not-found'),
  '/api/og': require('../api/og'),
  '/api/lesson': require('../api/lesson'), '/api/certification': require('../api/certification'),
};

function queryObject(params) {
  const result = Object.create(null);
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    result[key] = values.length === 1 ? values[0] : values;
  }
  return result;
}

function matches(rule, req) {
  return (rule.has || []).every(condition => {
    const insensitive = condition.value.startsWith('(?i)');
    const pattern = new RegExp(insensitive ? condition.value.slice(4) : condition.value, insensitive ? 'i' : '');
    return condition.type === 'header' && pattern.test(req.headers[condition.key] || '');
  });
}

const TYPES = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.md':'text/markdown; charset=utf-8','.txt':'text/markdown','.xml':'application/xml','.py':'text/x-python','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'};

// 按 Vercel 的 has/missing 规则判断请求头和查询参数；命名分组可用于目标地址。
function conditionParams(rule, req, url) {
  const params = {};
  const actual = condition => (condition.type === 'query' ? url.searchParams.get(condition.key) : req.headers[condition.key]);
  for (const condition of rule.has || []) {
    const value = actual(condition);
    if (value == null) return null;
    if (condition.value === undefined) continue;
    const insensitive = condition.value.startsWith('(?i)');
    const source = insensitive ? condition.value.slice(4) : condition.value;
    const match = String(value).match(new RegExp(condition.type === 'query' ? `^(?:${source})$` : source, insensitive ? 'i' : ''));
    if (!match) return null;
    Object.assign(params, match.groups || {});
  }
  return (rule.missing || []).some(condition => actual(condition) != null) ? null : params;
}

// 把 path-to-regexp 风格的 source（:name、:name(正则)、:name*）编译成正则。
function compile(source) {
  const names = [];
  const literal = text => text.replace(/\./g, '\\.');
  let pattern = '';
  let last = 0;
  for (const match of source.matchAll(/:(\w+)(?:\(((?:[^()]|\([^()]*\))+)\))?(\*)?/g)) {
    const before = literal(source.slice(last, match.index));
    names.push(match[1]);
    if (match[2]) pattern += `${before}(${match[2]})`;
    else if (match[3] && before.endsWith('/')) pattern += `${before.slice(0, -1)}(?:/(.*))?`;
    else pattern += `${before}${match[3] ? '(.*)' : '([^/]+)'}`;
    last = match.index + match[0].length;
  }
  pattern += literal(source.slice(last));
  return { names, regex: new RegExp('^' + pattern + '$') };
}

function headerMatch(rule, pathname) {
  if (!/:\w/.test(rule.source)) return new RegExp('^' + rule.source + '$').test(pathname) ? { names: [], match: [] } : null;
  const { names, regex } = compile(rule.source);
  const match = pathname.match(regex);
  return match ? { names, match } : null;
}

function fill(destination, names, match) {
  return names.reduce((out, name, index) => out.replace(`:${name}`, match[index + 1] || ''), destination);
}

function createServer() {
  return http.createServer(async (req, res) => {
    // This server previews a changing checkout. Production cache lifetimes
    // would hide rebuilt HTML and assets behind stale browser responses.
    const setHeader = res.setHeader;
    res.setHeader = function (name, value) {
      return setHeader.call(this, name, name.toLowerCase() === 'cache-control' ? 'no-store' : value);
    };
    res.setHeader('Cache-Control', 'no-store');
    try {
      const url = new URL('http://127.0.0.1' + req.url);
      const isFile = name => {
        const filename = path.resolve(SITE, '.' + name);
        return !name.endsWith('/') && filename.startsWith(SITE + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile();
      };
      const served = name => {
        const pathname = name.split('?')[0];
        return handlers[pathname] || isFile(pathname);
      };
      // 同 Vercel：routes 先于 redirects 匹配，命中 routes 的地址不再跳转。
      let route = null;
      for (const rule of config.routes) {
        const match = url.pathname.match(new RegExp('^' + rule.src + '$'));
        if (!match || (rule.methods && !rule.methods.includes(req.method)) || !matches(rule, req)) continue;
        const target = rule.dest && rule.dest.replace(/\$(\d+)/g, (_, n) => match[Number(n)]);
        // 同 Vercel：check 为 true 且目标不存在时跳过这条规则（连同它的响应头），继续匹配。
        if (rule.check && !served(target)) continue;
        if (rule.continue) {
          for (const [name, value] of Object.entries(rule.headers || {})) res.setHeader(name, value);
          continue;
        }
        route = { rule, target };
        break;
      }
      for (const rule of route ? [] : config.redirects || []) {
        const { names, regex } = compile(rule.source);
        const match = url.pathname.match(regex);
        const params = match && conditionParams(rule, req, url);
        if (!params) continue;
        const destination = Object.entries(params).reduce((out, [name, value]) => out.replace(`:${name}`, value), fill(rule.destination, names, match));
        res.writeHead(rule.permanent ? 308 : 307, { Location: destination + url.search });
        return res.end();
      }
      // The lesson reader resolves local repository sources at /phases or
      // /certifications. Keep the preview on the current checkout.
      if (/^\/(?:phases|certifications)\//.test(url.pathname)) {
        const relative = decodeURIComponent(url.pathname).slice(1);
        const filename = path.resolve(ROOT, relative);
        if (relative.split('/').some(segment => segment === '..' || segment === '.') || !filename.startsWith(ROOT + path.sep) || !/\.(?:md|json|py|ts|js|rs|jl|txt|csv)$/.test(filename) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
          res.writeHead(404); return res.end();
        }
        res.setHeader('Content-Type', filename.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(filename).pipe(res);
      }
      // 同 Vercel：命中 routes 的请求不再套用 headers。
      for (const rule of route ? [] : config.headers) {
        const matched = headerMatch(rule, url.pathname);
        if (!matched || !conditionParams(rule, req, url)) continue;
        for (const header of rule.headers) res.setHeader(header.key, fill(header.value, matched.names, matched.match));
      }
      let destination = url.pathname;
      if (route) {
        if (!route.rule.dest) {
          res.writeHead(route.rule.status || 404, route.rule.headers || {});
          return res.end();
        }
        destination = route.target;
        for (const [name, value] of Object.entries(route.rule.headers || {})) res.setHeader(name, value);
      }
      if (!route && destination === '/') destination = '/index.html';
      // 同 Vercel：重写到不存在的文件时继续匹配后面的规则（例如不存在的术语页落到协商 404）。
      if (!route && !served(destination)) {
        for (const rule of config.rewrites) {
          const current = destination.split('?')[0];
          const match = /:\w/.test(rule.source) ? current.match(compile(rule.source).regex) : rule.source === current && [];
          if (!match || !matches(rule, req)) continue;
          destination = fill(rule.destination, compile(rule.source).names, match);
          if (served(destination)) break;
        }
      }
      const target = new URL(destination, 'http://127.0.0.1');
      const directory = path.resolve(SITE, '.' + target.pathname);
      if (directory.startsWith(SITE + path.sep) && fs.existsSync(directory) && fs.statSync(directory).isDirectory()) {
        target.pathname = target.pathname.replace(/\/$/, '') + '/index.html';
      }
      for (const [key, value] of target.searchParams) url.searchParams.append(key, value);
      req.query = queryObject(url.searchParams);
      if (handlers[target.pathname]) {
        const handler = handlers[target.pathname];
        if (typeof handler === 'function') return await handler(req, res);
        const request = new Request(url, { method: req.method, headers: req.headers, ...(req.method === 'GET' || req.method === 'HEAD' ? {} : { body: req, duplex: 'half' }) });
        const response = await handler.fetch(request, { socket: req.socket });
        res.writeHead(response.status, Object.fromEntries(response.headers));
        return res.end(Buffer.from(await response.arrayBuffer()));
      }
      if (!isFile(target.pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(path.join(SITE, '404.html')));
      }
      if (!res.hasHeader('Content-Type')) res.setHeader('Content-Type', TYPES[path.extname(target.pathname)] || 'application/octet-stream');
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(path.join(SITE, target.pathname)).pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Local preview failed.');
    }
  });
}

if (require.main === module) {
  const port = Number(process.argv[2] || 8795);
  createServer().listen(port, '127.0.0.1', () => console.log(`Agent site preview: http://127.0.0.1:${port}`));
}
module.exports = { createServer };
