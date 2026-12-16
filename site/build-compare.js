#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
// 对比文章与实操指南：从 compare/ 的中文源生成 /compare/ 与 /how-to/ 静态页、Markdown 副本、
// 站点地图条目和 compare-map.json（课程页与术语页的反向链接）。产物均为构建生成，不提交。
const markdown = require('./md-render');
const code = require('./lib/code');
const { lessonCleanPath, lessonStaticPath, glossaryLookupKey, termPath } = require('../lib/hub-routes');
const { SITE_HEADER, breadcrumbJsonLd, longDate } = require('./build-hubs');
const { versionHtml } = require('./version-assets');

const ORIGIN = 'https://aieng-zh.cn';
const SITE_NAME = 'AI 工程从零开始';
// 原文作者与中文版维护者，署名约定同 README 与关于页。
const AUTHOR = { '@type': 'Person', name: 'Rohit Ghumare', url: 'https://github.com/rohitg00' };
const TRANSLATOR = { '@type': 'Person', name: 'fancy', url: 'https://github.com/fancyboi999' };
const REPO = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh';
const REPO_ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = 'compare';
const MAP_FILE = 'compare-map.json';
const INDEX_DIR = 'hubs/index';
const IMAGE = `${ORIGIN}/og/page/home.png`;
const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 160;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const FAQ_MARK = /^\{\{faq\}\}$/;
const FAQ_SLOT = 'AIEFSFAQSLOT';
const LEARN_HEADING = '边做边学';
// 译者统一把上游的 “Learn it by building” 译为“边做边学”；英文标题仍识别，避免未译文件多出一节自动课程列表。
const LEARN_HEADINGS = [LEARN_HEADING, 'Learn it by building'];
const HIDDEN_KEYS = ['phrase', 'searches', 'difficulty', 'searches_date', 'searches_source'];
const KEYS = ['slug', 'type', 'edition', 'group', 'title', 'description', 'updated', 'lessons', 'sources', 'faq'].concat(HIDDEN_KEYS);
const KINDS = {
  comparison: {
    type: 'comparison',
    source: SOURCE_DIR,
    dir: 'hubs/compare',
    base: '/compare',
    crumb: '对比',
    kicker: '对比',
    search: '对比',
    id: slug => slug,
    indexTitle: 'AI 工程对比：模型、工具与课程怎么选',
    indexHeading: 'AI 工程对比',
    indexLede: '把技术、工具和课程放在一起比较。概念与工具类对比还附有两套可运行的代码，换个输入，看看选择会不会跟着变。',
    indexDescription: count => `${count} 篇 AI 工程对比，涵盖 RAG、微调、agent 和课程。概念与工具类对比还附有双方的示例代码。`,
    picks: [
      ['rag-vs-fine-tuning', 'RAG 与微调', '价格每周都变，就检索最新价目表。模型总把格式写错，先给它几个示例。'],
      ['bm25-vs-vector-search', 'BM25 与向量检索', '先搜错误码，再用自己的话描述同一个错误。哪种方法两次都能找到解决办法？'],
      ['precision-vs-recall', '精确率与召回率', '有八条告警报对了。除以所有告警数是精确率，除以实际事故总数是召回率。'],
    ],
    groups: [{ id: 'concepts', heading: '概念与工具' }, { id: 'courses', heading: '课程与学习路线', jump: '课程' }],
    more: '更多对比',
    all: '全部对比',
  },
  guide: {
    type: 'guide',
    source: `${SOURCE_DIR}/guides`,
    dir: 'hubs/how-to',
    base: '/how-to',
    crumb: '实操指南',
    kicker: '实操指南',
    search: '实操指南',
    id: slug => slug.replace(/^how-to-(?=[a-z0-9])/, ''),
    indexTitle: 'AI 工程实操指南：RAG、agent 与机器学习',
    indexHeading: 'AI 工程实操指南',
    indexLede: '搭建第一个 agent，或排查 RAG 流水线的错误。运行 Python 示例，核对输出，再跟着每一步的免费课程深入学习。',
    indexDescription: count => `${count} 篇免费 AI 工程指南。跟着 Python 示例和运行结果搭建 RAG 流水线、测试 AI agent、选择分类阈值。`,
    picks: [
      ['build-a-rag-pipeline', '根据文档回答问题', '给两种套餐设不同的退款期限。答出正确期限，再给出对应的原文。'],
      ['evaluate-rag', '排查答错的原因', '给答错的问题换上正确段落，再问一次。先改检索还是先改生成？'],
      ['test-an-ai-agent', '找出重复操作', '改一次预约。核对日历，再数数 agent 发出了几封邮件。'],
    ],
    groups: [
      { id: 'start', heading: '入门实践', jump: '入门' },
      { id: 'retrieval', heading: '检索与 RAG', jump: 'RAG' },
      { id: 'evaluation', heading: '测试与评估', jump: '评估' },
    ],
    more: '更多实操指南',
    all: '全部实操指南',
  },
};
const FONT_LINK = '/fonts/fonts.css';
const THEME_SCRIPT = "(function(){var r=document.documentElement,s='';try{s=localStorage.getItem('theme')||'';}catch(_){}r.setAttribute('data-theme',s||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));function i(){var e=document.getElementById('themeIcon');if(e)e.textContent=r.getAttribute('data-theme')==='light'?'N':'D';}document.addEventListener('DOMContentLoaded',function(){i();var b=document.getElementById('themeToggle');if(b)b.addEventListener('click',function(){var n=r.getAttribute('data-theme')==='light'?'dark':'light';r.setAttribute('data-theme',n);try{localStorage.setItem('theme',n);}catch(_){}i();});});})();";
const HEAD_ASSETS = '<link rel="stylesheet" href="/style.css">\n<link rel="stylesheet" href="/hubs.css">\n<link rel="stylesheet" href="/code.css">\n<link rel="stylesheet" href="/compare.css">';
const BODY_ASSETS = '<script src="/header.js" defer></script>\n<script src="/code-copy.js" defer></script>';
const FOOTER_LINKS = [['/compare', '对比'], ['/how-to', '实操指南'], ['/catalog', '课程目录'], ['/roadmap', '路线图'], ['/glossary', '术语表'], ['/about', '关于']];

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function jsonForHtml(value) {
  return JSON.stringify(value).replace(/&/g, '\\u0026').replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function validDate(value) {
  const match = DATE.exec(String(value));
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
}

function scalar(raw, where) {
  const value = raw.trim();
  if (value.startsWith('"')) {
    try {
      return JSON.parse(value);
    } catch (_) {
      throw new Error(`${where}: a double-quoted value must be one valid quoted string`);
    }
  }
  if (value === '[]') return [];
  if (/^-?\d+$/.test(value)) return Number(value);
  return value;
}

function parseSource(text, file) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${file}: the file must start with front matter between --- lines`);
  const data = {};
  let key = null;
  let item = null;
  match[1].split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const where = `${file}:${index + 2}`;
    const list = key && Array.isArray(data[key]) ? data[key] : null;
    let found = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (found) {
      if (Object.prototype.hasOwnProperty.call(data, found[1])) throw new Error(`${where}: "${found[1]}" is set twice`);
      key = found[1];
      item = null;
      data[key] = found[2] === '' ? [] : scalar(found[2], where);
      return;
    }
    found = /^ {2}- ([a-z]+): (.+)$/.exec(line);
    if (found && list) {
      item = { [found[1]]: scalar(found[2], where) };
      list.push(item);
      return;
    }
    found = /^ {4}([a-z]+): (.+)$/.exec(line);
    if (found && item) {
      item[found[1]] = scalar(found[2], where);
      return;
    }
    found = /^ {2}- (.+)$/.exec(line);
    if (found && list) {
      item = null;
      list.push(scalar(found[1], where));
      return;
    }
    throw new Error(`${where}: this front matter line is not "key: value", a "  - item" or a "    key: value" inside an item`);
  });
  return { data, body: match[2].replace(/\r\n/g, '\n') };
}

function outsideFences(md, change) {
  let fence = null;
  return md.split('\n').map(line => {
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length) fence = null;
      return line;
    }
    if (open) {
      fence = open[1];
      return line;
    }
    return change(line);
  }).join('\n');
}

function proseLines(md) {
  const lines = [];
  outsideFences(md, line => {
    lines.push(line);
    return line;
  });
  return lines;
}

function fenceErrors(md) {
  const errors = [];
  let fence = null;
  md.split('\n').forEach((line, index) => {
    const open = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open) return;
    if (fence) {
      if (open[1][0] === fence[0] && open[1].length >= fence.length && !open[2].trim()) fence = null;
      return;
    }
    fence = open[1];
    if (!open[2].trim()) errors.push(`body line ${index + 1}: a fenced code block needs a language tag`);
  });
  if (fence) errors.push('a fenced code block is not closed');
  return errors;
}

// 源文件沿用上游的 /learn/<阶段>/<课程> 链接；中文站课程的规范地址是预渲染的 /lessons/<NN-阶段>/<NN-课程>/。
let LESSON_HREFS = new Map();

function lessonHref(target) {
  const [pathname, rest = ''] = String(target).split(/(?=[?#])/);
  const lesson = LESSON_HREFS.get(pathname.replace(/(.)\/$/, '$1'));
  return lesson ? lesson.href + rest : target;
}

function absoluteLinks(md) {
  return outsideFences(md, line => line.replace(/\]\((\/[^)\s]*)\)/g, (_, target) => `](${ORIGIN}${lessonHref(target)})`));
}

function localLinks(html) {
  return html.replace(/<a href="https:\/\/aieng-zh\.cn(\/[^"]*)" target="_blank" rel="noopener">/g, '<a href="$1">');
}

// md-render 对纯中文标题给出空 id；按顺序补上 section-N，保证页内锚点唯一。
// md-render 给纯中文标题生成空 id；“边做边学”固定用 learn-it-by-building，其余按顺序编号，保证每个标题都能被链接。
function headingIds(html) {
  let n = 0;
  return html.replace(/<(h[2-4]) id=""([^>]*)>([\s\S]*?)<\/\1>/g, (_, tag, attrs, text) => `<${tag} id="${tag === 'h2' && LEARN_HEADINGS.includes(text.trim()) ? 'learn-it-by-building' : `section-${++n}`}"${attrs.replace(/ class=""/, '')}>${text}</${tag}>`);
}

function renderMarkdown(md) {
  return localLinks(markdown.parseMd(absoluteLinks(md), { renderCode: code.render }));
}

function splitLead(body) {
  const lines = body.replace(/^\n+/, '').split('\n');
  const end = lines.findIndex(line => !line.trim());
  const lead = (end < 0 ? lines : lines.slice(0, end)).join(' ').trim();
  return { lead, rest: end < 0 ? '' : lines.slice(end + 1).join('\n') };
}

function lessonIndex(root) {
  const lessons = new Map();
  const phases = path.join(root, 'phases');
  if (!fs.existsSync(phases)) return lessons;
  for (const phase of fs.readdirSync(phases).sort()) {
    const dir = path.join(phases, phase);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const lesson of fs.readdirSync(dir).sort()) {
      const lessonPath = `phases/${phase}/${lesson}`;
      const clean = lessonCleanPath(lessonPath);
      const href = lessonStaticPath(lessonPath);
      const doc = path.join(dir, lesson, 'docs', 'zh.md');
      if (!clean || !href || !fs.existsSync(doc)) continue;
      const heading = /^#\s+(.+?)\s*$/m.exec(fs.readFileSync(doc, 'utf8'));
      if (!heading) continue;
      lessons.set(lessonPath, { path: lessonPath, clean, href, title: heading[1].trim(), phase: Number(phase.slice(0, 2)), number: lesson.slice(0, 2), phaseSlug: phase.replace(/^\d+-/, '') });
    }
  }
  return lessons;
}

function siteRoutes(root) {
  const routes = new Set(['/']);
  const file = path.join(root, 'vercel.json');
  if (!fs.existsSync(file)) return routes;
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const rule of config.rewrites || []) if (/^\/[a-z0-9/-]+$/.test(rule.source)) routes.add(rule.source);
  for (const rule of config.routes || []) if (/^\/[a-z0-9/-]+$/.test(rule.src || '')) routes.add(rule.src);
  return routes;
}

function entryErrors(entry, context) {
  const { data, body, kind, file } = entry;
  const errors = [];
  const text = key => (typeof data[key] === 'string' ? data[key].trim() : '');
  for (const key of Object.keys(data)) if (!KEYS.includes(key)) errors.push(`unknown front matter key "${key}"`);
  if (!SLUG.test(text('slug'))) errors.push('slug must be lowercase words joined by hyphens');
  else if (text('slug') !== path.basename(file, '.md')) errors.push(`slug "${data.slug}" must match the file name`);
  if (data.type !== kind.type) errors.push(`type must be "${kind.type}" for a file in ${kind.source}/`);
  if (data.edition !== undefined && data.edition !== 'zh-original') errors.push('edition must be zh-original for a Chinese supplement; omit it for translations');
  const groups = (kind.groups || []).map(group => group.id);
  if (data.group !== undefined && !groups.includes(data.group)) errors.push(groups.length ? `group must be one of: ${groups.join(', ')}` : `group is not used for a file in ${kind.source}/`);
  if (!text('title')) errors.push('title is missing');
  if (!text('description')) errors.push('description is missing');
  if (!validDate(data.updated)) errors.push('updated must be a real date written as YYYY-MM-DD');
  if (!Array.isArray(data.lessons) || !data.lessons.length) errors.push('lessons must list at least one lesson folder');
  for (const lesson of Array.isArray(data.lessons) ? data.lessons : []) {
    if (!context.lessons.has(lesson)) errors.push(`lesson "${lesson}" is not a lesson folder with docs/zh.md`);
  }
  if (new Set(data.lessons || []).size !== (data.lessons || []).length) errors.push('lessons lists a lesson twice');
  if (!Array.isArray(data.sources)) errors.push('sources must be a list of URLs or []');
  for (const source of Array.isArray(data.sources) ? data.sources : []) {
    let url = null;
    try { url = new URL(source); } catch (_) {}
    if (!url || url.protocol !== 'https:') errors.push(`source "${source}" must be an https URL`);
  }
  if (!Array.isArray(data.faq) || !data.faq.length) errors.push('faq must hold at least one question');
  for (const [index, item] of (Array.isArray(data.faq) ? data.faq : []).entries()) {
    if (!item || typeof item.q !== 'string' || !item.q.trim() || typeof item.a !== 'string' || !item.a.trim()) errors.push(`faq item ${index + 1} needs a "q" and an "a"`);
  }
  errors.push(...fenceErrors(body));
  const prose = proseLines(body);
  if (prose.some(line => /^#\s/.test(line))) errors.push('the body must not hold an H1; the page H1 comes from title');
  const slots = prose.filter(line => FAQ_MARK.test(line.trim())).length;
  if (slots !== 1) errors.push(`the body must hold one {{faq}} line, found ${slots}`);
  const { lead } = splitLead(body);
  if (!lead || /^(?:#|\||```|~~~|[-*+]\s|\d+[.)]\s|>|\{\{)/.test(lead)) errors.push('the body must open with a plain paragraph');
  if (kind.type === 'comparison' && !prose.some(line => /^\s*\|?\s*:?-{3,}:?\s*\|/.test(line))) errors.push('a comparison needs a Markdown table');
  for (const line of prose) {
    for (const match of line.matchAll(/\]\((\/[^)\s]*)\)/g)) {
      const target = match[1].split(/[?#]/)[0].replace(/(.)\/$/, '$1');
      if (target.startsWith('/learn/')) {
        if (!context.cleanLessons.has(target)) errors.push(`link ${match[1]} does not map to a lesson`);
      } else if (target.startsWith('/lessons/')) {
        if (!context.staticLessons.has(`${target.replace(/\/$/, '')}/`)) errors.push(`link ${match[1]} does not map to a lesson`);
      } else if (target.startsWith('/phase/')) {
        if (!context.phaseSlugs.has(target.slice('/phase/'.length))) errors.push(`link ${match[1]} does not map to a phase`);
      } else if (!context.routes.has(target) && !context.hrefs.has(target)) {
        errors.push(`link ${match[1]} does not map to a page of this site`);
      }
    }
  }
  return errors;
}

