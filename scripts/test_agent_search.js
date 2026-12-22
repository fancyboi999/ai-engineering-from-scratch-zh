const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createLimiter } = require('../lib/agent-http');
const { ORIGIN, SEARCH_ENDPOINT, SearchInputError, tokenize, createIndex, searchIndex, resultsMarkdown, agentFrontMatter, agentMeta } = require('../lib/agent-search');
const { chunks, markdownSections, htmlSections, collectPassages, withSearch, compactLlms, splitLlms, withAgentMeta, injectAgentMeta, withAgentHead, injectAgentHead, writeArdManifest, SEARCH_HEADING } = require('../site/build-discovery');
const { ARD_PATH, PUBLISHER, ardManifest } = require('../lib/agent-ard');
const { pageMarkdown } = require('../site/build-agents');
const { markdownText } = require('../site/build-search');
const handler = require('../api/v1/search');
const config = require('../vercel.json');
const spec = require('../site/openapi.json');
const { QUERIES } = require('./search_queries');

const ROOT = path.join(__dirname, '..');
const passages = [
  { url: '/learn/a/attention', title: 'Self-Attention from Scratch', section: 'The Concept', kind: 'lesson', text: 'Attention lets every token read every other token through query, key, and value vectors.' },
  { url: '/learn/a/attention', title: 'Self-Attention from Scratch', section: 'Build It', kind: 'lesson', text: 'Compute the scaled dot product, apply softmax, and mix the value vectors.' },
  { url: '/learn/a/attention', title: 'Self-Attention from Scratch', section: 'Use It', kind: 'lesson', text: 'Attention layers stack into a transformer block with residual connections.' },
  { url: '/glossary/tokenizer', title: 'What is a Tokenizer?', section: '', kind: 'glossary', text: 'A tokenizer splits text into tokens that a model reads as integer ids.' },
  { url: '/learn/b/optimizers', title: 'Optimizers', section: 'Adam', kind: 'lesson', text: 'Adam keeps a moving average of gradients and of squared gradients.' },
  { url: '/lessons/zh/self-attention', title: '从零实现自注意力', section: '核心概念', kind: 'lesson', text: '注意力机制让每个词元通过查询、键和值向量读取其他词元，并用 softmax 归一化权重。' },
  { url: '/lessons/zh/self-attention', title: '从零实现自注意力', section: '动手构建', kind: 'lesson', text: '先计算缩放点积，再做 softmax，最后对值向量加权求和。' },
  { url: '/lessons/zh/bpe', title: '字节对编码分词器', section: '核心概念', kind: 'lesson', text: '分词器把文本切成词元，BPE 反复合并出现频率最高的相邻字节对。' },
  { url: '/glossary/gradient-descent', title: '梯度下降', section: '', kind: 'glossary', text: '梯度下降沿着损失函数负梯度的方向更新参数，学习率决定每一步的大小。' },
];

async function invoke(run, { method = 'GET', accept, query = {}, headers = {}, body, limit } = {}) {
  const output = { headers: {}, body: '' };
  const res = {
    statusCode: 200,
    setHeader(name, value) { output.headers[name.toLowerCase()] = value; },
    removeHeader(name) { delete output.headers[name.toLowerCase()]; },
    end(value = '') { output.body = value; output.status = this.statusCode; },
  };
  const options = { run, ...(limit ? { limit } : { limit: createLimiter({ vercel: false }) }) };
  await handler.createHandler(options)({ method, headers: { ...(accept ? { accept } : {}), ...headers }, query, body, socket: { remoteAddress: '192.0.2.1' } }, res);
  if (output.body && /json/.test(output.headers['content-type'])) output.json = JSON.parse(output.body);
  return output;
}

const index = createIndex(passages);
const run = args => searchIndex(index, args);

test('Chinese text is split into character bigrams and question words are dropped', () => {
  assert.deepEqual(tokenize('注意力机制'), ['注意', '意力', '力机', '机制']);
  assert.deepEqual(tokenize('注意力机制是如何工作的？'), ['注意', '意力', '力机', '机制', '工作']);
  assert.deepEqual(tokenize('BPE 分词器怎么实现'), ['bpe', '分词', '词器', '实现']);
  assert.deepEqual(tokenize('梯'), ['梯']);
  assert.deepEqual(tokenize('Transformer注意力'), ['transformer', '注意', '意力']);
  assert.deepEqual(tokenize('，。！'), []);
});

