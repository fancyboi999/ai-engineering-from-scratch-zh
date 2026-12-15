'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { gzipSync } = require('node:zlib');
const { parseCertifications, sharedScriptVersion } = require('./build');
const { createServer } = require('../scripts/serve-agent-site');

const indexFile = 'certification-catalog.js';
const catalogSource = fs.readFileSync(path.join(__dirname, indexFile), 'utf8');
const gzip = value => gzipSync(value, { level: 6 }).length;
const catalogBytes = gzip(catalogSource);

function evaluateCatalog(origin, get, prefix = '') {
  const location = new URL(origin);
  const document = { currentScript: { src: new URL(prefix + '/' + indexFile + '?v=test', location).href } };
  return vm.runInNewContext(catalogSource + '\nCERTIFICATIONS;', { document, location, URL, fetch: get });
}

test('catalog and track pages share a versioned index, never the compatibility bundle', () => {
  assert.ok(catalogBytes <= 110 * 1024, '认证目录超过 gzip 110 KiB');
  const current = indexFile + '?v=' + sharedScriptVersion(indexFile);
  for (const page of ['certifications.html', 'certification.html', 'assessment.html', 'lesson.html']) {
    const html = fs.readFileSync(path.join(__dirname, page), 'utf8');
    assert.ok(!html.includes('certification-data.js'), page);
    assert.ok(html.includes(current), page + ' 缺少当前认证目录版本');
  }
});

test('every lesson and assessment round-trips over HTTP from exactly one hash-addressed fragment', async t => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const source = parseCertifications();
  const seen = new Set();
  let size = 0;
  const catalog = evaluateCatalog(origin, async (url, opts) => {
    assert.equal(url.origin, origin);
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.mode, 'same-origin');
    const result = await fetch(url);
    assert.equal(result.status, 200, url.href);
    assert.match(result.headers.get('content-type'), /application\/json/);
    const body = await result.text();
    const key = crypto.createHash('sha256').update(body).digest('hex').slice(0, 24);
    assert.equal(url.pathname, '/certification-content/' + key + '.json');
    assert.ok(!seen.has(key), '重复读取 ' + key);
    seen.add(key);
    size = gzip(body);
    return { ok: true, json: () => JSON.parse(body) };
  });
  assert.equal(seen.size, 0);
  assert.equal(catalog.assessmentsById, undefined);
  const sizes = { lesson: [], bank: [] };
  for (const [key, lesson] of Object.entries(source.lessonsByPath)) {
    assert.equal(catalog.lessonsByPath[key].markdown, undefined);
    assert.equal(catalog.lessonsByPath[key].quiz, undefined);
    await catalog.loadLesson(key);
    await catalog.loadLesson(key); // 重用同页已经加载的课程。
    assert.deepEqual(catalog.lessonsByPath[key], JSON.parse(JSON.stringify(lesson)));
    sizes.lesson.push(size);
  }
  for (const track of catalog.tracks) for (const meta of track.assessments) {
    const bank = source.assessmentsById[meta.id];
    assert.equal(meta.questions, undefined);
    assert.equal(meta.version, bank.version);
    assert.equal(meta.questionCount, bank.questions.length);
    assert.deepEqual(await catalog.loadAssessment(meta), bank);
    sizes.bank.push(size);
  }
  assert.equal(seen.size, Object.keys(source.lessonsByPath).length + Object.keys(source.assessmentsById).length);
  for (const [kind, values] of Object.entries(sizes)) {
    values.sort((a, b) => a - b);
    const max = values.at(-1);
    const budget = kind === 'lesson' ? 20 : 32;
    assert.ok(max <= budget * 1024, kind + ' 单个分片超过 gzip ' + budget + ' KiB');
    t.diagnostic(JSON.stringify({ kind, count: values.length, catalogBytes, median: values[Math.floor(values.length/2)], max, coldMax: catalogBytes + max }));
  }
});

test('content URLs are relative to the loaded script, not a deep link or a raw query parameter', async () => {
  const calls = [];
  const catalog = evaluateCatalog('https://aieng-zh.cn', async url => {
    calls.push(url.pathname);
    return { ok: false, status: 404 };
  }, '/site');
  await assert.rejects(catalog.loadLesson('../../outside'), /未登记/);
  await assert.rejects(catalog.loadLesson('__proto__'), /未登记/);
  await assert.rejects(catalog.loadAssessment({ chunk: '../outside' }), /索引无效/);
  assert.deepEqual(calls, []);
  const item = Object.values(catalog.lessonsByPath)[0];
  await assert.rejects(catalog.loadLesson(item.path), /404/);
  assert.deepEqual(calls, ['/site/certification-content/' + item.chunk + '.json']);
  assert.equal(item.markdown, undefined);
  const wrong = evaluateCatalog('https://aieng-zh.cn', async () => ({ ok: true, json: () => ({ id: 'other' }) }));
  await assert.rejects(wrong.loadLesson(item.path), /不匹配/);
  await assert.rejects(wrong.loadAssessment(wrong.tracks[0].assessments[0]), /不匹配/);
});