function loadCompare(root = REPO_ROOT) {
  const lessons = lessonIndex(root);
  const entries = [];
  const errors = [];
  for (const kind of Object.values(KINDS)) {
    const dir = path.join(root, kind.source);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter(file => file.endsWith('.md')).sort()) {
      const file = `${kind.source}/${name}`;
      try {
        const { data, body } = parseSource(fs.readFileSync(path.join(dir, name), 'utf8'), file);
        const id = kind.id(String(data.slug || path.basename(name, '.md')));
        entries.push({ file, kind, data, body, id, href: `${kind.base}/${id}` });
      } catch (error) {
        errors.push(error.message);
      }
    }
  }
  const context = {
    lessons,
    cleanLessons: new Map(Array.from(lessons.values(), lesson => [lesson.clean, lesson])),
    staticLessons: new Map(Array.from(lessons.values(), lesson => [lesson.href, lesson])),
    phaseSlugs: new Set(Array.from(lessons.values(), lesson => lesson.phaseSlug)),
    routes: siteRoutes(root),
    hrefs: new Set(entries.map(entry => entry.href).concat(Object.values(KINDS).map(kind => kind.base))),
  };
  LESSON_HREFS = context.cleanLessons;
  const seen = new Map();
  for (const entry of entries) {
    for (const message of entryErrors(entry, context)) errors.push(`${entry.file}: ${message}`);
    if (seen.has(entry.href)) errors.push(`${entry.file}: ${entry.href} is already used by ${seen.get(entry.href)}`);
    seen.set(entry.href, entry.file);
  }
  return { entries, errors, context };
}

