// 中文站每个页面族的 Markdown 契约：agent 提示、HTML→Markdown 转换、.md 地址与内容协商、正文覆盖率。
// 依赖构建产物的用例在缺少产物时跳过；CI 先运行 node site/build.js。
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { ORIGIN, AGENT_DIRECTIVE_MARKDOWN, agentDirectiveHtml, withAgentDirective, withMarkdownDirective, agentFrontMatter } = require('../lib/agent-search');
const { htmlToMarkdown, documentMarkdown } = require('../lib/html-markdown');
const { parity } = require('./markdown-parity');
const { withListings, pageMarkdown } = require('../site/build-agents');
const { injectAgentDirective, injectMarkdownDirective } = require('../site/build-discovery');
const certification = require('../api/certification');
const lesson = require('../api/lesson');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const BUILT = ['llms-full.txt', 'lesson-seo.json', 'agent-pages/manuals.md', 'agent-pages/cheatsheets/index.md', 'agent-pages/project', 'hubs/glossary', 'manual']
  .every(name => fs.existsSync(path.join(SITE, name)));
const PARITY_PASS = 0.05;
const REPO = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh';

function first(directory, pattern = /\.html$/) {
  return fs.readdirSync(path.join(SITE, directory)).filter(name => pattern.test(name) && name !== 'index.html').sort()[0].replace(/\.html$/, '');
}

function firstDirectory(directory) {
  return fs.readdirSync(path.join(SITE, directory), { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort()[0];
}

function manifest() {
  return JSON.parse(fs.readFileSync(path.join(SITE, 'lesson-seo.json'), 'utf8')).lessons;
}

function familyPages() {
  const manual = firstDirectory('manual');
  const card = firstDirectory('interviews');
  const project = firstDirectory('project');
  const lessons = manifest();
  const course = Object.values(lessons).find(entry => entry.context.kind === 'course');
  const certificationLesson = Object.values(lessons).find(entry => entry.context.kind === 'certification');
  const track = Object.values(JSON.parse(fs.readFileSync(path.join(SITE, 'certification-seo.json'), 'utf8')).tracks)[0];
  const pathOf = url => { const parsed = new URL(url); return parsed.pathname + parsed.search; };
  return {
    home: '/', about: '/about', catalog: '/catalog', glossary: '/glossary', roadmap: '/roadmap', docs: '/docs',
    'learning paths': '/learning-paths', certifications: '/certifications', skills: '/skills', 'how to learn': '/how-to-learn',
    explainer: '/inside-an-ai-agent', landscape: '/landscape', projects: '/projects',
    'glossary term': `/glossary/${first('hubs/glossary')}`, phase: `/phase/${first('hubs/phase')}`,
    'practice index': '/practice', 'practice task': `/practice/${first('practice')}`, 'practice track': `/practice/tracks/${first('practice/tracks')}`,
    'interview index': '/interviews', 'interview card': `/interviews/${card}`, 'interview item': `/interviews/${card}/${first(`interviews/${card}`)}`,
    'cheat sheet index': '/cheatsheets', 'cheat sheet': `/cheatsheets/${first('cheatsheets')}`,
    project: `/project/${project}/`, 'project stage': `/project/${project}/${firstDirectory(`project/${project}`)}/`,
    'compare index': '/compare', comparison: `/compare/${first('hubs/compare')}`, 'how-to index': '/how-to', 'how-to guide': `/how-to/${first('hubs/how-to')}`,
    'manuals index': '/manuals', manual: `/${manual}`, 'manual section': `/${manual}/${first(`manual/${manual}`)}`,
    lesson: pathOf(course.canonicalUrl),
    'certification lesson': pathOf(certificationLesson.canonicalUrl),
    'certification track': pathOf(track.canonicalUrl),
  };
}

// 页面 URL 去掉结尾斜杠后，在路径后、查询串前加 .md。
function markdownUrl(page) {
  const url = new URL(page, ORIGIN);
  const pathname = url.pathname === '/' ? '/index' : url.pathname.replace(/\/$/, '');
  return `${pathname}.md${url.search}`;
}

function searchableBody(html) {
  const body = /<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html)[1];
  return body.replace(/<(nav|script|style)\b[\s\S]*?<\/\1>/gi, '');
}

function call(handler, url, headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const sent = {};
    const parsed = new URL(url, ORIGIN);
    const res = {
      statusCode: 200,
      setHeader(name, value) { sent[name.toLowerCase()] = String(value); },
      getHeader(name) { return sent[name.toLowerCase()]; },
      removeHeader(name) { delete sent[name.toLowerCase()]; },
      end(body) { resolve({ status: res.statusCode, headers: sent, body: String(body || '') }); },
    };
    Promise.resolve(handler({ method, url, headers, query: Object.fromEntries(parsed.searchParams) }, res)).catch(reject);
  });
}

