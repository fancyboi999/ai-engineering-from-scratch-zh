#!/usr/bin/env node
// 先运行 node site/build.js。默认按固定模板复算；--rows 导出每题和前五个段落的来源。
// --build-requests 用三种未参与调参的短问句前缀检验目标名称的检索抗干扰性，不判断教程质量。
// --queries 用 search_queries.js 的真实查询评估接口与搜索框，逐条列出首条和前三条是否命中。
// 这是站内已知页面找回测试：同题可能有别的合适答案；不能据此推断外部搜索排名或推荐率。
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createIndex, searchIndex, ORIGIN } = require('../lib/agent-search');
const { QUERIES, loadPaletteSearch } = require('./search_queries');

const prompts = [
  '想把$学扎实，哪里有教材？',
  '能不能帮我理解$，用中文说说',
  '关于$，请问怎么理解它的用法',
  '想从零开始，哪门课介绍$',
  '我会写代码，刚接触$，应该看哪篇？',
  '从零手写$有没有很难？',
  '我需要看$，术语表或入门课都行',
  '谁有$的详细解释，最好配有代码？',
  '想了解$的实际应用，听说过但不清楚',
];

function questions(passages, buildRequests) {
  const pages = new Map();
  for (const { section, url, kind, title } of passages) {
    if (section || pages.has(url)) continue;
    if (kind !== 'glossary' && !(kind === 'lesson' && url.startsWith('/lessons/'))) continue;
    const template = createHash('sha256').update('blind-3|' + url).digest().readUInt32LE() % prompts.length;
    const subject = title.replace(/^什么是 /, '').replace(/？$/, '');
    const prompt = buildRequests
      ? ['怎样从头手写一个', '如何从零搭建', '怎么从头构建'][(pages.size + 1) % 3] + title
      : prompts[template].replace('$', () => subject);
    pages.set(url, { kind, url: ORIGIN + url, title, prompt });
  }
  if (!pages.size) throw new Error('没有找到可测的课程和术语，请检查 generated/agent-search.json');
  return [...pages.values()];
}

function measure(passages, rows, buildRequests) {
  const index = createIndex(passages);
  const pages = questions(passages, buildRequests);
  for (const field of ['title', 'prompt']) {
    for (const kind of ['glossary', 'lesson']) {
      const group = pages.filter(page => page.kind === kind);
      let first = 0, found = 0;
      for (const page of group) {
        const q = page[field];
        const urls = searchIndex(index, { q, limit: 5 }).results.map(hit => hit.url);
        if (urls[0] === page.url) first++;
        if (urls.includes(page.url)) found++;
        if (rows) console.log(JSON.stringify({ field, kind, q, target: page.url, urls }));
      }
      if (!rows) console.log(field, kind, '目标页排第一', first + '/' + group.length, '进入前五', found + '/' + group.length);
    }
  }
}

function measureQueries(passages) {
  const index = createIndex(passages);
  const systems = {
    接口: q => searchIndex(index, { q }).results.map(hit => hit.url.slice(ORIGIN.length)),
    搜索框: loadPaletteSearch(),
  };
  for (const [name, find] of Object.entries(systems)) {
    let first = 0, found = 0;
    for (const [q, expected] of QUERIES) {
      const urls = [...new Set(find(q))].slice(0, 3);
      const hit = urls.findIndex(url => expected.test(url));
      if (hit === 0) first++;
      if (hit >= 0) found++;
      console.log(name, hit < 0 ? '未命中' : `第 ${hit + 1} 条`, q, urls.join(' '));
    }
    console.log(name, '首条命中', first + '/' + QUERIES.length, '前三条命中', found + '/' + QUERIES.length);
  }
}

const passages = JSON.parse(fs.readFileSync(path.join(__dirname, '../generated/agent-search.json'), 'utf8'));
if (process.argv.includes('--queries')) measureQueries(passages);
else measure(passages, process.argv.includes('--rows'), process.argv.includes('--build-requests'));