function warnings(entries) {
  const list = [];
  for (const { file, data } of entries) {
    if (String(data.title || '').length > TITLE_LIMIT) list.push(`${file}: title is ${data.title.length} characters, over ${TITLE_LIMIT}`);
    if (String(data.description || '').length > DESCRIPTION_LIMIT) list.push(`${file}: description is ${data.description.length} characters, over ${DESCRIPTION_LIMIT}`);
  }
  return list;
}

function checked(root) {
  const loaded = loadCompare(root);
  if (loaded.errors.length) throw new Error(`Compare sources have errors.\n${loaded.errors.join('\n')}`);
  return loaded;
}

function comparePages({ root = REPO_ROOT } = {}) {
  const { entries } = checked(root);
  const pages = [];
  for (const kind of Object.values(KINDS)) {
    const members = entries.filter(entry => entry.kind === kind);
    if (!members.length) continue;
    pages.push({ href: kind.base, lastmod: members.map(entry => entry.data.updated).sort().pop(), type: `${kind.type}-index` });
    for (const entry of members) pages.push({ href: entry.href, lastmod: entry.data.updated, type: kind.type });
  }
  return pages;
}

function breadcrumbHtml(items) {
  return `<nav class="hub-breadcrumb" aria-label="面包屑导航"><ol>${items.map((item, index) => (index === items.length - 1
    ? `<li><span aria-current="page">${escapeHtml(item.name)}</span></li>`
    : `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a></li>`)).join('')}</ol></nav>`;
}

