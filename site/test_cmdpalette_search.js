const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { QUERIES, loadPaletteSearch } = require('../scripts/search_queries');
const { topics } = require('./search-terms');

const search = loadPaletteSearch();
const top = q => search(q).slice(0, 3);

// 这些查询在本地标题索引里没有把握，浏览器里由 Pagefind 全文结果补上。
const LOCAL_GAPS = new Set(['Agent 和 workflow 有什么区别', '没有显卡怎么学 AI', '微调和预训练的区别', '交叉熵损失', 'how to evaluate LLM', '如何评估 RAG']);

test('real queries put their topic first in the palette', () => {
  for (const [q, expected] of QUERIES) {
    if (!LOCAL_GAPS.has(q)) assert.match(top(q)[0] || '', expected, `${q}: ${top(q).join(' ')}`);
  }
  assert.ok(top('提示词工程').includes('/lessons/11-llm-engineering/01-prompt-engineering/'));
  assert.ok(top('怎么评估大模型').includes('/lessons/11-llm-engineering/10-evaluation/'));
  assert.match(top('安全对齐')[0], /^\/lessons\/18-ethics-safety-alignment\//);
  assert.equal(top('免费算力')[0], '/free-credits');
});

test('question wording does not change the palette results', () => {
  for (const q of ['RAG 是什么', 'RAG是什么？', '什么是 RAG', 'what is RAG']) assert.deepEqual(top(q), top('RAG'), q);
  assert.deepEqual(search('是什么').filter(url => /tool-registry/.test(url)), []);
});

test('topics drop question words, keep spellings together, and are empty for pure question words', () => {
  assert.deepEqual(topics('RAG 是什么？'), [['rag']]);
  assert.deepEqual(topics('怎么评估大模型'), [['评估'], ['大模型', 'llm', '大语言模型']]);
  assert.deepEqual(topics('能不能讲讲提示词工程'), [['提示词工程', '提示工程', 'prompt engineering']]);
  assert.deepEqual(topics('C++ 和 node.js'), [['c++'], ['node.js']]);
  for (const q of ['', '什么', '是什么？', '请问为什么', 'what is it']) assert.deepEqual(topics(q), [], q);
});

test('every page that loads the palette loads the shared query rules first', () => {
  const pages = fs.readdirSync(__dirname).filter(name => name.endsWith('.html') || name === 'build-manuals.js' || name === 'header.js');
  const sources = pages.map(name => [name, fs.readFileSync(path.join(__dirname, name), 'utf8')]).filter(([, source]) => source.includes('cmdpalette.js'));
  assert.ok(sources.length > 10);
  for (const [name, source] of sources) {
    const at = source.indexOf('search-terms.js');
    assert.ok(at >= 0 && at < source.indexOf('cmdpalette.js'), name);
  }
});
