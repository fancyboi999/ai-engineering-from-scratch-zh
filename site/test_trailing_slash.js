#!/usr/bin/env node

const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');

const { createServer } = require('../scripts/serve-agent-site.js');

let server;
before(() => new Promise(resolve => { server = createServer().listen(0, '127.0.0.1', resolve); }));
after(() => server.close());

// 用原始请求路径发送，fetch 会先规范化 // 和反斜杠。
function request(path, { method = 'GET', accept = 'text/html' } = {}) {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port: server.address().port, path, method, headers: { accept } }, response => {
      let body = '';
      response.setEncoding('utf8').on('data', chunk => { body += chunk; }).on('end', () => resolve({ status: response.statusCode, location: response.headers.location, type: response.headers['content-type'] || '', body }));
    }).on('error', reject).end();
  });
}

test('pages without a trailing slash redirect permanently from the slashed address and keep the query', async () => {
  for (const page of ['/about', '/glossary', '/certifications', '/manuals', '/projects', '/docs', '/catalog', '/practice', '/interviews', '/cheatsheets', '/compare', '/compare/rag-vs-mcp', '/how-to', '/about.html']) {
    for (const accept of ['text/html', 'text/markdown']) {
      const slashed = await request(page + '/?a=1&b=%2F', { accept });
      assert.deepEqual([slashed.status, slashed.location], [308, page + '?a=1&b=%2F'], page);
      const target = await request(slashed.location, { accept });
      assert.equal(target.status, 200, page);
      if (accept === 'text/markdown') assert.match(target.type, /^text\/markdown/, page);
    }
  }
});

test('addresses whose canonical form ends in a slash, and hub pages, are served without a redirect', async () => {
  for (const page of ['/', '/lessons/00-setup-and-tooling/01-dev-environment/', '/project/agent-budget-planner/', '/project/agent-budget-planner/02-reserve-capacity/', '/glossary/attention/', '/phase/setup-and-tooling/']) {
    for (const accept of ['text/html', 'text/markdown']) {
      const response = await request(page, { accept });
      assert.equal(response.status, 200, page);
      assert.ok(response.type.startsWith(accept), page);
    }
  }
});

test('missing pages still end in 404 after one redirect', async () => {
  const slashed = await request('/no-such-page/');
  assert.deepEqual([slashed.status, slashed.location], [308, '/no-such-page']);
  assert.equal((await request('/no-such-page')).status, 404);
  assert.equal((await request('/lessons/no-such/lesson/')).status, 404);
});

test('crafted paths never redirect to another host', async () => {
  for (const path of ['//evil.com/', '///evil.com/', '/%2F%2Fevil.com/', '/%2Fevil.com/', '/\\evil.com/', '/%5Cevil.com/', '/a//evil.com/', '/https://evil.com/', '/%0d%0aLocation:evil.com/']) {
    const response = await request(path);
    assert.equal(response.location, undefined, path);
    assert.equal(response.status, 404, path);
  }
});

test('API and MCP addresses are not redirected', async () => {
  for (const [path, method] of [['/api/', 'GET'], ['/api/v1/catalog/', 'GET'], ['/mcp/', 'POST'], ['/mcp', 'POST']]) {
    assert.equal((await request(path, { method })).location, undefined, path);
  }
});

test('HTML returned under /api/ resolves its assets and anchors against the canonical page', async () => {
  for (const [path, page] of [['/api/v1/markdown?path=/about', '/about'], ['/api/v1/markdown', '/'], ['/api/markdown?path=/glossary/attention', '/']]) {
    const { body } = await request(path);
    assert.deepEqual(Array.from(body.matchAll(/<base href="([^"]*)">/g), match => match[1]), [page]);
    assert.ok(body.indexOf('<base ') < body.search(/<(?:link|script)\b/), 'the base must precede every URL');
  }
  for (const page of ['/about', '/']) assert.doesNotMatch((await request(page)).body, /<base /);
});