function footer() {
  const links = FOOTER_LINKS.map(([href, label]) => `<a href="${href}">${escapeHtml(label)}</a>`).join('');
  return `<footer class="site-footer"><div class="container"><div class="footer-inner"><p>${SITE_NAME} · 开源 · 永久免费</p><nav class="footer-links" aria-label="站点导航">${links}<a href="${REPO}" target="_blank" rel="noopener">GitHub</a></nav></div></div></footer>`;
}

function shell({ title, description, href, ogType, modified, jsonLd, main }, assets) {
  const canonical = ORIGIN + href;
  const article = modified ? `\n<meta property="article:modified_time" content="${modified}">` : '';
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<base href="/">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="author" content="${AUTHOR.name}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE_NAME}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${SITE_NAME}">${article}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${IMAGE}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link href="${FONT_LINK}" rel="stylesheet">
${assets.head}
<script>${THEME_SCRIPT}</script>
<script type="application/ld+json">${jsonForHtml({ '@context': 'https://schema.org', '@graph': jsonLd })}</script>
</head>
<body>
<a href="${href}#main" class="skip-link">跳转到正文</a>
${SITE_HEADER}
${main}
${footer()}
${assets.body}
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
`;
}

function faqHtml(faq) {
  return `<section class="hub-section hub-faq" aria-labelledby="faq"><h2 id="faq">常见问题</h2>${faq.map(item => `<h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p>`).join('')}</section>`;
}

function learnHtml(lessons) {
  const items = lessons.map(lesson => `<li><div><a href="${lesson.href}">${escapeHtml(lesson.title)}</a><p class="hub-meta">${lessonMeta(lesson)}</p></div></li>`).join('');
  return `<section class="hub-section" aria-labelledby="learn-it-by-building"><h2 id="learn-it-by-building">${LEARN_HEADING}</h2><p>下面这些免费课程从零讲解每一步：</p><ul class="hub-lessons">${items}</ul></section>`;
}

function lessonMeta(lesson) {
  return `阶段 ${String(lesson.phase).padStart(2, '0')} · 第 ${lesson.number} 课`;
}

function sourceLabel(source) {
  const url = new URL(source);
  return (url.hostname.replace(/^www\./, '') + url.pathname).replace(/\/$/, '');
}

function sourcesHtml(sources) {
  if (!sources.length) return '';
  return `<section class="hub-section" aria-labelledby="sources"><h2 id="sources">来源</h2><ul class="hub-sources">${sources.map(source => `<li><a href="${escapeHtml(source)}" target="_blank" rel="noopener">${escapeHtml(sourceLabel(source))}</a></li>`).join('')}</ul></section>`;
}

// “边做边学”一节的课程链接文字换成中文课程标题，与课程页保持一致。
function realTitles(html, staticLessons) {
  return html.replace(/<a href="(\/lessons\/[a-z0-9-]+\/[a-z0-9-]+\/)">[\s\S]*?<\/a>/g, (whole, href) => {
    const lesson = staticLessons.get(href);
    return lesson ? `<a href="${href}">${escapeHtml(lesson.title)}</a>` : whole;
  });
}

function isLearnHeading(line) {
  return LEARN_HEADINGS.some(heading => line.trim() === `## ${heading}`);
}