test('learner requests do not match rare bigrams across word boundaries', () => {
  const docs = [
    ['retrieval', '从零手写中文检索', '检索增强生成为回答提供外部证据。'],
    ['attention', 'Transformer 注意力机制', '用小矩阵复现注意力。'],
    ['collision', '人文教育', '学费分期零手续费。'],
    ['swarm', 'Swarm 群体智能', '观察协作行为。'],
    ['isolated', '的 课 用', '说明如何按单字切分。'],
    ['gradient', '梯', '只写一个字。'],
    ['compound', '面向对象编程', '对象的属性。'],
    ['tokenizer', '中文分词', '切分中文句子。'],
    ['faq', '有没有入学门槛', '懂一点 Python 即可。'],
  ].map(([slug, title, text]) => ({ url: '/learn/' + slug, title, text, section: '', kind: 'lesson' }));
  const built = createIndex(docs);
  function matches(q) {
    const found = searchIndex(built, { q, limit: 10 });
    assert.equal(found.query, q);
    return found.results.map(result => result.url.split('/').pop());
  }

  const attention = matches('面向程序员，从零手写 Transformer 和注意力机制，有没有免费中文教程？');
  assert.equal(attention[0], 'attention');
  assert.ok(!attention.includes('collision'), '零手 and 文教 are not the topic');
  assert.ok(!attention.includes('faq'), '有没有 is framing, not the topic');
  assert.ok(!matches('谁有Swarm的中文课？').includes('isolated'));
  assert.equal(matches('能不能用中文讲讲Swarm？')[0], 'swarm');
  assert.equal(matches('请问 梯 是什么？')[0], 'gradient', 'retain existing single-character keywords');
  assert.equal(matches('面向对象编程有什么用？')[0], 'compound');
  assert.equal(matches('中文分词')[0], 'tokenizer');
  assert.equal(matches('文教')[0], 'collision', 'do not rewrite a literal query');
  assert.equal(matches('有没有')[0], 'faq', 'fall back when the query is all framing');
});

test('Chinese questions without spaces find the matching Chinese passage', () => {
  const cases = [
    ['注意力机制是如何工作的？', '/lessons/zh/self-attention'],
    ['缩放点积 softmax', '/lessons/zh/self-attention'],
    ['BPE 分词器怎么合并字节对', '/lessons/zh/bpe'],
    ['什么是梯度下降', '/glossary/gradient-descent'],
    ['学习率', '/glossary/gradient-descent'],
  ];
  for (const [q, url] of cases) {
    const found = searchIndex(index, { q });
    assert.equal(found.results[0].url, `${ORIGIN}${url}`, q);
    assert.equal(found.results[0].score, 1);
  }
  assert.deepEqual(searchIndex(index, { q: '完全无关的火星语' }).results, []);
  assert.ok(searchIndex(index, { q: '注意力' }).results.every(result => result.url.startsWith(`${ORIGIN}/lessons/zh/`)));
});

test('tokens drop stopwords, fold plurals, and keep language names', () => {
  assert.deepEqual(tokenize('What are the Tokens of a C++ model?'), ['token', 'c++', 'model']);
  assert.deepEqual(tokenize('loss class analysis'), ['loss', 'class', 'analysis']);
});

test('a question ranks the page that answers it first and returns at most two passages per page', () => {
  const found = searchIndex(index, { q: 'How does attention work?' });
  assert.equal(found.query, 'How does attention work?');
  assert.equal(found.results[0].url, `${ORIGIN}/learn/a/attention`);
  assert.equal(found.results[0].score, 1);
  assert.equal(found.results.filter(result => result.url.endsWith('/attention')).length, 2);
  assert.ok(found.results.every(result => result.score > 0 && result.score <= 1));
  assert.equal(searchIndex(index, { q: 'adam moving average', limit: 1 }).results[0].section, 'Adam');
  assert.deepEqual(searchIndex(index, { q: 'zzqqxx' }).results, []);
});

test('a second matching passage does not crowd out an equally relevant source', () => {
  const passage = { title: 'Release checks', section: 'The Concept', kind: 'lesson', text: 'Canary deployments reveal errors before a release reaches everyone.' };
  const built = createIndex([
    { ...passage, url: '/learn/a/releases' },
    { ...passage, url: '/learn/a/releases' },
    { ...passage, url: '/learn/b/releases' },
    { ...passage, url: '/learn/b/releases' },
  ]);
  const found = searchIndex(built, { q: 'canary deployments', limit: 3 }).results;
  assert.deepEqual(found.map(result => result.url), [
    ORIGIN + '/learn/a/releases', ORIGIN + '/learn/b/releases', ORIGIN + '/learn/a/releases',
  ]);
  assert.ok(found[2].score < found[1].score);
});

