const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../vercel.json');
const SITE = path.join(__dirname, '../site');
const ROOT = path.resolve(__dirname, '..');
const handlers = {
  '/api/markdown': require('../api/markdown'), '/api/v1/markdown': require('../api/v1/markdown'),
  '/api/v1/catalog': require('../api/v1/catalog'), '/api/v1/search': require('../api/v1/search'), '/api/v1/resource': require('../api/v1/resource'),
  '/api/mcp': require('../api/mcp'), '/api/not-found': require('../api/not-found'),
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

function compile(source) {
  const names = [];
  const pattern = source.replace(/:(\w+)\(([^)]+)\)/g, (_, name, body) => { names.push(name); return `(${body})`; }).replace(/\.html$/, '\\.html');
  return { names, regex: new RegExp('^' + pattern + '$') };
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
      const url = new URL(req.url, 'http://127.0.0.1');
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
      for (const rule of config.redirects || []) {
        const { names, regex } = compile(rule.source);
        const match = url.pathname.match(regex);
        if (!match || (rule.missing || []).some(condition => url.searchParams.has(condition.key))) continue;
        const destination = fill(rule.destination, names, match);
        res.writeHead(rule.permanent ? 308 : 307, { Location: destination + url.search });
        return res.end();
      }
      for (const rule of config.headers) {
        const matcher = /:\w+\(/.test(rule.source) ? compile(rule.source).regex : new RegExp('^' + rule.source + '$');
        if (matcher.test(url.pathname)) for (const header of rule.headers) res.setHeader(header.key, header.value);
      }
      let destination = url.pathname;
      let routed = false;
      for (const rule of config.routes) {
        const match = url.pathname.match(new RegExp('^' + rule.src + '$'));
        if (match && (!rule.methods || rule.methods.includes(req.method)) && matches(rule, req)) {
          destination = rule.dest.replace(/\$(\d+)/g, (_, n) => match[Number(n)]);
          for (const [name, value] of Object.entries(rule.headers || {})) res.setHeader(name, value);
          routed = true;
          break;
        }
      }
      const isFile = name => {
        const filename = path.resolve(SITE, '.' + name);
        return filename.startsWith(SITE + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile();
      };
      if (!routed && destination === '/') destination = '/index.html';
      if (!routed && !handlers[destination] && !isFile(destination)) {
        const paramMatch = rule => /:\w+\(/.test(rule.source) && url.pathname.match(compile(rule.source).regex);
        const rule = config.rewrites.find(rule => ((rule.source === url.pathname || paramMatch(rule)) && matches(rule, req))
          || (rule.source === '/api/:missing*' && url.pathname.startsWith('/api/')));
        if (rule) destination = fill(rule.destination, compile(rule.source).names, paramMatch(rule) || []);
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
      const type = ({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.md':'text/markdown','.txt':'text/markdown','.xml':'application/xml','.py':'text/x-python','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'})[path.extname(target.pathname)] || 'application/octet-stream';
      res.setHeader('Content-Type', type);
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
