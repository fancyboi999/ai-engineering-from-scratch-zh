const test = require('node:test');
const assert = require('node:assert/strict');
const { createLimiter } = require('../lib/agent-http');
const { readBounded } = require('../lib/read-bounded');
const { readResource, readTranslatedResource, isStaleResource } = require('../lib/agent-content');
const { lessonDocumentSeo, lessonFacts } = require('../lib/lesson-document');
const lessonApi = require('../api/lesson');
const resource = require('../api/v1/resource');
const mcp = require('../api/mcp');

const PERCEPTRON = 'phases/03-deep-learning-core/01-the-perceptron';
const RETRY_CACHE = 'public, max-age=0, s-maxage=300, must-revalidate';

function recorder() {
  const output = { statusCode: 200, headers: {}, body: '' };
  const res = {
    setHeader(name, value) { output.headers[String(name).toLowerCase()] = String(value); },
    removeHeader(name) { delete output.headers[String(name).toLowerCase()]; },
    end(value) { output.body = value == null ? '' : String(value); },
  };
  Object.defineProperty(res, 'statusCode', { get() { return output.statusCode; }, set(value) { output.statusCode = value; } });
  return { output, res };
}

async function invoke(handler, req) {
  const { output, res } = recorder();
  await handler({ method: 'GET', headers: {}, socket: { remoteAddress: '192.0.2.1' }, ...req }, res);
  if (/json/.test(output.headers['content-type'] || '') && output.body) output.json = JSON.parse(output.body);
  return output;
}

const rpc = (handler, body, version = '2025-11-25') => invoke(handler, {
  method: 'POST', body,
  headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json', 'mcp-protocol-version': version },
});

function lessonAssets(overrides) {
  const assets = lessonApi.loadProductionAssets();
  const manifest = assets.manifest;
  return Object.assign({}, assets, overrides);
}

test('resource API caches stale resources briefly and fresh resources normally', async () => {
  const entry = { path: 'phases/01-math/01-vectors', kind: 'lesson', title: '向量', description: '向量与矩阵', url: 'https://aieng-zh.cn/lesson?path=phases%2F01-math%2F01-vectors', markdown: '# 向量\n' };
  const read = path => (path === entry.path ? entry : null);
  for (const [stale, cache] of [[true, RETRY_CACHE], [false, 'public, max-age=300, s-maxage=86400']]) {
    const staleEntry = { ...entry };
    const readTranslated = () => {
      if (stale && typeof isStaleResource === 'function') {
        const { staleResources } = require('../lib/agent-content');
        if (staleResources) staleResources.add(staleEntry);
      }
      return Promise.resolve(staleEntry);
    };
    const handler = resource.createHandler({ read, limit: () => true, readTranslated });
    const response = await invoke(handler, { headers: { accept: 'application/json' }, query: { path: entry.path } });
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['cache-control'], cache);
  }
});

test('lesson Markdown requests that reject HTML get 406 when no Markdown exists', async () => {
  const handler = lessonApi.createHandler({ loadAssets: () => lessonAssets({ readMarkdown() { return null; } }) });
  const url = `/lesson?path=${encodeURIComponent(PERCEPTRON)}`;
  for (const method of ['GET', 'HEAD']) {
    const rejected = await invoke(handler, { method, url, headers: { accept: 'text/markdown' } });
    assert.equal(rejected.statusCode, 406);
    assert.equal(rejected.headers['content-type'], 'application/problem+json; charset=utf-8');
    assert.equal(rejected.headers['cache-control'], 'no-store');
    assert.equal(rejected.headers['content-language'], undefined);
    if (method === 'HEAD') assert.equal(rejected.body, '');
  }
  const fallback = await invoke(handler, { url, headers: { accept: 'text/markdown, text/html;q=0.5' } });
  assert.equal(fallback.statusCode, 200);
  assert.match(fallback.headers['content-type'], /^text\/html/);
});