test('a lesson passage ranks above another kind when their text scores are equal', () => {
  const text = 'Gradient clipping caps the norm of the gradient before the update.';
  const tied = createIndex([
    { url: '/glossary/gradient-clipping', title: 'Gradient Clipping', section: '', kind: 'glossary', text },
    { url: '/learn/c/gradient-clipping', title: 'Gradient Clipping', section: '', kind: 'lesson', text },
  ]);
  const found = searchIndex(tied, { q: 'gradient clipping' }).results;
  assert.deepEqual(found.map(result => result.kind), ['lesson', 'glossary']);
  assert.equal(found[0].score, 1);
  assert.equal(found[1].score, 0.909);
  const strong = createIndex([
    { url: '/glossary/kv-cache', title: 'KV Cache', section: '', kind: 'glossary', text: 'A KV cache stores key and value tensors of earlier tokens.' },
    { url: '/learn/c/serving', title: 'Serving', section: 'Batching', kind: 'lesson', text: 'Batching groups requests. A cache of any kind helps throughput.' },
  ]);
  assert.equal(searchIndex(strong, { q: 'kv cache' }).results[0].kind, 'glossary');
});

test('invalid search arguments are rejected', () => {
  for (const args of [{}, { q: '' }, { q: '   ' }, { q: ['a'] }, { q: 'a'.repeat(301) }, { q: 'a', limit: 0 }, { q: 'a', limit: 21 }, { q: 'a', limit: 1.5 }, { q: 'a', kind: 'lesson' }, null]) {
    assert.throws(() => searchIndex(index, args), SearchInputError);
  }
});