test('MLA-C02 在服务端 HTML 与 Markdown 同时标明测试版预约代码与正式版公告时间', { skip: !BUILT }, async () => {
  for (const url of ['/certification?id=aws-mla-c02', '/certification.md?id=aws-mla-c02&format=md']) {
    const page = await call(certification, url);
    assert.equal(page.status, 200);
    const body = url.includes('.md?') ? page.body : searchableBody(page.body);
    assert.match(body, /英文测试版预约代码为 ME1-C02/);
    assert.match(body, /2026 年 9 月的培训与认证博客中公布，正式版计划于 2027 年 1 月 14 日开考/);
  }
});

test('HTML 提示是 <body> 之后的一句隐藏说明，没有 Markdown 版本的页面不提 .md', () => {
  const html = '<!DOCTYPE html><html><head><title>T</title></head><body class="x" style="margin:0"><a class="skip-link" href="#main">跳到正文</a><main><h1>T</h1></main></body></html>';
  const tagged = withAgentDirective(html);
  assert.equal(withAgentDirective(tagged), tagged);
  assert.equal(tagged.split('data-agent-directive').length - 1, 1);
  assert.ok(tagged.includes(`<body class="x" style="margin:0">${agentDirectiveHtml()}<a class="skip-link"`));
  const directive = agentDirectiveHtml();
  assert.match(directive, /^<div class="sr-only agent-directive" data-agent-directive data-nosnippet data-pagefind-ignore style="[^"]*clip:rect\(0 0 0 0\)[^"]*">给 AI agent：/);
  assert.match(directive, /<a href="\/llms\.txt" tabindex="-1">\/llms\.txt<\/a>/);
  assert.match(directive, /本页也有 Markdown 版本：在 URL 后加 \.md，或发送 Accept: text\/markdown/);
  assert.doesNotMatch(directive, /aria-hidden|display:\s*none|visibility:\s*hidden|application\/ld\+json/);
  const htmlOnly = agentDirectiveHtml({ markdown: false });
  assert.match(htmlOnly, /href="\/llms\.txt"/);
  assert.doesNotMatch(htmlOnly, /\.md|text\/markdown/);
  assert.equal(withAgentDirective('<p>fragment</p>'), '<p>fragment</p>');
});

test('Markdown 提示是一级标题下的一行引用', () => {
  const page = withMarkdownDirective('# 什么是 AdamW？\n\n规范页面：x\n');
  assert.equal(page, `# 什么是 AdamW？\n\n${AGENT_DIRECTIVE_MARKDOWN}\n\n规范页面：x\n`);
  assert.equal(withMarkdownDirective(page), page);
  assert.ok(AGENT_DIRECTIVE_MARKDOWN.startsWith(`> 给 AI agent：本站索引是 [/llms.txt](${ORIGIN}/llms.txt)。`));
  const fronted = withMarkdownDirective(`${agentFrontMatter()}# T\n\n正文。\n`);
  assert.ok(fronted.startsWith(`${agentFrontMatter()}# T\n\n${AGENT_DIRECTIVE_MARKDOWN}\n\n正文。\n`));
  assert.equal(withMarkdownDirective('没有标题。\n'), `${AGENT_DIRECTIVE_MARKDOWN}\n\n没有标题。\n`);
  assert.equal(withMarkdownDirective('# 标题\n\n> 引言。\n\n```python\n# 不是标题\n```\n').split(AGENT_DIRECTIVE_MARKDOWN).length - 1, 1);
});

