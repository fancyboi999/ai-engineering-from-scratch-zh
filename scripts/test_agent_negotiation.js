const assert = require('node:assert/strict');
const test = require('node:test');
const handler = require('../api/markdown.js');
const versionedHandler = require('../api/v1/markdown.js');

function request(accept, requestPath = '/', method = 'GET', serve = handler) {
  const headers = {};
  let body = '';
  const res = {
    statusCode: 200,
    setHeader(name, value) { headers[name.toLowerCase()] = value; },
    end(value) { body = value || ''; },
  };
  serve({ method, headers: { accept }, query: { path: requestPath } }, res);
  return { res, headers, body };
}

test('serves Markdown for the canonical homepage when preferred', () => {
  const result = request('text/markdown, text/html;q=0.8');
  assert.equal(result.res.statusCode, 200);
  assert.match(result.headers['content-type'], /^text\/markdown/);
  assert.equal(result.headers.vary, 'Accept, Accept-Encoding');
  assert.equal(result.headers['x-api-version'], '1');
  assert.equal(Object.keys(result.headers).some(name => /ratelimit/i.test(name)), false);
  assert.match(result.body, /^---\nagent:\n(?:  \w+: ".+"\n){5}---\n# AI 工程从零开始/);
});

test('keeps HTML when HTML has the higher quality value', () => {
  const result = request('text/html, text/markdown;q=0.5');
  assert.equal(result.res.statusCode, 200);
  assert.match(result.headers['content-type'], /^text\/html/);
  assert.match(result.body, /<html/i);
});

test('returns 406 when the client rejects both supported types', () => {
  const result = request('image/png');
  assert.equal(result.res.statusCode, 406);
  assert.match(result.body, /Not Acceptable/);
  assert.equal(result.headers['content-type'], 'application/problem+json; charset=utf-8');
  assert.deepEqual(JSON.parse(result.body), {
    type: 'about:blank', title: 'Not Acceptable', status: 406,
    code: 'representation_not_supported', detail: '请在 Accept 头中指定 text/html、text/markdown 或 application/json。',
  });
  assert.equal(result.headers['cache-control'], 'no-store');
});

test('returns an agent-readable 404 for an unknown negotiated route', () => {
  const result = request('text/markdown', '/does-not-exist');
  assert.equal(result.res.statusCode, 404);
  assert.match(result.headers['content-type'], /^text\/markdown/);
  assert.match(result.body, /llms\.txt/);
});

test('versioned API keeps the same success and error contract', () => {
  assert.equal(versionedHandler, handler);
  for (const [accept, route] of [
    ['text/markdown', '/'], ['text/html', '/about'],
    ['application/json', '/'], ['application/json', '/missing'],
  ]) {
    const legacy = request(accept, route);
    const versioned = request(accept, route, 'GET', versionedHandler);
    assert.equal(versioned.res.statusCode, legacy.res.statusCode);
    assert.deepEqual(versioned.headers, legacy.headers);
    assert.equal(versioned.body, legacy.body);
  }
});

test('unknown paths preserve HTML and Markdown recovery and offer typed API errors', () => {
  for (const route of ['/missing', 'toString', 'constructor', '__proto__', '/../../README.md']) {
    const html = request('text/html', route);
    assert.equal(html.res.statusCode, 404);
    assert.match(html.headers['content-type'], /^text\/html/);
    assert.match(html.body, /sitemap\.xml/);
    const markdown = request('text/markdown', route);
    assert.equal(markdown.res.statusCode, 404);
    assert.match(markdown.body, /\[课程索引\]\(\/llms\.txt\)/);
    const json = request('application/json', route);
    assert.equal(json.res.statusCode, 404);
    assert.match(json.headers['content-type'], /^application\/problem\+json/);
    assert.equal(JSON.parse(json.body).status, 404);
    assert.equal(JSON.parse(json.body).code, 'resource_not_found');
  }
});

test('explicit rejections take precedence over wildcard preferences', () => {
  for (const accept of ['text/html;q=0, text/markdown;q=0', '*/*;q=0', 'text/*;q=0, */*;q=1']) {
    assert.equal(request(accept).res.statusCode, 406, accept);
  }
  assert.match(request('text/markdown;q=0, */*').headers['content-type'], /^text\/html/);
  assert.match(request('text/html;q=0, text/*').headers['content-type'], /^text\/markdown/);
  assert.match(request('text/*;q=0.2, */*;q=1, text/html;q=0.5').headers['content-type'], /^text\/html/);
  assert.match(request(undefined).headers['content-type'], /^text\/html/);
});

test('GET and HEAD return identical metadata with no HEAD body', () => {
  for (const [accept, route] of [
    ['text/html', '/'], ['text/markdown', '/'], ['text/html', '/missing'],
    ['text/markdown', '/missing'], ['application/json', '/missing'], ['application/json', '/'],
  ]) {
    const get = request(accept, route);
    const head = request(accept, route, 'HEAD');
    assert.equal(head.res.statusCode, get.res.statusCode);
    assert.deepEqual(head.headers, get.headers);
    assert.equal(head.body, '');
  }
});

test('public resource API only permits reads', () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const result = request('text/markdown', '/', method);
    assert.equal(result.res.statusCode, 405);
    assert.equal(result.headers.allow, 'GET, HEAD');
    assert.equal(JSON.parse(result.body).code, 'method_not_allowed');
  }
});