function bodyHtml(entry, context) {
  const { rest } = splitLead(entry.body);
  const slotted = outsideFences(rest, line => (FAQ_MARK.test(line.trim()) ? FAQ_SLOT : line));
  const html = renderMarkdown(slotted);
  const slot = `<p>${FAQ_SLOT}</p>`;
  if (html.split(slot).length !== 2) throw new Error(`${entry.file}: the {{faq}} line must stand alone between two blank lines`);
  const learnHeading = new RegExp(`^<h2 [^>]*>(?:${LEARN_HEADINGS.map(heading => heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})</h2>`);
  let hasLearn = false;
  const section = chunk => {
    if (!chunk.trim()) return '';
    if (!learnHeading.test(chunk)) return `<section class="hub-section cmp-prose">${chunk}</section>`;
    hasLearn = true;
    return `<section class="hub-section cmp-prose">${realTitles(chunk, context.staticLessons)}</section>`;
  };
  const parts = html.split(/(?=<h2 )/).map(chunk => {
    if (!chunk.includes(slot)) return section(chunk);
    const [before, after] = chunk.split(slot);
    return section(before) + faqHtml(entry.data.faq) + section(after);
  });
  return { html: headingIds(parts.join('')), hasLearn };
}

function moreHtml(entry, entries) {
  const { kind } = entry;
  const peers = entries.filter(other => other.kind === kind && other !== entry);
  const others = Object.values(KINDS).filter(other => other !== kind && entries.some(item => item.kind === other));
  const list = peers.length ? `<ul class="hub-columns">${peers.map(peer => `<li><a href="${peer.href}">${escapeHtml(peer.data.title)}</a></li>`).join('')}</ul>` : '';
  const links = [`<a href="${kind.base}">${kind.all}</a>`].concat(others.map(other => `<a href="${other.base}">${other.all}</a>`), ['<a href="/catalog">课程目录</a>']);
  return `<nav class="hub-section" aria-labelledby="more"><h2 id="more">${kind.more}</h2>${list}<p>${links.join(' · ')}</p></nav>`;
}

function trail(entry) {
  return [{ name: '首页', href: '/' }, { name: entry.kind.crumb, href: entry.kind.base }, { name: entry.data.title, href: entry.href }];
}