test('lesson lang=en redirects to the URL without lang', async () => {
  const handler = lessonApi.createHandler({ loadAssets: () => lessonAssets() });
  const response = await invoke(handler, { url: `/lesson?path=${encodeURIComponent(PERCEPTRON)}&learningPath=math&lang=en` });
  assert.equal(response.statusCode, 308);
  assert.doesNotMatch(response.headers.location, /lang=/);
  const page = await invoke(handler, { url: response.headers.location });
  assert.equal(page.statusCode, 200);
  assert.doesNotMatch(page.body, /lang=en(?:&|")/);
});

test('lesson Content-Language is set only after the page renders', async () => {
  const handler = lessonApi.createHandler({ loadAssets: () => lessonAssets({ template: '<html lang="zh"><body></body></html>' }) });
  const response = await invoke(handler, { url: `/lesson?path=${encodeURIComponent(PERCEPTRON)}` });
  assert.equal(response.statusCode, 500);
  assert.equal(response.headers['content-language'], undefined);
  assert.equal(response.headers.vary, undefined);
});

test('readBounded cancels oversized bodies and keeps the original error', async () => {
  let cancelled = 0;
  const body = new ReadableStream({ cancel() { cancelled += 1; } });
  await assert.rejects(readBounded({ headers: new Headers({ 'content-length': '999' }), body }, 10, 'too-large'), /too-large/);
  assert.equal(cancelled, 1);
  await assert.rejects(readBounded({ headers: new Headers({ 'content-length': '999' }), body: null }, 10, 'too-large'), /too-large/);
  const rejecting = { cancel: () => Promise.reject(new Error('cancel-failed')) };
  await assert.rejects(readBounded({ headers: new Headers({ 'content-length': '999' }), body: rejecting }, 10, 'too-large'), /too-large/);
  const reader = read => ({ headers: new Headers(), body: { getReader: () => ({ read, cancel: () => Promise.reject(new Error('cancel-failed')) }) } });
  await assert.rejects(readBounded(reader(() => Promise.reject(new Error('read-failed'))), 10), /read-failed/);
  let done = false;
  const text = await readBounded(reader(() => {
    if (done) return Promise.resolve({ done: true });
    done = true;
    return Promise.resolve({ done: false, value: new TextEncoder().encode('ok') });
  }), 10);
  assert.equal(text, 'ok');
});

test('a full limiter evicts clients under quota and keeps exhausted ones', () => {
  const limiter = createLimiter({ limit: 2, maxClients: 2, now: () => 1000, vercel: true });
  const call = address => {
    const { output, res } = recorder();
    limiter({ method: 'GET', headers: { 'x-vercel-forwarded-for': address } }, res);
    return output.statusCode;
  };
  assert.equal(call('192.0.2.1'), 200);
  assert.equal(call('2001:db8:1:2::1'), 200);
  assert.equal(call('2001:db8:1:2:ffff:ffff:ffff:ffff'), 200);
  assert.equal(call('198.51.100.7'), 200);
  assert.equal(call('203.0.113.9'), 200);
  assert.equal(call('2001:db8:1:2::5'), 429);
  assert.equal(call('::ffff:203.0.113.9'), 200);
  assert.equal(call('203.0.113.9'), 429);
});

test('a limiter full of exhausted clients refuses new clients', () => {
  const limiter = createLimiter({ limit: 1, maxClients: 2, now: () => 1000, vercel: true });
  const call = address => {
    const { output, res } = recorder();
    limiter({ method: 'GET', headers: { 'x-vercel-forwarded-for': address } }, res);
    return output.statusCode;
  };
  assert.equal(call('192.0.2.1'), 200);
  assert.equal(call('192.0.2.2'), 200);
  const { output, res } = recorder();
  limiter({ method: 'GET', headers: { 'x-vercel-forwarded-for': '192.0.2.3' } }, res);
  assert.equal(output.statusCode, 429);
  assert.match(output.headers.ratelimit, /r=0;/);
  assert.equal(call('192.0.2.1'), 429);
});

test('MCP keeps the implemented revision only and parses each request body once', async () => {
  const handler = mcp.createHandler({ limit: () => true });
  const ping = await rpc(handler, { jsonrpc: '2.0', id: 1, method: 'ping' }, '2025-11-25');
  assert.equal(ping.statusCode, 200);
  assert.deepEqual(ping.json.result, {});
  assert.equal((await rpc(handler, { jsonrpc: '2.0', id: 2, method: 'ping' }, '2025-06-18')).statusCode, 400);
  const message = { jsonrpc: '2.0', id: 3, method: 'ping' };
  assert.deepEqual((await rpc(handler, JSON.stringify(message))).json.result, {});
  assert.deepEqual((await rpc(handler, Buffer.from(JSON.stringify(message)))).json.result, {});
  assert.equal((await rpc(handler, JSON.stringify(JSON.stringify(message)))).json.error.code, -32600);
});

test('lesson documents expose the stated type, time and learning objectives', () => {
  const lesson = '# T\n\n> 摘要。\n\n**类型：** Build\n**预计时间：** ~75 分钟\n\n## 学习目标\n\n- 说出 `五` 种[模式](https://example.com)。\n- 解释**为什么**。\n\n## 问题\n\n- 这不是学习目标。\n';
  const facts = lessonDocumentSeo(lesson, 'Fallback');
  assert.equal(facts.learningResourceType, 'Build');
  assert.equal(facts.timeRequired, 'PT75M');
  assert.deepEqual(facts.teaches, ['说出 五 种模式。', '解释为什么。']);
  const time = value => lessonFacts(`# T\n\n**预计时间：** ${value}\n`).timeRequired;
  assert.equal(time('约 45 分钟'), 'PT45M');
  assert.equal(time('30 小时'), 'PT30H');
  assert.equal(time('1 小时 30 分钟'), 'PT1H30M');
  assert.equal(time('在一个模拟工作周内完成，约 4 小时'), 'PT4H');
  assert.equal(lessonFacts('# T\n\n预计时间：~20 分钟\n').timeRequired, undefined, '没有加粗的正文行不是元数据');
  for (const vague of ['约 8 至 12 小时', '2 小时或 3 小时', '一小会儿', '']) assert.equal('timeRequired' in lessonFacts(`# T\n\n**预计时间：** ${vague}\n`), false, vague);
  assert.equal(lessonFacts('# T\n\n**类型**： 参考\n').learningResourceType, '参考');
  const fenced = lessonFacts('# T\n\n```markdown\n**类型：** Learn\n**预计时间：** 15 分钟\n\n## 学习目标\n\n- 仅示例。\n```\n\n**预计时间：** ~45 分钟\n');
  assert.deepEqual(fenced, { timeRequired: 'PT45M' });
  assert.deepEqual(lessonFacts('# T\n\n## 学习目标\n\n还没有列表。\n'), {});
  const many = lessonFacts('# T\n\n## 学习目标\n\n' + Array.from({ length: 12 }, (_, i) => `- 目标 ${i}`).join('\n') + '\n');
  assert.equal(many.teaches.length, 8);
});

test('lesson documents keep the first H1 as the title', () => {
  assert.equal(lessonDocumentSeo('# First Title\n\n> Hook.\n\n## Part\n\nBody text.\n\n# Second Title\n', 'Fallback').title, 'First Title');
});