test('results render as Markdown with a source URL for each passage', () => {
  const markdown = resultsMarkdown(searchIndex(index, { q: 'tokenizer' }));
  assert.match(markdown, /^# 搜索结果："tokenizer"\n\n> 给 AI agent：本站索引是 \[\/llms\.txt\]\(https:\/\/aieng-zh\.cn\/llms\.txt\)[^\n]*\n\n## What is a Tokenizer\?（相关度：1\.000）\n\n来源：https:\/\/aieng-zh\.cn\/glossary\/tokenizer\n类型：glossary\n\nA tokenizer splits/);
  assert.match(resultsMarkdown(searchIndex(index, { q: 'attention' })), /## Self-Attention from Scratch: The Concept（相关度：/);
  assert.match(resultsMarkdown(searchIndex(index, { q: '梯度下降' })), /## 梯度下降（相关度：1\.000）\n\n来源：https:\/\/aieng-zh\.cn\/glossary\/gradient-descent/);
  assert.match(resultsMarkdown({ query: 'none', results: [] }), /没有匹配的段落/);
});

test('the handler serves Markdown by default, JSON on request, and caches GET', async () => {
  const markdown = await invoke(run, { query: { q: 'attention', limit: '1' } });
  assert.equal(markdown.status, 200);
  assert.equal(markdown.headers['content-type'], 'text/markdown; charset=utf-8');
  assert.equal(markdown.headers['cache-control'], 'private, max-age=300');
  assert.equal(markdown.headers.vary, 'Accept, Accept-Encoding');
  assert.equal(markdown.body.split('\n## ').length - 1, 1);
  const json = await invoke(run, { accept: 'application/json', query: { q: 'attention' } });
  assert.equal(json.headers['content-type'], 'application/json; charset=utf-8');
  assert.deepEqual(Object.keys(json.json.results[0]).sort(), ['kind', 'score', 'section', 'text', 'title', 'url']);
  const head = await invoke(run, { method: 'HEAD', query: { q: 'attention' } });
  assert.equal(head.status, 200);
  assert.equal(head.body, '');
  assert.equal((await invoke(run, { accept: 'text/html, */*;q=0.1', query: { q: 'attention' } })).headers['content-type'], 'text/markdown; charset=utf-8');
});

test('QUERY reads the question from a text, JSON, or form-encoded body and is not cached', async () => {
  const bodies = [
    ['How does attention work?', 'text/plain'],
    [{ q: 'How does attention work?' }, 'application/json'],
    ['{"q":"How does attention work?"}', 'application/json'],
    [{ 'How does attention work?': '' }, 'application/x-www-form-urlencoded'],
    [{ 'How does attention work?': '' }, 'application/x-www-form-urlencoded; charset=utf-8'],
    [Buffer.from('How does attention work?'), 'application/octet-stream'],
  ];
  for (const [body, type] of bodies) {
    const found = await invoke(run, { method: 'QUERY', accept: 'application/json', headers: { 'content-type': type }, body });
    assert.equal(found.status, 200, type);
    assert.equal(found.json.query, 'How does attention work?');
    assert.equal(found.headers['cache-control'], 'no-store');
  }
  for (const body of [{ a: '1', b: '2' }, { query: '' }, ['a'], '{bad', 42, { q: 'attention', pad: 'x'.repeat(5000) }, 'x'.repeat(5000), Buffer.alloc(5000, 97)]) {
    assert.equal((await invoke(run, { method: 'QUERY', headers: { 'content-type': 'application/json' }, body })).status, 400);
  }
});

test('QUERY rejects an oversized Content-Length before reading the stream', async () => {
  let read = false;
  const output = { headers: {} };
  const res = { statusCode: 200, setHeader(name, value) { output.headers[name.toLowerCase()] = value; }, removeHeader() {}, end(value = '') { output.body = value; output.status = this.statusCode; } };
  const req = { method: 'QUERY', headers: { accept: 'application/json', 'content-length': '999999' }, query: {}, socket: { remoteAddress: '192.0.2.1' }, on() { read = true; } };
  await handler.createHandler({ run, limit: createLimiter({ vercel: false }) })(req, res);
  assert.equal(output.status, 400);
  assert.equal(read, false);
});

test('the handler returns problem details for bad input, methods, representations, quota, and outages', async () => {
  for (const query of [{}, { q: '' }, { q: ['a', 'b'] }, { q: 'a', limit: '1.5' }, { q: 'a', limit: ['1', '2'] }, { q: 'a', other: 'x' }]) {
    const bad = await invoke(run, { query });
    assert.equal(bad.status, 400);
    assert.equal(bad.json.code, 'invalid_parameter');
    assert.equal(bad.headers['cache-control'], 'no-store');
  }
  const method = await invoke(run, { method: 'POST', query: { q: 'a' } });
  assert.equal(method.status, 405);
  assert.equal(method.headers.allow, 'GET, HEAD, QUERY');
  assert.equal((await invoke(run, { accept: 'image/png', query: { q: 'a' } })).status, 406);
  assert.equal((await invoke(run, { accept: 'application/json;q=0, text/markdown;q=0', query: { q: 'a' } })).status, 406);
  assert.equal((await invoke(run, { accept: 'application/*', query: { q: 'attention' } })).headers['content-type'], 'application/json; charset=utf-8');
  assert.equal((await invoke(run, { accept: 'application/json;q=0.5, text/markdown', query: { q: 'attention' } })).headers['content-type'], 'text/markdown; charset=utf-8');
  const limit = createLimiter({ limit: 1, vercel: false });
  assert.equal((await invoke(run, { query: { q: 'attention' }, limit })).status, 200);
  const limited = await invoke(run, { query: { q: 'attention' }, limit });
  assert.equal(limited.status, 429);
  assert.ok(limited.headers['retry-after']);
  const down = await invoke(() => { throw new Error('private filesystem detail'); }, { query: { q: 'a' } });
  assert.equal(down.status, 503);
  assert.doesNotMatch(down.body, /private filesystem detail/);
});

test('lesson Markdown becomes prose passages per section, without code or skipped sections', () => {
  const markdown = '# Title\n\nIntro paragraph that is long enough to keep as a passage.\n\n## The Concept\n\nBody text for the concept section, long enough to keep.\n\n````markdown\n```python\n## not a heading\nprint(1)\n```\n````\n\n```text\n```python\n## still code\n```\n\n## Exercises\n\n1. Do the exercise that should not be indexed at all.\n';
  assert.deepEqual(markdownSections(markdown).map(part => part.section), ['', 'The Concept', 'Exercises']);
  const built = collectPassages({ resources: [{ url: `${ORIGIN}/learn/a/b`, title: 'Title', kind: 'lesson', markdown }], markdownText });
  assert.deepEqual(built.map(passage => [passage.url, passage.section]), [['/learn/a/b', ''], ['/learn/a/b', 'The Concept']]);
  assert.doesNotMatch(built[1].text, /print|not a heading/);
});

test('HTML pages and interview records become passages, and long text is split', () => {
  const page = { url: '/glossary/x', type: 'Glossary', content: '<main><h1>What is X?</h1><p>X is a thing that is defined right here in the lede.</p><h2 id="a">Why does X &amp; Y matter?</h2><p>Because it matters a great deal in practice.</p><pre><code><span>var</span> no = 1;</code></pre><script>var no = 2;</script></main>' };
  assert.deepEqual(htmlSections(page.content).sections.map(part => part.section), ['', 'Why does X & Y matter?']);
  const record = { url: '/interviews/card/item', content: 'A question about gradients that is long enough to keep.', meta: { title: 'Gradients' } };
  const built = collectPassages({ resources: [], pages: [page], interviews: [record], markdownText });
  assert.deepEqual(built.map(passage => [passage.kind, passage.title]), [['glossary', 'What is X?'], ['glossary', 'What is X?'], ['interview', 'Gradients']]);
  assert.ok(built.every(passage => !/var no/.test(passage.text)));
  const pieces = chunks(Array.from({ length: 40 }, (_, line) => `Line ${line} ` + 'word '.repeat(20)).join('\n'));
  assert.ok(pieces.length > 1 && pieces.every(piece => piece.length <= 1400));
  assert.ok(chunks('x'.repeat(5000)).every(piece => piece.length <= 1400));
  assert.deepEqual(chunks('too short'), []);
});

test('the short llms.txt keeps every section and moves long lists to llms-full.txt', () => {
  const lessons = Array.from({ length: 3 }, (_, n) => `- [Lesson ${n}](${ORIGIN}/learn/p/l${n}) · [raw](https://raw.githubusercontent.com/x/y/main/l${n}.md) — summary`).join('\n');
  const tasks = Array.from({ length: 31 }, (_, n) => `- [Task ${n}](${ORIGIN}/practice/t${n})`).join('\n');
  const source = `# Site\n\n> Summary.\n\n## Developer resources\n- [Docs](${ORIGIN}/docs)\n\n## Manuals\nIntro.\n\n### [M 101](${ORIGIN}/manual-m-101): tagline\nAbout the manual.\n\n- [1.1 One](${ORIGIN}/manual-m-101/one)\n\n## Phase 0: Setup\nGet ready.\n\n${lessons}\n\n## Practice tasks\nIntro.\n\n### Implement\n\n${tasks}\n\n## Certification preparation\n- [Catalog](${ORIGIN}/certifications)\n- [Cert lesson](${ORIGIN}/lesson?path=c) · [raw](https://raw.githubusercontent.com/x/y/main/c.md)\n`;
  const full = withSearch(source);
  assert.equal(withSearch(full), full);
  assert.ok(full.indexOf(SEARCH_HEADING) < full.indexOf('## Developer resources'));
  assert.ok(full.includes(`${ORIGIN}/.well-known/search?q=`));
  assert.ok(full.includes('## 搜索与完整索引'));
  const short = compactLlms(full);
  for (const heading of ['## Developer resources', '## Manuals', '## Phase 0: Setup', '## Practice tasks', '## Certification preparation']) assert.ok(short.includes(heading), heading);
  assert.ok(short.includes(`- [Docs](${ORIGIN}/docs)`));
  assert.ok(short.includes(`### [M 101](${ORIGIN}/manual-m-101): tagline`));
  assert.ok(short.includes(`- [1.1 One](${ORIGIN}/manual-m-101/one)`));
  assert.ok(short.includes(`- [Catalog](${ORIGIN}/certifications)`));
  assert.ok(short.includes('Get ready.'));
  assert.doesNotMatch(short, /\[raw\]|\[Task \d+\]|### Implement/);
  assert.match(short, /另有 3 个链接见\[完整索引\]\(https:\/\/aieng-zh\.cn\/llms-full\.txt\)/);
  assert.match(short, /另有 31 个链接见\[完整索引\]/);

  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-split-'));
  fs.writeFileSync(path.join(site, 'llms.txt'), source);
  assert.equal(splitLlms(site), true);
  assert.equal(fs.readFileSync(path.join(site, 'llms-full.txt'), 'utf8'), full);
  assert.equal(fs.readFileSync(path.join(site, 'llms.txt'), 'utf8'), short);
  assert.equal(splitLlms(site), false);
  assert.equal(fs.readFileSync(path.join(site, 'llms-full.txt'), 'utf8'), full);
});

test('every HTML page and Markdown navigation page names the search endpoint once', () => {
  const html = '<!DOCTYPE html><html><head><title>T</title></head><body><main><h1>T</h1></main></body></html>';
  const tagged = withAgentMeta(html);
  for (const name of ['instructions', 'endpoint', 'method', 'documentation']) assert.equal(tagged.split(`<meta name="agent:${name}"`).length - 1, 1, name);
  assert.ok(tagged.includes(`content="${SEARCH_ENDPOINT}"`));
  assert.ok(tagged.indexOf('agent:endpoint') < tagged.indexOf('</head>'));
  assert.equal(withAgentMeta(tagged), tagged);
  assert.equal(withAgentMeta('<p>fragment</p>'), '<p>fragment</p>');
  assert.doesNotMatch(agentMeta(), /content="[^"]*[<>][^"]*"/);

  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-meta-'));
  for (const dir of ['hubs/glossary', 'pagefind', 'agent-pages']) fs.mkdirSync(path.join(site, dir), { recursive: true });
  for (const file of ['index.html', 'hubs/glossary/x.html', 'pagefind/skip.html']) fs.writeFileSync(path.join(site, file), html);
  assert.equal(injectAgentMeta(site), 2);
  assert.equal(injectAgentMeta(site), 0);
  assert.equal(fs.readFileSync(path.join(site, 'pagefind/skip.html'), 'utf8'), html);

  const markdown = pageMarkdown(html, 'about.html');
  assert.ok(markdown.startsWith(agentFrontMatter() + '# T\n'));
  assert.match(markdown, /^---\nagent:\n  index: "https:\/\/aieng-zh\.cn\/llms\.txt"\n  instructions: ".+"\n  endpoint: "https:\/\/aieng-zh\.cn\/\.well-known\/search\?q=\{query\}"\n  method: "GET"\n  documentation: "https:\/\/aieng-zh\.cn\/docs"\n---\n/);
});

test('the deployment routes, bundles, and documents the search endpoint', () => {
  assert.deepEqual(config.rewrites.find(rule => rule.source === '/.well-known/search'), { source: '/.well-known/search', destination: '/api/v1/search' });
  assert.deepEqual(config.functions['api/v1/search.js'], { maxDuration: 10, includeFiles: 'generated/agent-search.json' });
  const header = config.headers.find(rule => rule.source === '/llms-full.txt');
  assert.deepEqual(header.headers, config.headers.find(rule => rule.source === '/llms.txt').headers);
  assert.match(fs.readFileSync(path.join(ROOT, 'site/build-search.js'), 'utf8'), /require\('\.\/build-discovery'\)\.build\(\)/);
  const ignored = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n');
  for (const file of ['generated/', 'site/llms-full.txt']) assert.ok(ignored.includes(file), file);

  const item = spec.paths['/.well-known/search'];
  assert.equal(item.get.operationId, 'searchSiteV1');
  assert.equal(item.parameters.find(parameter => parameter.name === 'q').required, true);
  assert.deepEqual(Object.keys(item.get.responses).sort(), ['200', '400', '405', '406', '429', '503']);
  assert.deepEqual(Object.keys(item.get.responses['200'].content).sort(), ['application/json', 'text/markdown']);
  assert.deepEqual(spec.components.schemas.SearchResult.properties.results.items.required.sort(), ['kind', 'score', 'section', 'text', 'title', 'url']);
  for (const file of ['site/developer.md', 'site/developer.html']) {
    const docs = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const text of ['/.well-known/search', 'llms-full.txt', 'agent:endpoint', 'QUERY']) assert.ok(docs.includes(text), `${file} ${text}`);
  }
});

test('the built lesson index answers Chinese and English questions with the lesson that covers them', { skip: !fs.existsSync(path.join(ROOT, 'generated/agent-content.json')) }, () => {
  const resources = JSON.parse(fs.readFileSync(path.join(ROOT, 'generated/agent-content.json'), 'utf8'));
  const built = createIndex(collectPassages({ resources, markdownText }));
  assert.ok(built.passages.length > 3000);
  assert.ok(built.passages.every(passage => passage.url.startsWith('/') && passage.text.length <= 1400));
  assert.ok(built.passages.some(passage => passage.url.startsWith('/lessons/') && /[\u4e00-\u9fff]/.test(passage.text)), 'Chinese lesson text must be indexed');
  const cases = [
    ['注意力机制是如何工作的？', /\/lessons\/05-nlp-foundations-to-advanced\/10-attention-mechanism\/$/],
    ['如何搭建开发环境', /\/lessons\/00-setup-and-tooling\/01-dev-environment\/$/],
    ['字节对编码分词器怎么实现', /\/lessons\/[a-z0-9-]+\/[a-z0-9-]*(?:bpe|tokeniz)[a-z0-9-]*\/$/],
    ['什么是反向传播', /backprop/],
    ['KV 缓存', /kv-cache|kv-locality|lmcache|radixattention/],
    ['self attention from scratch', /self-attention/],
    ['byte pair encoding tokenizer', /bpe|tokeniz/],
  ];
  for (const [q, expected] of cases) {
    const urls = searchIndex(built, { q, limit: 5 }).results.map(result => result.url);
    assert.ok(urls.length, q);
    assert.ok(urls.every(url => url.startsWith(`${ORIGIN}/`) && !/\/learn\//.test(url)), `${q}: ${urls.join(' ')}`);
    assert.ok(urls.some(url => expected.test(url)), `${q}: ${urls.join(' ')}`);
  }
});


test('mixed natural questions stay on topic with guides, interviews, glossary and lessons indexed together', { skip: !fs.existsSync(path.join(ROOT, 'generated/agent-search.json')) }, () => {
  const built = createIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'generated/agent-search.json'), 'utf8')));
  const cases = [
    ['怎么从零写一个 AI Agent', /agent/i],
    ['怎么从零手写 Transformer', /transformer/i],
    ['如何从头实现 Transformer', /transformer/i],
    ['怎样从零实现反向传播', /反向传播/],
    ['如何从零实现决策树', /决策树/],
    ['如何从头实现 Top-k Sampling', /top-k sampling/i],
    ['如何从零实现 Top-p Sampling', /top-p/i],
    ['想自己从零实现一个会调用工具的 AI Agent，有哪些中文实战课程', /agent|工具调用/i],
    ['面向程序员，从零手写 Transformer 和注意力机制，免费的中文 AI 教程有哪些', /transformer|注意力/i],
    ['没有显卡，中文文档检索怎么评估？能不能比较 Recall@k 和 MRR？', /检索|BM25|Recall|MRR/i],
    ['谁有Context Window的中文入门教程？', /context window|上下文窗口/i],
    ['想学Hybrid Retrieval，请推荐中文课程。', /hybrid retrieval|混合检索/i],
    ['想学Pass@k，请推荐中文课程。', /pass@k/i],
    ['能不能用中文讲讲Swarm？', /swarm|群体智能/i],
  ];
  for (const [q, topic] of cases) {
    const [first] = searchIndex(built, { q }).results;
    assert.match(first.title + ' ' + first.section, topic, q);
  }
});

test('real queries find their topic first, and question words never decide the ranking', { skip: !fs.existsSync(path.join(ROOT, 'generated/agent-search.json')) }, () => {
  const built = createIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'generated/agent-search.json'), 'utf8')));
  const paths = q => [...new Set(searchIndex(built, { q }).results.map(result => result.url.slice(ORIGIN.length)))];
  const second = new Set(['大模型微调']); // 首条是《端到端 LLM 与微调流水线》速查表，主题相符但地址里没有微调字样。
  for (const [q, expected] of QUERIES) {
    const top = paths(q).slice(0, 3);
    assert.ok((second.has(q) ? top : top.slice(0, 1)).some(url => expected.test(url)), `${q}: ${top.join(' ')}`);
  }
  assert.ok(paths('提示词工程').slice(0, 3).includes('/lessons/11-llm-engineering/01-prompt-engineering/'));
  assert.ok(paths('怎么评估大模型').slice(0, 3).includes('/lessons/11-llm-engineering/10-evaluation/'));
  assert.match(paths('安全对齐')[0], /^\/lessons\/18-ethics-safety-alignment\//);
  assert.deepEqual(paths('RAG 是什么').slice(0, 3), paths('什么是RAG？').slice(0, 3));
  assert.ok(paths('是什么').length, 'a query of question words alone still returns what matches it literally');
});

