const fs = require('node:fs');
const path = require('node:path');

const { ORIGIN, SEARCH_PATH, AGENT_DIRECTIVE_MARKDOWN, agentDirectiveHtml, withAgentDirective, withMarkdownDirective } = require('./agent-directive');

const SEARCH_ENDPOINT = `${ORIGIN}${SEARCH_PATH}?q={query}`;
const SEARCH_DOCS = `${ORIGIN}/docs`;
const SEARCH_INSTRUCTIONS = '用关键词或自然语言问题搜索本课程，不必逐页抓取。结果是来自课程、实战项目、术语表、手册、编程练习和面试题的中文段落，以 Markdown 返回，每段附来源页面 URL。';
const MAX_QUERY = 300;
const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 20;
const PER_PAGE = 2;
const SECOND_PASSAGE_WEIGHT = 0.9;
const HEADING_WEIGHT = 3;
const PAGE_WEIGHT = 0.5;
const KIND_WEIGHT = { lesson: 1.1 };
const K1 = 1.2;
const B = 0.75;
const STOPWORDS = new Set(('a an and are as at be but by can did do does for from had has have how i if in into is it its me my of on or ' +
  'our should so than that the their them then there these they this to was we were what when where which who why will with would you your').split(' '));

class SearchInputError extends Error {}

function stem(word) {
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && !word.endsWith('is')) return word.slice(0, -1);
  return word;
}

// 中文没有空格，按字符二元组建索引：查询与正文用同一套切分，不依赖词典。
// 疑问词和虚词先作为断点切开，避免“什么”“的”之类的字拼出噪声二元组。
const CJK = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff';
const TOKEN = new RegExp(`[a-z0-9]+(?:[+#]+)?|[${CJK}]+`, 'g');
const CJK_RUN = new RegExp(`^[${CJK}]+$`);
const CJK_BREAKS = new RegExp('为什么|是什么|什么|如何|怎么样|怎么|怎样|哪些|哪个|是否|可以|一个|请问|以及|并且|或者|还是|[的是吗呢吧和]', 'g');

function cjkTerms(run) {
  const terms = [];
  const pieces = run.split(CJK_BREAKS).filter(Boolean);
  for (const piece of pieces.length ? pieces : [run]) {
    const chars = [...piece];
    if (chars.length === 1 && run.length === 1) terms.push(chars[0]);
    for (let at = 0; at + 1 < chars.length; at += 1) terms.push(chars[at] + chars[at + 1]);
  }
  return terms;
}

function tokenize(text) {
  const terms = [];
  for (const token of String(text || '').toLowerCase().match(TOKEN) || []) {
    if (CJK_RUN.test(token)) terms.push(...cjkTerms(token));
    else if (!STOPWORDS.has(token)) terms.push(stem(token));
  }
  return terms;
}

function addTerms(counts, text, weight) {
  for (const term of tokenize(text)) counts.set(term, (counts.get(term) || 0) + weight);
}

function postingsOf(documents) {
  const postings = new Map();
  const lengths = new Array(documents.length);
  let total = 0;
  documents.forEach((counts, id) => {
    let length = 0;
    for (const [term, count] of counts) {
      length += count;
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push(id, count);
    }
    lengths[id] = length;
    total += length;
  });
  return { postings, lengths, count: documents.length, average: documents.length ? total / documents.length : 0 };
}

function createIndex(passages) {
  const pageIds = new Map();
  const pages = [];
  const pageOf = new Array(passages.length);
  const documents = passages.map((passage, id) => {
    const counts = new Map();
    addTerms(counts, passage.title, HEADING_WEIGHT);
    addTerms(counts, passage.section, HEADING_WEIGHT);
    addTerms(counts, passage.text, 1);
    if (!pageIds.has(passage.url)) {
      pageIds.set(passage.url, pages.length);
      const page = new Map();
      addTerms(page, passage.title, HEADING_WEIGHT);
      pages.push(page);
    }
    pageOf[id] = pageIds.get(passage.url);
    const page = pages[pageOf[id]];
    addTerms(page, passage.section, 1);
    addTerms(page, passage.text, 1);
    return counts;
  });
  return { passages, pageOf, passage: postingsOf(documents), page: postingsOf(pages) };
}

function bm25(field, terms, secondary) {
  const scores = new Map();
  for (const term of terms) {
    const list = field.postings.get(term);
    if (!list) continue;
    const matches = list.length / 2;
    const idf = (secondary?.has(term) ? 0.5 : 1) * Math.log(1 + (field.count - matches + 0.5) / (matches + 0.5));
    for (let at = 0; at < list.length; at += 2) {
      const id = list[at];
      const frequency = list[at + 1];
      const norm = frequency + K1 * (1 - B + B * field.lengths[id] / field.average);
      scores.set(id, (scores.get(id) || 0) + idf * frequency * (K1 + 1) / norm);
    }
  }
  return scores;
}

function validate(args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new SearchInputError('Search arguments must be an object.');
  if (Object.keys(args).some(key => !['q', 'limit'].includes(key))) throw new SearchInputError('Supported search arguments are q and limit.');
  const { q, limit = DEFAULT_LIMIT } = args;
  if (typeof q !== 'string' || !q.trim()) throw new SearchInputError('q must be a nonempty string: keywords or a natural-language question.');
  if (q.length > MAX_QUERY) throw new SearchInputError(`q must be at most ${MAX_QUERY} characters.`);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) throw new SearchInputError(`limit must be an integer from 1 to ${MAX_LIMIT}.`);
  return { q: q.replace(/\s+/g, ' ').trim(), limit };
}