// 同一份署名用于正文、Markdown 与结构化数据。中文版补充材料不冒充上游原文。
function attribution(entry) {
  if (entry.data.edition === 'zh-original') {
    const label = '中文版补充 · AI 辅助编写';
    const source = `${REPO}/blob/main/${entry.file}`;
    return {
      schema: { author: { '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: 'AI 工程从零开始 · 简体中文版', url: `${ORIGIN}/` } },
      html: `${label} · <a href="${escapeHtml(source)}">查看源码</a>`,
      markdown: `${label} · [查看源码](${source})`,
    };
  }
  return {
    schema: { author: AUTHOR, translator: TRANSLATOR },
    html: `原文作者 ${AUTHOR.name} · <a href="/about">中文版由 ${TRANSLATOR.name} 维护</a>`,
    markdown: `原文作者：${AUTHOR.name}；中文版维护：${TRANSLATOR.name}`,
  };
}

function pageJsonLd(entry, lessons) {
  const { data } = entry;
  const url = ORIGIN + entry.href;
  return [
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: data.title,
      description: data.description,
      url,
      mainEntityOfPage: url,
      image: IMAGE,
      inLanguage: 'zh-CN',
      isAccessibleForFree: true,
      dateModified: data.updated,
      ...attribution(entry).schema,
      publisher: { '@type': 'Organization', name: SITE_NAME, url: `${ORIGIN}/` },
      isPartOf: { '@type': 'Course', name: SITE_NAME, url: `${ORIGIN}/` },
      hasPart: lessons.map(lesson => ({ '@type': 'LearningResource', name: lesson.title, url: ORIGIN + lesson.href })),
      ...(data.sources.length ? { citation: data.sources } : {}),
    },
    {
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      inLanguage: 'zh-CN',
      mainEntity: data.faq.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
    },
    { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd(trail(entry)) },
  ];
}

function entryPage(entry, entries, context, assets) {
  const { data, kind } = entry;
  const lessons = data.lessons.map(lesson => context.lessons.get(lesson));
  const { lead } = splitLead(entry.body);
  const body = bodyHtml(entry, context);
  const ledeHtml = renderMarkdown(lead).replace(/^<p>/, '<p class="hub-lede">');
  const main = `<main id="main" class="hub-page cmp-page"><div class="container hub-wrap">${breadcrumbHtml(trail(entry))}`
    + `<article><header class="hub-hero"><p class="hub-kicker">${kind.kicker}</p><h1>${escapeHtml(data.title)}</h1>${ledeHtml}`
    + `<p class="cmp-updated">最后更新：<time datetime="${data.updated}">${longDate(data.updated)}</time> · ${attribution(entry).html}</p></header>`
    + body.html
    + (body.hasLearn ? '' : learnHtml(lessons))
    + sourcesHtml(data.sources)
    + `</article>${moreHtml(entry, entries)}</div></main>`;
  return shell({ title: data.title, description: data.description, href: entry.href, ogType: 'article', modified: data.updated, jsonLd: pageJsonLd(entry, lessons), main }, assets);
}

function indexSections(kind, entries) {
  const members = entries.filter(entry => entry.kind === kind);
  const groups = (kind.groups || [])
    .map(group => ({ ...group, members: members.filter(entry => (entry.data.group || kind.groups[0].id) === group.id) }))
    .filter(group => group.members.length);
  return groups.length > 1 ? groups : [{ id: 'all', heading: kind.all, members }];
}

function indexPicks(kind, entries) {
  const hrefs = new Set(entries.map(entry => entry.href));
  return kind.picks.map(([id, label, example]) => ({ href: `${kind.base}/${id}`, label, example }))
    .filter(pick => hrefs.has(pick.href));
}

function indexPage(kind, entries, assets) {
  const sections = indexSections(kind, entries);
  const members = sections.flatMap(section => section.members);
  const others = Object.values(KINDS).filter(other => other !== kind && entries.some(entry => entry.kind === other));
  const url = ORIGIN + kind.base;
  const crumbs = [{ name: '首页', href: '/' }, { name: kind.crumb, href: kind.base }];
  const description = kind.indexDescription(members.length);
  const picks = indexPicks(kind, members);
  const examples = picks.map(pick => `<li><a href="${pick.href}">${escapeHtml(pick.label)}</a><p>${escapeHtml(pick.example)}</p></li>`).join('');
  const jumps = sections.map(section => `<a href="${kind.base}#${section.id}">${escapeHtml(section.jump || section.heading)} (${section.members.length})</a>`).join('');
  const item = entry => `<li><div><a href="${entry.href}">${escapeHtml(entry.data.title)}</a><p>${escapeHtml(entry.data.description)}</p>`
    + `<p class="hub-meta">更新于 <time datetime="${entry.data.updated}">${longDate(entry.data.updated)}</time></p></div></li>`;
  const lists = sections.map(section => `<section class="hub-section" aria-labelledby="${section.id}"><h2 id="${section.id}">${escapeHtml(section.heading)}</h2><ul class="hub-lessons">${section.members.map(item).join('')}</ul></section>`).join('');
  const links = others.map(other => `<a href="${other.base}">${other.all}</a>`).concat(['<a href="/catalog">课程目录</a>', '<a href="/glossary">术语表</a>']);
  const main = `<main id="main" class="hub-page cmp-page"><div class="container hub-wrap">${breadcrumbHtml(crumbs)}`
    + `<header class="hub-hero"><p class="hub-kicker">共 ${members.length} 篇</p><h1>${escapeHtml(kind.indexHeading)}</h1><p class="hub-lede">${escapeHtml(kind.indexLede)}</p></header>`
    + (sections.length > 1 ? `<nav class="cmp-jumps" aria-label="跳到分组">${jumps}</nav>` : '')
    + (examples ? `<ul class="cmp-picks" aria-label="实操示例">${examples}</ul>` : '')
    + lists
    + `<section class="hub-section" aria-labelledby="more"><h2 id="more">继续阅读</h2><p>${links.join(' · ')}</p></section></div></main>`;
  const jsonLd = [
    {
      '@type': 'CollectionPage',
      '@id': `${url}#page`,
      name: kind.indexTitle,
      description,
      url,
      inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${ORIGIN}/` },
      mainEntity: { '@type': 'ItemList', itemListElement: members.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, url: ORIGIN + entry.href, name: entry.data.title })) },
    },
    { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd(crumbs) },
  ];
  return shell({ title: kind.indexTitle, description, href: kind.base, ogType: 'website', jsonLd, main }, assets);
}

const SIDE_SPLIT = /\s*(?:\svs\.?\s|与|和|对比)\s*/i;

function comparisonSides(title) {
  const head = String(title).split(/[:：]/)[0];
  if (!SIDE_SPLIT.test(head)) return [];
  const sides = head.split(SIDE_SPLIT).map(side => side.trim()).filter(Boolean);
  const last = sides[sides.length - 1].split(/\s+/);
  const names = new Set(sides);
  for (const side of sides.slice(0, -1)) {
    for (let cut = 1; cut < last.length; cut++) names.add(`${side} ${last.slice(cut).join(' ')}`);
  }
  return Array.from(names);
}

function termNames(term) {
  const names = [term.term].concat(term.aliases || []);
  const short = /^(.+?)\s*\(([^)]+)\)\s*$/.exec(term.term);
  if (short) names.push(short[1], short[2]);
  return names;
}

function termKey(name) {
  return glossaryLookupKey(String(name).replace(/[-\u2010-\u2015]/g, ' '));
}

function glossaryTerms(root) {
  const file = path.join(root, 'glossary', 'terms.md');
  if (!fs.existsSync(file)) return [];
  return require('./build.js').parseGlossary(fs.readFileSync(file, 'utf8'));
}

function compareMap(entries, terms = []) {
  const byName = new Map();
  for (const term of terms) for (const name of termNames(term)) if (!byName.has(termKey(name))) byName.set(termKey(name), term);
  const lessons = {};
  const termLinks = {};
  const pages = [];
  const link = entry => ({ href: entry.href, title: entry.data.title, type: entry.kind.type });
  for (const entry of entries) {
    const matched = [];
    for (const side of entry.kind.type === 'comparison' ? comparisonSides(entry.data.title) : []) {
      const term = byName.get(termKey(side));
      if (term && !matched.includes(term.slug)) matched.push(term.slug);
    }
    for (const slug of matched) (termLinks[slug] = termLinks[slug] || []).push(link(entry));
    for (const lesson of entry.data.lessons) (lessons[lesson] = lessons[lesson] || []).push(link(entry));
    pages.push({ ...link(entry), description: entry.data.description, updated: entry.data.updated, lessons: entry.data.lessons, terms: matched.map(slug => ({ slug, href: termPath(slug) })) });
  }
  const sorted = object => Object.fromEntries(Object.keys(object).sort().map(key => [key, object[key]]));
  return { pages, lessons: sorted(lessons), terms: sorted(termLinks) };
}

function entryMarkdown(entry, context) {
  const { data, kind } = entry;
  const faq = ['## 常见问题'].concat(data.faq.flatMap(item => ['', `### ${item.q}`, '', item.a])).join('\n');
  let learning = false;
  const body = absoluteLinks(outsideFences(entry.body.trim(), line => {
    if (FAQ_MARK.test(line.trim())) return faq;
    if (line.startsWith('## ')) learning = isLearnHeading(line);
    if (!learning) return line;
    return line
      .replace(/\[[^\]]*\]\((\/learn\/[a-z0-9-]+\/[a-z0-9-]+)\)/g, (whole, href) => (context.cleanLessons.has(href) ? `[${context.cleanLessons.get(href).title}](${href})` : whole))
      .replace(/\[[^\]]*\]\((\/lessons\/[a-z0-9-]+\/[a-z0-9-]+\/)\)/g, (whole, href) => (context.staticLessons.has(href) ? `[${context.staticLessons.get(href).title}](${href})` : whole));
  }));
  const lines = [`# ${data.title}`, '', `规范页面：${ORIGIN}${entry.href}`, `最后更新：${data.updated}`, attribution(entry).markdown, '', body];
  if (!proseLines(entry.body).some(isLearnHeading)) {
    lines.push('', `## ${LEARN_HEADING}`, '', '下面这些免费课程从零讲解每一步：', '');
    for (const lesson of data.lessons.map(item => context.lessons.get(item))) lines.push(`- [${lesson.title}](${ORIGIN}${lesson.href})\n  ${lessonMeta(lesson)}`);
  }
  if (data.sources.length) {
    lines.push('', '## 来源', '');
    for (const source of data.sources) lines.push(`- [${sourceLabel(source)}](${source})`);
  }
  lines.push('', `[${kind.all}](${ORIGIN}${kind.base}) | [课程目录](${ORIGIN}/catalog) | [课程索引](${ORIGIN}/llms.txt)`, '');
  return lines.join('\n');
}

function indexMarkdown(kind, entries) {
  const sections = indexSections(kind, entries);
  const lines = [`# ${kind.indexHeading}`, '', `规范页面：${ORIGIN}${kind.base}`, '', kind.indexLede, ''];
  const picks = indexPicks(kind, entries);
  if (picks.length) lines.push(...picks.map(pick => `- [${pick.label}](${ORIGIN}${pick.href}) · ${pick.example}`), '');
  sections.forEach((section, index) => {
    if (sections.length > 1) lines.push(...(index ? [''] : []), `## ${section.heading}`, '');
    for (const entry of section.members) lines.push(`- [${entry.data.title}](${ORIGIN}${entry.href})：${entry.data.description} 更新于 ${longDate(entry.data.updated)}。`);
  });
  const others = Object.values(KINDS).filter(other => other !== kind && entries.some(entry => entry.kind === other));
  lines.push('', '## 继续阅读', '', others.map(other => `[${other.all}](${ORIGIN}${other.base})`).concat([`[课程目录](${ORIGIN}/catalog)`, `[术语表](${ORIGIN}/glossary)`]).join(' · '));
  lines.push('', `[课程目录](${ORIGIN}/catalog) | [课程索引](${ORIGIN}/llms.txt)`, '');
  return lines.join('\n');
}

function buildCompare({ root = REPO_ROOT, siteDir = __dirname, version = true, terms } = {}) {
  const { entries, context } = checked(root);
  const assets = version ? { head: versionHtml(HEAD_ASSETS, siteDir), body: versionHtml(BODY_ASSETS, siteDir) } : { head: HEAD_ASSETS, body: BODY_ASSETS };
  const files = new Map();
  const pages = [];
  for (const kind of Object.values(KINDS)) {
    const members = entries.filter(entry => entry.kind === kind);
    if (!members.length) continue;
    const pagesDir = `agent-pages${kind.base}`;
    files.set(`${pagesDir}/index.md`, indexMarkdown(kind, entries));
    for (const entry of members) files.set(`${pagesDir}/${entry.id}.md`, entryMarkdown(entry, context));
    const index = { file: `${INDEX_DIR}/${kind.base.slice(1)}.html`, href: kind.base, type: `${kind.type}-index`, lastmod: members.map(entry => entry.data.updated).sort().pop(), html: indexPage(kind, entries, assets) };
    pages.push(index);
    for (const entry of members) pages.push({ file: `${kind.dir}/${entry.id}.html`, href: entry.href, type: kind.type, lastmod: entry.data.updated, entry, html: entryPage(entry, entries, context, assets) });
  }
  for (const page of pages) files.set(page.file, page.html);
  const map = compareMap(entries, terms || glossaryTerms(root));
  return { entries, pages, files, map, warnings: warnings(entries) };
}

function writeCompare({ root = REPO_ROOT, siteDir = __dirname, version = true, terms } = {}) {
  const built = buildCompare({ root, siteDir, version, terms });
  const owned = Object.values(KINDS).flatMap(kind => [kind.dir, `agent-pages${kind.base}`]);
  const indexes = new Set(Object.values(KINDS).map(kind => `${INDEX_DIR}/${kind.base.slice(1)}.html`));
  for (const dir of owned.concat(INDEX_DIR)) {
    const full = path.join(siteDir, dir);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full).filter(file => /\.(?:html|md)$/.test(file))) {
      const file = `${dir}/${name}`;
      if (built.files.has(file) || (dir === INDEX_DIR && !indexes.has(file))) continue;
      fs.unlinkSync(path.join(full, name));
    }
  }
  for (const [file, body] of built.files) {
    fs.mkdirSync(path.dirname(path.join(siteDir, file)), { recursive: true });
    fs.writeFileSync(path.join(siteDir, file), body, 'utf8');
  }
  fs.writeFileSync(path.join(siteDir, MAP_FILE), `${JSON.stringify(built.map)}\n`, 'utf8');
  return built;
}