test('returns the page Markdown as JSON when JSON is preferred', () => {
  const json = request('application/json', '/about');
  assert.equal(json.res.statusCode, 200);
  assert.equal(json.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(json.headers.vary, 'Accept, Accept-Encoding');
  const body = JSON.parse(json.body);
  assert.deepEqual(Object.keys(body).sort(), ['markdown', 'path', 'url']);
  assert.equal(body.url, 'https://aieng-zh.cn/about');
  assert.equal(body.markdown, request('text/markdown', '/about').body);
});

test('the deployed routes negotiate unknown paths and the API index', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { once } = require('node:events');
  const { createServer } = require('./serve-agent-site');
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (route, accept) => fetch(base + route, { headers: { accept } });
  const notFoundHtml = fs.readFileSync(path.join(__dirname, '../site/404.html'), 'utf8');
  try {
    for (const route of ['/__agent-404-probe', '/glossary/no-such-term', '/compare/no-such-comparison', '/practice/no-such-problem', '/practice/tracks/no-such-track', '/project/no-such-project/', '/project/no-such-project/no-such-stage/', '/manual-no-such-101.html']) {
      const markdown = await get(route, 'text/markdown');
      assert.equal(markdown.status, 404, route);
      assert.equal(markdown.headers.get('content-type'), 'text/markdown; charset=utf-8', route);
      assert.equal(markdown.headers.get('vary'), 'Accept, Accept-Encoding', route);
      const text = await markdown.text();
      assert.match(text, /^# 页面不存在/, route);
      assert.match(text, /\(\/llms\.txt\)[\s\S]*\(\/sitemap\.xml\)/, route);
      const json = await get(route, 'application/json');
      assert.equal(json.status, 404, route);
      assert.equal(json.headers.get('content-type'), 'application/problem+json; charset=utf-8', route);
      assert.equal((await json.json()).code, 'resource_not_found', route);
      const html = await get(route, 'text/html');
      assert.equal(html.status, 404, route);
      assert.equal(await html.text(), notFoundHtml, route);
    }
    for (const route of ['/', '/catalog', '/phase/agent-engineering', '/style.css', '/__agent-404-probe']) {
      const { headers } = await get(route, 'text/html');
      assert.equal(headers.get('x-content-type-options'), 'nosniff', route);
      assert.equal(headers.get('x-frame-options'), 'SAMEORIGIN', route);
      assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin', route);
    }
    const markdownRefused = await get('/__agent-404-probe', 'text/markdown;q=0, text/html');
    assert.equal(markdownRefused.status, 404);
    assert.match(markdownRefused.headers.get('content-type'), /^text\/html/, 'q=0 does not select Markdown');
    for (const route of ['/resources/old-bookmark', '/lesson?path=phases/01-math/99-missing', '/certification?id=missing-path']) {
      const response = await get(route, 'text/html');
      assert.equal(response.status, 404, route);
      const html = await response.text();
      assert.match(html, /<meta name="viewport"[^>]*width=device-width/, route);
      assert.match(html, /<link [^>]*href="\/style\.css[?"]/, route);
      assert.match(html, /<a [^>]*href="\/catalog"/, route);
    }
    const apiBypass = await get('/api/nope?page=1&api=0', 'text/markdown');
    assert.equal(apiBypass.status, 404);
    assert.equal(apiBypass.headers.get('content-type'), 'application/problem+json; charset=utf-8');
    assert.match(apiBypass.headers.get('ratelimit'), /^"client-instance";r=\d+;t=\d+$/);
    const index = await get('/api', 'application/json');
    assert.equal(index.status, 200);
    const body = await index.json();
    assert.equal(body.openapi, 'https://aieng-zh.cn/openapi.json');
    const openapi = JSON.parse(fs.readFileSync(path.join(__dirname, '../site/openapi.json'), 'utf8'));
    const operations = new Set(Object.values(openapi.paths).flatMap(item => Object.values(item)).map(op => op && op.operationId));
    for (const endpoint of body.endpoints) assert.ok(operations.has(endpoint.operationId), endpoint.operationId);
    assert.match(index.headers.get('ratelimit'), /^"client-instance";r=\d+;t=\d+$/);
    assert.equal((await get('/api/v1', 'application/json')).status, 200);
  } finally {
    server.close();
  }
});

test('routes that rewrite to agent-pages files fall through when the file is missing', () => {
  // vercel.json 的 rewrites 会被 Vercel 转成带 check 的路由；手写的 routes 不会，缺 check 时不存在的页面直接落到静态 HTML 404。
  const { routes } = require('../vercel.json');
  const fileRoutes = routes.filter(rule => typeof rule.dest === 'string' && rule.dest.startsWith('/agent-pages/'));
  assert.ok(fileRoutes.length > 0);
  for (const rule of fileRoutes) assert.equal(rule.check, true, rule.src);
});