// 仅对中文自然问句切开常见口语边界。「从零手写」里的「零手」不是主题，
// 却会因极少出现而得到很高的 IDF。正文、直接关键词与返回的原问句保持不变。
function queryTerms(q) {
  const request = q.replace(/有没有|能不能|刚接触|哪门课|哪里|想找|我会|打算|请问|谁有|听说过|讲讲|说说/g, ' ');
  if (request === q && !/[?？]|有哪些/.test(q)) return tokenize(q);
  const separated = request.replace(/从零|免费|手写|中文(?=课|教程|资料|入门)|面向(?!对象)/g, ' $& ');
  // 切开「的中文课」不能把原本没有的「的」「课」变成高权重单字。
  const original = tokenize(q);
  const terms = tokenize(separated).filter(word => word.length > 1 || !CJK_RUN.test(word) || original.includes(word));
  return terms.length ? terms : original;
}

function searchIndex(index, args) {
  const { q, limit } = validate(args);
  // 识别句首的实现意图。题目中的具体技术应比「从零构建」这类请求方式更重要。
  const build = /^(?:如何|怎么|怎样)\s*(?:从零|从头)\s*(?:手写|实现|构建|搭建|写)(?:一个|一套|个)?\s*(.+)$/u.exec(q);
  const topic = build && tokenize(build[1]);
  const intent = topic?.length ? new Set(['从零', '构建'].filter(term => !topic.includes(term))) : null;
  const terms = new Set(intent ? [...topic, ...intent] : queryTerms(q));
  const scores = bm25(index.passage, terms, intent);
  const pageScores = bm25(index.page, terms, intent);
  for (const [id, score] of scores) {
    const weight = KIND_WEIGHT[index.passages[id].kind] || 1;
    scores.set(id, weight * (score + PAGE_WEIGHT * (pageScores.get(index.pageOf[id]) || 0)));
  }
  const byScore = (a, b) => b[1] - a[1] || a[0] - b[0];
  const ranked = [...scores].sort(byScore);
  const perPage = new Map();
  const diversified = [];
  for (const [id, score] of ranked) {
    const page = index.pageOf[id];
    const used = perPage.get(page) || 0;
    if (used >= PER_PAGE) continue;
    perPage.set(page, used + 1);
    diversified.push([id, used ? score * SECOND_PASSAGE_WEIGHT : score]);
  }
  diversified.sort(byScore);
  const top = ranked.length ? ranked[0][1] : 0;
  const results = diversified.slice(0, limit).map(([id, score]) => {
    const passage = index.passages[id];
    return { ...passage, url: ORIGIN + passage.url, score: Number((score / top).toFixed(3)) };
  });
  return { query: q, results };
}

let loaded;
function loadIndex() {
  if (!loaded) loaded = createIndex(JSON.parse(fs.readFileSync(path.join(__dirname, '../generated/agent-search.json'), 'utf8')));
  return loaded;
}

function search(args) {
  return searchIndex(loadIndex(), args);
}

function heading(result) {
  return result.section && result.section !== result.title ? `${result.title}: ${result.section}` : result.title;
}

function resultsMarkdown({ query, results }) {
  const title = `# 搜索结果：${JSON.stringify(query)}\n\n${AGENT_DIRECTIVE_MARKDOWN}\n\n`;
  if (!results.length) return `${title}没有匹配的段落。请减少或更换关键词，或阅读[课程索引](${ORIGIN}/llms.txt)。\n`;
  return title + results.map(result =>
    `## ${heading(result)}（相关度：${result.score.toFixed(3)}）\n\n来源：${result.url}\n类型：${result.kind}\n\n${result.text}\n`).join('\n---\n\n');
}

function agentFrontMatter() {
  return ['---', 'agent:', `  index: ${JSON.stringify(ORIGIN + '/llms.txt')}`, `  instructions: ${JSON.stringify(SEARCH_INSTRUCTIONS)}`, `  endpoint: ${JSON.stringify(SEARCH_ENDPOINT)}`,
    '  method: "GET"', `  documentation: ${JSON.stringify(SEARCH_DOCS)}`, '---', ''].join('\n');
}

function agentMeta() {
  const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return [['instructions', SEARCH_INSTRUCTIONS], ['endpoint', SEARCH_ENDPOINT], ['method', 'GET'], ['documentation', SEARCH_DOCS]]
    .map(([name, content]) => `  <meta name="agent:${name}" content="${escape(content)}">`).join('\n') + '\n';
}

module.exports = {
  AGENT_DIRECTIVE_MARKDOWN, agentDirectiveHtml, withAgentDirective, withMarkdownDirective,
  ORIGIN, SEARCH_PATH, SEARCH_ENDPOINT, SEARCH_DOCS, SEARCH_INSTRUCTIONS, MAX_QUERY, DEFAULT_LIMIT, MAX_LIMIT,
  SearchInputError, tokenize, createIndex, searchIndex, search, resultsMarkdown, agentFrontMatter, agentMeta,
};