function visibleText(html) {
  return html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function checkCompare(built) {
  const problems = built.warnings.slice();
  for (const page of built.pages) {
    const { html, href } = page;
    const count = pattern => (html.match(pattern) || []).length;
    if (count(/<h1[\s>]/g) !== 1) problems.push(`${href}: expected one H1`);
    if (count(/<link rel="canonical"/g) !== 1 || !html.includes(`<link rel="canonical" href="${ORIGIN}${href}">`)) problems.push(`${href}: expected one canonical that points at the page`);
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
    const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (repeated.length) problems.push(`${href}: repeated ids ${Array.from(new Set(repeated)).join(', ')}`);
    if (!page.entry) continue;
    const text = visibleText(/<main[\s\S]*<\/main>/.exec(html)[0]);
    const source = page.entry.data.searches_source;
    if (typeof source === 'string' && source && text.includes(source)) problems.push(`${href}: the page shows searches_source`);
    for (const key of HIDDEN_KEYS) if (new RegExp(`\\b${key}:`).test(text)) problems.push(`${href}: the page shows the front matter key ${key}`);
    for (const item of page.entry.data.faq) if (!text.includes(item.q) || !text.includes(item.a)) problems.push(`${href}: FAQ "${item.q}" is not visible`);
    if (html.includes(FAQ_SLOT)) problems.push(`${href}: the FAQ marker is still in the page`);
    if (page.entry.kind.type === 'comparison' && !/<div class="table-wrap[^"]*"><table>/.test(html)) problems.push(`${href}: the table is not inside a scrolling wrapper`);
  }
  return problems;
}

async function main(argv) {
  await code.init();
  if (argv.includes('--check')) {
    const built = buildCompare({ version: false });
    const second = buildCompare({ version: false });
    const problems = checkCompare(built);
    if (JSON.stringify(Array.from(built.files)) !== JSON.stringify(Array.from(second.files))) problems.push('two builds of the same input gave different bytes');
    console.log(`已检查 ${built.pages.length} 个对比与实操指南页面。`);
    for (const problem of problems) console.error(`  ${problem}`);
    return problems.length ? 1 : 0;
  }
  const built = writeCompare();
  for (const warning of built.warnings) console.warn(`compare: ${warning}`);
  const total = type => built.pages.filter(page => page.type === type).length;
  console.log(`已生成 ${total('comparison')} 篇对比（site/${KINDS.comparison.dir}/）、${total('guide')} 篇实操指南（site/${KINDS.guide.dir}/）、索引页和 site/${MAP_FILE}`);
  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).then(status => { process.exitCode = status; }, error => {
    console.error(`对比页构建失败：${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { parseSource, comparePages, buildCompare, writeCompare, checkCompare, comparisonSides, visibleText, KINDS, MAP_FILE };