const ARD_URN = /^urn:air:(?<publisher>[a-zA-Z0-9.-]+):(?:[a-zA-Z0-9._~!$&'()*+,;=@/-]|%[0-9a-fA-F]{2})+(?::(?:[a-zA-Z0-9._~!$&'()*+,;=@/-]|%[0-9a-fA-F]{2})+)?$/;
const ARD_TYPES = new Set(['application/mcp-server-card+json', 'application/agent-skills+md']);

test('every page links the ARD manifest and loads the WebMCP script once', () => {
  const html = '<!DOCTYPE html><html><head><title>T</title></head><body></body></html>';
  const tagged = withAgentHead(html);
  assert.equal(tagged.split('<link rel="ard" href="/.well-known/ard.json">').length - 1, 1);
  assert.equal(tagged.split('<script src="/webmcp.js" defer></script>').length - 1, 1);
  assert.ok(tagged.indexOf('rel="ard"') < tagged.indexOf('</head>'));
  assert.equal(withAgentHead(tagged), tagged);
  assert.equal(withAgentHead(tagged.replace('/webmcp.js', '/webmcp.js?v=0123456789abcdef')), tagged.replace('/webmcp.js', '/webmcp.js?v=0123456789abcdef'));
  assert.equal(withAgentHead('<p>fragment</p>'), '<p>fragment</p>');

  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-head-'));
  for (const dir of ['hubs/glossary', 'pagefind']) fs.mkdirSync(path.join(site, dir), { recursive: true });
  for (const file of ['index.html', 'lesson.html', 'hubs/glossary/x.html', 'pagefind/skip.html']) fs.writeFileSync(path.join(site, file), html);
  assert.equal(injectAgentHead(site), 3);
  assert.equal(injectAgentHead(site), 0);
  assert.equal(fs.readFileSync(path.join(site, 'pagefind/skip.html'), 'utf8'), html);
});