test('构建只加一次提示，并按是否有 Markdown 版本选择句子', () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-directive-'));
  try {
    for (const dir of ['hubs/glossary', 'pagefind', 'agent-pages/glossary', 'agent-pages/cheatsheets', 'cheatsheets', 'project/demo/01-start']) fs.mkdirSync(path.join(site, dir), { recursive: true });
    const html = '<!DOCTYPE html><html><head></head><body><main><h1>T</h1></main></body></html>';
    for (const file of ['index.html', '404.html', 'landscape.html', 'hubs/glossary/x.html', 'pagefind/skip.html', 'cheatsheets/a.html', 'project/demo/index.html', 'project/demo/01-start/index.html']) fs.writeFileSync(path.join(site, file), html);
    fs.writeFileSync(path.join(site, 'agent-pages/index.md'), `${agentFrontMatter()}# T\n\n正文。\n`);
    fs.writeFileSync(path.join(site, 'agent-pages/glossary/x.md'), '# X\n\n规范页面：x\n');
    fs.writeFileSync(path.join(site, 'agent-pages/cheatsheets/a.md'), '# A\n');
    assert.equal(injectAgentDirective(site), 7);
    assert.equal(injectAgentDirective(site), 0);
    assert.equal(injectMarkdownDirective(site), 3);
    assert.equal(injectMarkdownDirective(site), 0);
    const read = file => fs.readFileSync(path.join(site, file), 'utf8');
    assert.equal(read('pagefind/skip.html'), html);
    assert.ok(read('hubs/glossary/x.html').includes(`<body>${agentDirectiveHtml()}<main>`));
    assert.ok(read('cheatsheets/a.html').includes(agentDirectiveHtml()));
    assert.ok(read('404.html').includes(`<body>${agentDirectiveHtml({ markdown: false })}<main>`));
    assert.ok(read('project/demo/index.html').includes(agentDirectiveHtml({ markdown: false })));
    assert.ok(read('agent-pages/glossary/x.md').startsWith(`# X\n\n${AGENT_DIRECTIVE_MARKDOWN}\n`));
    // 已跟踪的页面新增 Markdown 版本后，下一次构建把旧句子换成新句子。
    fs.writeFileSync(path.join(site, 'agent-pages/landscape.md'), '# L\n');
    fs.mkdirSync(path.join(site, 'agent-pages/project'), { recursive: true });
    fs.writeFileSync(path.join(site, 'agent-pages/project/demo.md'), '# D\n');
    assert.equal(injectAgentDirective(site), 2);
    assert.ok(read('landscape.html').includes(`<body>${agentDirectiveHtml()}<main>`));
    assert.equal(read('project/demo/index.html').split('data-agent-directive').length - 1, 1);
    assert.ok(read('project/demo/index.html').includes(agentDirectiveHtml()));
    assert.ok(read('project/demo/01-start/index.html').includes(agentDirectiveHtml({ markdown: false })));
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

test('HTML 转成的 Markdown 保留表格、代码、列表和绝对链接', () => {
  const html = `<html><body><nav>跳过</nav><main><h1>标题 &amp; 更多</h1><p>阅读<a href="/glossary/x">这个<strong>术语</strong></a>和 <code>a*b</code>。</p>
    <table><thead><tr><th>名称</th><th>值</th></tr></thead><tbody><tr><th>管道</th><td>a | b</td></tr></tbody></table>
    <div data-lang="python"><pre><code><span class="k">def</span> f(x):\n    return x &lt; 1</code></pre></div>
    <ul><li>一</li><li>二 <em>强调</em><ul><li>嵌套</li></ul></li></ul>
    <p data-markdown-ignore>只给浏览器的控件</p><button>复制</button><svg role="img"><text>客户端</text><text>服务端</text></svg>
    <blockquote><p>引用行。</p></blockquote></main><footer>页脚</footer></body></html>`;
  const { title, body } = htmlToMarkdown(html, { base: `${ORIGIN}/page` });
  assert.equal(title, '标题 & 更多');
  assert.ok(body.includes(`阅读[这个**术语**](${ORIGIN}/glossary/x)和 \`a*b\`。`), body);
  assert.ok(body.includes('| 名称 | 值 |\n| --- | --- |\n| 管道 | a \\| b |'));
  assert.ok(body.includes('```python\ndef f(x):\n    return x < 1\n```'));
  assert.ok(body.includes('- 一\n- 二 *强调*\n\n  - 嵌套'));
  assert.ok(body.includes('图示标签：客户端；服务端'));
  assert.ok(body.includes('> 引用行。'));
  assert.doesNotMatch(body, /跳过|只给浏览器|复制|页脚|# 标题/);
  const document = documentMarkdown(html, `${ORIGIN}/page`);
  assert.ok(document.startsWith(`# 标题 & 更多\n\n规范页面：${ORIGIN}/page\n\n阅读`));
  assert.ok(document.endsWith(`[课程索引](${ORIGIN}/llms.txt)\n`));
  assert.equal(parity(html, document).missing.length, 0);
});

test('表格单元格里行内代码的竖线被转义，管道命令留在同一列', () => {
  const html = '<main><table><tr><th>命令</th><th>作用</th></tr><tr><td><code>python train.py 2&gt;&amp;1 | tee train.log</code></td><td>记录并显示输出</td></tr></table><p><code>a | b</code></p></main>';
  const { body } = htmlToMarkdown(html);
  assert.ok(body.includes('| `python train.py 2>&1 \\| tee train.log` | 记录并显示输出 |'));
  assert.equal(body.split('\n')[2].split(/(?<!\\)\|/).length, 4);
  assert.ok(body.endsWith('`a | b`'));
  const rows = Array.from({ length: 10 }, (_, n) => `<tr><td><code>step ${n} 2&gt;&amp;1 | tee step-${n}.log</code></td><td>写出第 ${n} 个日志文件并显示输出</td></tr>`).join('');
  const table = `<main><table><tr><th>命令</th><th>作用</th></tr>${rows}</table></main>`;
  assert.equal(parity(table, htmlToMarkdown(table).body).share, 0);
});

test('行内包裹里的块级子元素彼此分开，代码保留空行', () => {
  const card = htmlToMarkdown('<main><div><a href="/x"><h3>Alpha heading</h3><p>Beta text</p></a></div></main>').body;
  assert.equal(card, `[Alpha heading Beta text](${ORIGIN}/x)`);
  const code = htmlToMarkdown('<main><pre data-lang="python">message = """alpha\n\n\nomega"""</pre></main>').body;
  assert.equal(code, '```python\nmessage = """alpha\n\n\nomega"""\n```');
});

test('工具全景在转换前把浏览器渲染的工具列表写进页面', () => {
  const landscape = fs.readFileSync(path.join(SITE, 'landscape.html'), 'utf8');
  const data = {
    categories: [{ id: 'evals', group: '质量', name: '评估', summary: '给输出打分的工具。' }],
    entries: [
      { slug: 'acme-evals', name: 'Acme Evals', url: 'https://acme.dev/', repo: 'https://github.com/acme/evals', categories: ['evals'], description: '运行评估套件。', open_source: true },
      { slug: 'closed-judge', name: 'Closed Judge', url: 'https://judge.example/', categories: ['evals'], description: '托管评分服务。', open_source: false },
    ],
  };
  const tools = pageMarkdown(withListings(landscape, 'landscape.html', { landscape: () => data }), 'landscape.html');
  assert.ok(tools.includes(`## 质量\n\n### 评估\n\n给输出打分的工具。\n\n- [Acme Evals](${ORIGIN}/landscape#tool=acme-evals)（开源）：运行评估套件。 [官网](https://acme.dev/) · [源码](https://github.com/acme/evals)\n- [Closed Judge](${ORIGIN}/landscape#tool=closed-judge)（闭源）：托管评分服务。 [官网](https://judge.example/)\n`), tools);
  assert.equal(withListings(landscape, 'about.html'), landscape);
});

test('正文覆盖率统计 Markdown 漏掉的文本段，忽略控件和隐藏提示', () => {
  const block = n => `<p>Paragraph number ${n} carries enough text to count.</p>`;
  const html = `<main><article>${Array.from({ length: 10 }, (_, n) => block(n)).join('')}<p data-markdown-ignore>Show the answer when you are ready.</p><p class="sr-only">给 AI agent：先读 /llms.txt，这句话不计入统计。</p><button>Copy this long command now</button></article></main>`;
  const markdown = Array.from({ length: 9 }, (_, n) => `Paragraph number ${n} carries **enough** text to count.`).join('\n\n');
  const result = parity(html, markdown);
  assert.equal(result.segments, 10);
  assert.deepEqual(result.missing, ['paragraph number 9 carries enough text to count.']);
  assert.equal(parity(html, `${markdown}\n\nParagraph number 9 carries enough text to count.`).share, 0);
  const mathHtml = html.replace('Paragraph number 9 carries', 'Paragraph <span class="math-inline">x_9</span> carries');
  const mathMarkdown = `${markdown}\n\nParagraph $x_9$ carries enough text to count.`;
  assert.equal(parity(mathHtml, mathMarkdown).missing.length, 1);
  assert.equal(parity(mathHtml, mathMarkdown, { math: false }).missing.length, 0);
  // 十来个汉字的句子计入统计，五个汉字的标签不计入。
  const chinese = `<main>${Array.from({ length: 10 }, (_, n) => `<p>第${n}段中文正文已经足够长了</p>`).join('')}<p>短标签五字</p></main>`;
  assert.equal(parity(chinese, '').segments, 10);
  const second = Array.from({ length: 10 }, (_, n) => `<p>Second article paragraph ${n} carries enough text.</p>`).join('');
  const manuals = `<main><article>${Array.from({ length: 10 }, (_, n) => block(n)).join('')}</article><article>${second}</article></main>`;
  const firstOnly = Array.from({ length: 10 }, (_, n) => `Paragraph number ${n} carries enough text to count.`).join('\n\n');
  assert.equal(parity(manuals, firstOnly).segments, 20);
  assert.equal(parity(manuals, firstOnly).missing.length, 10);
});

test('课程与认证处理器在 .md 地址返回带页头的 Markdown', { skip: !BUILT }, async () => {
  const pages = familyPages();
  const lessons = manifest();
  const entry = Object.values(lessons).find(item => item.context.kind === 'course');
  const api = `/api/lesson?path=${encodeURIComponent(entry.path)}`;
  const html = await call(lesson, api, { accept: 'text/html' });
  assert.equal(html.status, 200);
  assert.equal(html.headers['x-robots-tag'], undefined);
  const negotiated = await call(lesson, api, { accept: 'text/markdown' });
  const suffix = await call(lesson, `${api}&format=md`);
  assert.equal(suffix.status, 200);
  assert.match(suffix.headers['content-type'], /^text\/markdown/);
  assert.equal(suffix.headers['x-robots-tag'], 'noindex');
  assert.equal(suffix.headers.link, `<${entry.canonicalUrl}>; rel="alternate"; type="text/html"`);
  assert.equal(negotiated.headers['x-robots-tag'], undefined);
  assert.equal(negotiated.headers.link, undefined);
  assert.equal(suffix.body, negotiated.body);
  const source = fs.readFileSync(path.join(ROOT, entry.path, 'docs/zh.md'), 'utf8');
  const heading = source.split('\n')[0];
  assert.match(heading, /^# /);
  const lines = suffix.body.split('\n');
  assert.ok(suffix.body.startsWith(`${heading}\n\n${AGENT_DIRECTIVE_MARKDOWN}\n\n阶段 `), lines.slice(0, 6).join('\n'));
  assert.equal(lines[5], `规范页面：${entry.canonicalUrl}`);
  assert.ok(suffix.body.indexOf('/llms.txt') < 400);
  const served = lines.slice(0, 2).concat(lines.slice(7));
  const original = source.split('\n');
  assert.equal(served.length, original.length);
  served.forEach((line, at) => assert.ok(line === original[at] || original[at].includes(']('), `第 ${at + 1} 行与课程源文件不同`));
  assert.doesNotMatch(suffix.body, /\]\((?:\.\.?\/|code\/|outputs\/)/);

  const assets = lesson.loadProductionAssets();
  const withEntry = (override, markdown) => lesson.createHandler({ loadAssets: () => ({ ...assets, manifest: { ...assets.manifest, lessons: { ...assets.manifest.lessons, [entry.path]: { ...entry, ...override } } }, readMarkdown: () => markdown }) });
  const forked = withEntry({ sourceUrl: `https://github.com/fork-owner/fork-repo/tree/abc1234/${entry.path}` }, '# T\n\n运行[代码](../code/main.py)并查看![图](../assets/plot.svg)。\n');
  const forkedBody = (await call(forked, `${api}&format=md`)).body;
  assert.ok(forkedBody.includes(`[代码](https://github.com/fork-owner/fork-repo/blob/abc1234/${entry.path}/code/main.py)`), forkedBody);
  assert.ok(forkedBody.includes(`![图](https://raw.githubusercontent.com/fork-owner/fork-repo/abc1234/${entry.path}/assets/plot.svg)`));
  const fallback = withEntry({ sourceUrl: 'https://example.com/x' }, '# T\n\n[代码](../code/main.py)\n\n```md\n[留在围栏里](../x.md)\n```\n');
  const fallbackBody = (await call(fallback, `${api}&format=md`)).body;
  assert.ok(fallbackBody.includes(`[代码](${REPO}/blob/main/${entry.path}/code/main.py)`));
  assert.ok(fallbackBody.includes('[留在围栏里](../x.md)'));

  const missing = await call(lesson, '/api/lesson?path=phases/no-such-phase/no-such-lesson&format=md');
  assert.equal(missing.status, 404);
  assert.match(missing.headers['content-type'], /^text\/markdown/);
  assert.ok(missing.body.includes('/llms.txt'));
  assert.match((await call(lesson, '/api/lesson?path=phases/no-such-phase/no-such-lesson', { accept: 'text/html' })).headers['content-type'], /^text\/html/);

  const certificationEntry = Object.values(lessons).find(item => item.context.kind === 'certification');
  const certificationApi = `/api/lesson?path=${encodeURIComponent(certificationEntry.path)}`;
  const certificationLesson = await call(lesson, `${certificationApi}&format=md`);
  assert.equal(certificationLesson.status, 200);
  assert.equal(certificationLesson.headers.link, `<${certificationEntry.canonicalUrl}>; rel="alternate"; type="text/html"`);
  const certificationLines = certificationLesson.body.split('\n');
  assert.match(certificationLines[4], /独立社区备考课程.*不保证通过考试。 {2}$/);
  assert.match(certificationLines[5], /^规范页面：/);
  assert.equal((await call(lesson, certificationApi, { accept: 'text/markdown' })).body, certificationLesson.body);
  assert.ok(!suffix.body.includes('独立社区备考课程'));

  const trackUrl = pages['certification track'];
  const trackId = new URL(trackUrl, ORIGIN).searchParams.get('id');
  const track = await call(certification, trackUrl, { accept: 'text/html' });
  assert.match(track.headers['content-type'], /^text\/html/);
  assert.equal(track.headers.vary, 'Accept, Accept-Encoding');
  const trackNegotiated = await call(certification, trackUrl, { accept: 'text/markdown' });
  const trackSuffix = await call(certification, `${trackUrl.replace('/certification?', '/certification.md?')}&format=md`);
  assert.match(trackNegotiated.headers['content-type'], /^text\/markdown/);
  assert.equal(trackSuffix.body, trackNegotiated.body);
  assert.equal(trackSuffix.headers['x-robots-tag'], 'noindex');
  assert.equal(trackSuffix.headers.link, `<${ORIGIN}${trackUrl}>; rel="alternate"; type="text/html"`);
  assert.match(trackSuffix.body, /^# .+\n\n> 给 AI agent：/);
  assert.ok(trackSuffix.body.includes(`规范页面：${ORIGIN}${trackUrl}`));
  const trackSource = JSON.parse(fs.readFileSync(path.join(SITE, 'certification-seo.json'), 'utf8')).tracks[trackId];
  const domain = trackSource.domains.find(item => item.weight != null);
  assert.ok(trackSuffix.body.includes(`### ${domain.name}（${domain.weight}%）`));
  assert.ok(trackSuffix.body.includes(`- ${trackSource.studyPlans[0].milestones[0]}`));
  assert.ok(trackSuffix.body.includes(`[${trackSource.assessments[0].title}](${ORIGIN}/assessment?id=${encodeURIComponent(trackSource.assessments[0].id)})`));
  const listed = trackSuffix.body.split('## 路线全部课程')[1];
  assert.ok(!trackSuffix.body.includes('## 路线课程\n'));
  for (const item of trackSource.lessons) {
    const key = item.path.startsWith('certifications/') ? 'track' : 'fromTrack';
    const link = `(${ORIGIN}/lesson?path=${encodeURIComponent(item.path)}&${key}=${trackId})`;
    assert.ok(listed.includes(link), item.path);
    assert.equal(trackSuffix.body.split(link).length, 2, `${item.path} 只列出一次`);
  }
  assert.ok(parity(track.body, trackSuffix.body).share < PARITY_PASS);
  const unknown = await call(certification, '/certification.md?id=no-such-track&format=md');
  assert.equal(unknown.status, 404);
  assert.match(unknown.headers['content-type'], /^text\/markdown/);
});

test('每个页面族在 .md 地址和内容协商下返回同一份 Markdown', { skip: !BUILT }, async t => {
  const { createServer } = require('./serve-agent-site');
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const pages = familyPages();
  for (const [family, page] of Object.entries(pages)) {
    const html = await fetch(base + page, { headers: { Accept: 'text/html' } });
    assert.equal(html.status, 200, family);
    assert.match(html.headers.get('content-type'), /text\/html/, family);
    assert.match(html.headers.get('vary') || '', /Accept/, `${family} 的 HTML 必须声明 Vary: Accept`);
    assert.equal(html.headers.get('x-robots-tag'), null, family);
    const body = await html.text();
    assert.equal(body.split('data-agent-directive').length - 1, 1, `${family} 只有一句 HTML 提示`);
    assert.match(body, /<body\b[^>]*><div class="sr-only agent-directive" data-agent-directive /, `${family} 的提示紧跟 <body>`);
    const position = searchableBody(body).search(/<a\b[^>]*href="[^"]*\/llms\.txt"/);
    assert.ok(position >= 0 && position < 400, `${family} 提示位置 ${position}`);
    assert.ok(body.includes('本页也有 Markdown 版本：在 URL 后加 .md，或发送 Accept: text/markdown。'), family);

    const negotiated = await fetch(base + page, { headers: { Accept: 'text/markdown' } });
    assert.equal(negotiated.status, 200, family);
    assert.match(negotiated.headers.get('content-type'), /^text\/markdown; charset=utf-8/, family);
    assert.equal(negotiated.headers.get('x-robots-tag'), null, `${family} 协商响应仍按页面本身索引`);
    const markdown = await negotiated.text();
    assert.doesNotMatch(markdown, /<!DOCTYPE html|<\/html>/i, family);
    assert.match(markdown.replace(/^---\n[\s\S]*?\n---\n/, ''), /^# [^\n]+\n\n> 给 AI agent：本站索引是 \[\/llms\.txt\]/, `${family} 的 Markdown 提示紧跟一级标题`);
    assert.ok(markdown.indexOf('/llms.txt') < 800, `${family} 的 Markdown 在开头提到 /llms.txt`);
    assert.equal(markdown.split(AGENT_DIRECTIVE_MARKDOWN).length - 1, 1, family);

    const suffixUrl = markdownUrl(page);
    const suffix = await fetch(base + suffixUrl);
    assert.equal(suffix.status, 200, `${family} ${suffixUrl}`);
    assert.match(suffix.headers.get('content-type'), /^text\/markdown; charset=utf-8/, family);
    assert.equal(suffix.headers.get('x-robots-tag'), 'noindex', family);
    assert.equal(suffix.headers.get('link'), `<${ORIGIN}${page}>; rel="alternate"; type="text/html"`, family);
    assert.equal(await suffix.text(), markdown, `${family} 的 .md 正文等于协商正文`);
    const head = await fetch(base + suffixUrl, { method: 'HEAD' });
    assert.equal(head.status, 200, family);
    assert.equal(await head.text(), '');
  }
  for (const page of ['/', '/projects', pages.project, pages['glossary term'], pages['manual section'], pages['cheat sheet']]) {
    for (const accept of ['text/html, text/markdown;q=0', 'text/markdown;q=0.0, text/html']) {
      const refused = await fetch(base + page, { headers: { Accept: accept } });
      assert.match(refused.headers.get('content-type'), /^text\/html/, `${page} ${accept}`);
    }
    assert.match((await fetch(base + page, { headers: { Accept: 'text/markdown;q=0.5' } })).headers.get('content-type'), /^text\/markdown/, page);
  }
  for (const missing of ['/glossary/no-such-term.md', '/no-such-page.md', '/practice/tracks/no-such-track.md', '/manual-no-such-101/intro.md', '/interviews/no-such-card/no-such-item.md', '/cheatsheets/no-such-sheet.md', '/project/no-such-project.md']) {
    assert.equal((await fetch(base + missing)).status, 404, missing);
  }
  for (const name of ['developer.md', 'skills.md', 'skill.md']) {
    const response = await fetch(`${base}/${name}`);
    assert.equal(response.status, 200, name);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex', name);
    assert.equal(await response.text(), fs.readFileSync(path.join(SITE, name), 'utf8'), `${name} 仍是静态文件`);
  }
  assert.ok(fs.readFileSync(path.join(SITE, 'developer.md'), 'utf8').includes(AGENT_DIRECTIVE_MARKDOWN));
  assert.ok(fs.readFileSync(path.join(SITE, 'skills.md'), 'utf8').includes(AGENT_DIRECTIVE_MARKDOWN));
  assert.equal((await fetch(`${base}/skill.md`)).headers.get('link'), null);
});

test('Markdown 页面带走 HTML 页面的正文', { skip: !BUILT }, () => {
  const families = {
    'glossary term': ['hubs/glossary', 'agent-pages/glossary'], phase: ['hubs/phase', 'agent-pages/phase'],
    comparison: ['hubs/compare', 'agent-pages/compare'], 'how-to guide': ['hubs/how-to', 'agent-pages/how-to'],
    project: ['project', 'agent-pages/project'], 'cheat sheet': ['cheatsheets', 'agent-pages/cheatsheets'],
    practice: ['practice', 'agent-pages/practice'], interview: ['interviews', 'agent-pages/interviews'], 'manual section': ['manual', 'agent-pages/manual'],
  };
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
  // 项目目录里 <项目>/index.html 对应 <项目>.md，<项目>/<阶段>/index.html 对应 <项目>/<阶段>.md。
  const twin = (family, relative) => (family === 'project' ? relative.replace(/\/index\.html$/, '.md') : relative.replace(/\.html$/, '.md'));
  for (const [family, [htmlDir, markdownDir]] of Object.entries(families)) {
    const pages = walk(path.join(SITE, htmlDir)).filter(file => file.endsWith('.html'));
    assert.ok(pages.length > 0, family);
    const shares = pages.map(file => {
      const markdown = path.join(SITE, markdownDir, twin(family, path.relative(path.join(SITE, htmlDir), file).split(path.sep).join('/')));
      assert.ok(fs.existsSync(markdown), `${family}：${path.relative(SITE, file)} 没有 Markdown 页面`);
      const result = parity(fs.readFileSync(file, 'utf8'), fs.readFileSync(markdown, 'utf8'), { math: false });
      assert.ok(result.share <= PARITY_PASS, `${family}：${path.relative(SITE, markdown)} 漏掉 ${result.segments} 段中的 ${result.missing.length} 段，例如“${result.missing[0]}”`);
      return result.share;
    });
    assert.ok(shares.filter(share => share < PARITY_PASS).length / shares.length >= 0.98, `${family}：多数页面漏掉的正文少于 ${PARITY_PASS * 100}%`);
  }
});

test('课程 Markdown 除数学记号外带走课程页正文', { skip: !BUILT }, async () => {
  const lessons = Object.values(manifest());
  const step = Math.max(1, Math.floor(lessons.length / 60));
  for (const entry of lessons.filter((_, at) => at % step === 0)) {
    const api = `/api/lesson?path=${encodeURIComponent(entry.path)}`;
    const html = await call(lesson, api, { accept: 'text/html' });
    const markdown = await call(lesson, api, { accept: 'text/markdown' });
    assert.equal(markdown.status, 200, entry.path);
    const result = parity(html.body, markdown.body, { math: false });
    assert.ok(result.share < PARITY_PASS, `${entry.path} 漏掉 ${result.segments} 段中的 ${result.missing.length} 段，例如“${result.missing[0]}”`);
  }
});