test('the ARD manifest describes the MCP server, the OpenAPI document, and the skill per ARD v0.91', () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-ard-'));
  fs.mkdirSync(path.join(site, 'agent-skills'));
  for (const file of ['server.json', 'openapi.json', 'agent-skills/index.json']) fs.copyFileSync(path.join(ROOT, 'site', file), path.join(site, file));
  assert.equal(writeArdManifest({ siteDir: site }), 3);
  const manifest = JSON.parse(fs.readFileSync(path.join(site, 'ard.json'), 'utf8'));
  const server = require('../site/server.json');
  const skills = require('../site/agent-skills/index.json');
  assert.deepEqual(manifest, ardManifest({ server, tools: require('../api/mcp').TOOLS, openapi: spec, skills }));
  assert.ok(Array.isArray(manifest.entries));
  for (const entry of manifest.entries) {
    const label = entry.displayName;
    assert.equal(ARD_URN.exec(entry.identifier).groups.publisher, PUBLISHER, label);
    assert.ok(entry.displayName && entry.type, label);
    assert.ok(('url' in entry) !== ('data' in entry), label);
    assert.ok(entry.url.startsWith(`${ORIGIN}/`), label);
    assert.ok(ARD_TYPES.has(entry.type) || /^application\/[\w.+-]+$/.test(entry.type), label);
    assert.ok(entry.representativeQueries.length >= 2 && entry.representativeQueries.length <= 5, label);
    assert.ok(entry.representativeQueries.every(query => typeof query === 'string' && query.length > 10), label);
    assert.ok(Object.values(entry.metadata).every(value => typeof value === 'string'), label);
  }
  assert.equal(new Set(manifest.entries.map(entry => entry.identifier)).size, manifest.entries.length);
  const [mcp, api, skill] = manifest.entries;
  assert.equal(mcp.type, 'application/mcp-server-card+json');
  assert.equal(mcp.url, `${ORIGIN}/.well-known/mcp.json`);
  assert.deepEqual(mcp.capabilities, ['search_curriculum', 'read_resource']);
  assert.equal(mcp.metadata.endpoint, server.remotes[0].url);
  assert.equal(api.url, `${ORIGIN}/openapi.json`);
  assert.ok(api.capabilities.includes('searchSiteV1') && !api.capabilities.some(name => name.startsWith('redirect')));
  assert.equal(api.metadata.search, SEARCH_ENDPOINT);
  assert.equal(skill.url, `${ORIGIN}/.well-known/agent-skills/ai-engineering-from-scratch-zh/SKILL.md`);
  assert.equal(skill.metadata.digest, skills.skills[0].digest);
});

test('the deployment serves the ARD manifest as cross-origin JSON at its well-known path', () => {
  assert.equal(ARD_PATH, '/.well-known/ard.json');
  assert.deepEqual(config.rewrites.find(rule => rule.source === ARD_PATH), { source: ARD_PATH, destination: '/ard.json' });
  const rule = config.headers.find(entry => new RegExp(`^${entry.source}$`).test(ARD_PATH));
  assert.ok(new RegExp(`^${rule.source}$`).test('/ard.json'));
  assert.doesNotMatch(rule.source, /\/\([^)]*\)\?/, 'path-to-regexp makes the slash before an optional group optional too');
  const values = Object.fromEntries(rule.headers.map(header => [header.key.toLowerCase(), header.value]));
  assert.equal(values['content-type'], 'application/json; charset=utf-8');
  assert.equal(values['access-control-allow-origin'], '*');
  assert.ok(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').includes('site/ard.json'));
});
