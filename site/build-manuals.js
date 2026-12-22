#!/usr/bin/env node
'use strict';
const { renderHeader, HEADER_ASSET_VERSION } = require('../lib/site-navigation');

const fs = require('fs');
const path = require('path');
const { githubSourceUrl } = require('./build.js');
const { localPath, within } = require('./build-projects.js');
const figkit = require('../manuals/_shared/figkit.js');
const { validateSvg } = require('../manuals/_shared/svg.js');
const code = require('./lib/code.js');
const { documentMarkdown } = require('../lib/html-markdown');

const ROOT = path.resolve(__dirname, '..');
const MANUALS = path.join(ROOT, 'manuals');
const SITE = __dirname;
const CODE_COPY_VERSION = require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(SITE, 'code-copy.js'))).digest('hex').slice(0, 16);
const SITE_ORIGIN = 'https://aieng-zh.cn';
const ISSUES_URL = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/issues';
const AUTHOR = 'Rohit Ghumare';
const LICENSE = 'MIT 许可';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KINDS = ['sequence', 'structure', 'flow', 'comparison', 'timeline', 'tree', 'state', 'decision', 'layers', 'chart'];
const CONTINUATION = /^\s{2,}\S/;
const NESTED_ITEM = /^\s+([-*]|\d+\.)\s+/;
const LISTING_LANGS = new Set(['json', 'jsonl', 'http', 'sse']);
const SCHEMA = JSON.parse(fs.readFileSync(path.join(MANUALS, 'manual.schema.json'), 'utf8'));
const FONT_LINK = '/fonts/fonts.css';
const TAKEAWAYS_LABEL = '实践要点';
const OUTCOME_PHRASE = '读完本节';
const SOURCE_LINE = /^(?:Sources:|来源[：:])\s*/;
const KIND_LABELS = { sequence: '时序', structure: '结构', flow: '流程', comparison: '对比', timeline: '时间线', tree: '树', state: '状态', decision: '决策', layers: '分层' };
const HUE_LABELS = { grey: '灰', blue: '蓝', teal: '青', violet: '紫', green: '绿', amber: '琥珀', plum: '梅紫', olive: '橄榄', indigo: '靛蓝', rose: '玫红' };
const escapeHtml = figkit.escapeHtml;

function ensure(condition, message) { if (!condition) throw new Error(message); }
function scope(label) { return (condition, message) => ensure(condition, `${label}: ${message}`); }
function docLine(doc, line) { return `${doc.label}:${line}`; }
function rel(file) { return path.relative(ROOT, file).split(path.sep).join('/'); }
function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (error) { throw new Error(`${rel(file)}: ${error.message}`); }
}
function shared(name) { return fs.readFileSync(path.join(MANUALS, '_shared', name), 'utf8'); }
function slugify(text) {
  return String(text).toLowerCase().replace(/`/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}
function sectionAnchor(file) { return `s-${path.basename(file, '.md').replace(/^\d+-\d+-/, '').replace(/^r-\d+-/, 'ref-')}`; }
function pageName(id) { return `manual-${id}.html`; }

function manualDocuments(manual) {
  return [
    ...(manual.front ? [manual.front] : []),
    ...manual.parts.flatMap(part => part.sections),
    ...(manual.reference ? manual.reference.sections : []),
  ];
}

function sectionHref(manual, anchorOrDoc) {
  const anchor = typeof anchorOrDoc === 'string'
    ? anchorOrDoc.replace(/^#/, '')
    : anchorOrDoc && anchorOrDoc.anchor;
  const doc = typeof anchorOrDoc === 'object' && anchorOrDoc
    ? anchorOrDoc
    : manualDocuments(manual).find(item => item.anchor === anchor);
  if (!doc || !doc.anchor) return null;
  return `/manual-${manual.id}/${doc.anchor.replace(/^s-/, '')}`;
}

// 一次 git log 建出「文件 → 最近一次改动它的提交」索引，替代每个章节各起一个 git 进程（数百次）。
// 多个文件取 log 中最靠前的提交，与 `git log -1 -- <files>` 的结果一致。
let lastCommitIndex = null;
function lastCommitByFile() {
  if (lastCommitIndex) return lastCommitIndex;
  lastCommitIndex = new Map();
  try {
    const log = require('child_process').execFileSync('git', ['log', '--no-renames', '--format=%x00%H %cs', '--name-only', '--', 'manuals'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 256 * 1024 * 1024,
    });
    log.split('\0').slice(1).forEach((block, order) => {
      const [head, ...files] = block.split('\n');
      const [hash, date] = head.split(' ');
      for (const file of files) if (file && !lastCommitIndex.has(file)) lastCommitIndex.set(file, { order, hash, date });
    });
  } catch (error) {
    // 没有 git 时索引为空，章节日期回退到手册核验日期。
  }
  return lastCommitIndex;
}

function fileLastModified(files, fallback, shallow) {
  const index = lastCommitByFile();
  let newest = null;
  for (const file of files) {
    const commit = index.get(file);
    if (commit && (!newest || commit.order < newest.order)) newest = commit;
  }
  if (newest && /^\d{4}-\d{2}-\d{2}$/.test(newest.date || '') && !shallow.has(newest.hash)) return newest.date;
  return fallback;
}

function manualSectionPages(manual) {
  const shallow = new Set();
  try {
    const file = require('child_process').execFileSync('git', ['rev-parse', '--git-path', 'shallow'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const full = path.resolve(ROOT, file);
    if (fs.existsSync(full)) {
      for (const hash of fs.readFileSync(full, 'utf8').split(/\s+/).filter(Boolean)) shallow.add(hash);
    }
  } catch (error) {
    // A missing git checkout uses the pinned verification date below.
  }
  return manualDocuments(manual).map(doc => {
    const figures = doc.blocks.filter(block => block.type === 'figure')
      .map(block => rel(path.join(manual.dir, 'figures', `${block.id}.svg`)));
    return {
      href: sectionHref(manual, doc),
      lastmod: fileLastModified([doc.label, manual.label, ...figures], manual.pin.verified, shallow),
    };
  });
}

function evidenceUrl(file, where) {
  const full = path.resolve(file);
  // Isolated unit fixtures live outside the checkout. They still exercise the
  // renderer, but must not be turned into public repository URLs.
  const fromRoot = path.relative(ROOT, full);
  if (fromRoot.startsWith('..') || path.isAbsolute(fromRoot)) return '#fixture-evidence';
  ensure(fs.existsSync(full), `${where}: evidence path ${rel(full)} does not exist`);
  return githubSourceUrl(rel(full), fs.statSync(full).isDirectory() ? 'tree' : 'blob');
}

function evidenceLink(url, label = '完整记录') {
  return `<a class="m-evidence" href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`;
}

function readerCaption(caption) {
  const text = String(caption || '').trim();
  const matches = [...text.matchAll(/(?:(?<=。)\s*|\s+)(?:From (?!step\b)|来源[：:])[^。]*[。.]?$/g)];
  if (!matches.length) return text;
  const match = matches[matches.length - 1];
  const tail = text.slice(match.index).trim();
  if (!/(?:\/|\.(?:txt|tsv|csv|json|jsonl|log|md|py|ts|js|go|rs|proto|http|yaml|yml|toml|sh)\b|\bcapture\b|\bsource\b|来源[：:]|代码|文档|报告|\bv\d)/i.test(tail)) return text;
  return text.slice(0, match.index).trim();
}

const MEASURED = /^\*\*(?:我们测得|我们实测|实测|We measured)\*\*/i;

// capture/lab 手册的每个实测段落各自指向最相关的录制汇总：段内引用的图、同一小节图注里
// 唯一的汇总、Apple 芯片的录制，最后退回到来源行里的汇总目录。
function labMeasuredEvidence(doc, manual, sourcesText) {
  const paths = new Set(sourcesText.match(/capture\/[A-Za-z0-9_./-]*[A-Za-z0-9_-]/g) || []);
  if (![...paths].some(rel => rel.startsWith('capture/lab/'))) return false;
  const has = rel => paths.has(rel);
  const labSummaries = text => String(text || '').match(/capture\/lab\/summary\/[A-Za-z0-9_.-]*[A-Za-z0-9_-]/g) || [];
  const figureCaptions = new Map(doc.blocks.filter(block => block.type === 'figure').map(block => [block.id, block.caption]));
  const underHeading = new Map();
  let section = '';
  for (const block of doc.blocks) {
    if (block.type === 'heading') section = block.text;
    if (block.type !== 'figure') continue;
    if (!underHeading.has(section)) underHeading.set(section, new Set());
    for (const rel of labSummaries(block.caption).filter(has)) underHeading.get(section).add(rel);
  }
  const summaries = [...paths].filter(rel => rel.startsWith('capture/lab/summary/'));
  let heading = '';
  for (const block of doc.blocks) {
    if (block.type === 'heading') heading = block.text;
    if (block.type !== 'paragraph' || !MEASURED.test(block.text)) continue;
    const mac = /\bMac\b|Apple silicon|Apple 芯片|苹果芯片/.test(`${heading} ${block.text}`);
    const cited = new Set((block.text.match(/\(#fig-[a-z0-9-]+\)/g) || []).flatMap(link => labSummaries(figureCaptions.get(link.slice(2, -1)))).filter(has));
    const nearby = underHeading.get(heading) || new Set();
    let rel = null;
    if (cited.size === 1) rel = [...cited][0];
    else if (!cited.size && !mac && nearby.size === 1) rel = [...nearby][0];
    else if (mac) rel = [...paths].find(item => item.startsWith('capture/lab/') && /mac/i.test(item)) || null;
    else if (summaries.length === 1) rel = summaries[0];
    if (!rel) rel = summaries.length ? 'capture/lab/summary' : 'capture/lab';
    block.evidence = evidenceLink(evidenceUrl(path.join(manual.dir, rel), docLine(doc, block.line)), '原始运行');
  }
  return true;
}

function measuredEvidence(doc, manual) {
  const has = rel => fs.existsSync(path.join(manual.dir, rel));
  const sources = doc.blocks.find(block => block.type === 'paragraph' && SOURCE_LINE.test(block.text));
  if (!sources) return;
  if (labMeasuredEvidence(doc, manual, sources.text)) return;
  const context = `${doc.title} ${doc.thesis} ${sources.text}`;
  const picked = [];
  const add = rel => { if (has(rel) && !picked.includes(rel)) picked.push(rel); };
  const isL4 = /L4/i.test(context);
  const isGb10 = /GB10/i.test(context);
  const isMac = /Mac|Apple silicon/i.test(context);
  if (/Miles|reward/i.test(context)) add('capture/gpu/summary/miles-gb10.json');
  else if (isL4 && !isGb10 && !isMac) {
    add(/hot|throttl/i.test(context) ? 'capture/gpu/summary/l4-throttled.json' : 'capture/gpu/summary/l4.json');
  } else if (isGb10 && !isL4 && !isMac) add('capture/gpu/summary/gb10.json');
  else if (isMac && !isL4 && !isGb10 && has('capture/out/')) add('capture/out');
  else {
    for (const match of sources.text.matchAll(/capture\/gpu\/summary\/[\w.-]+\.json/g)) add(match[0]);
    if (!picked.length && (has('capture/gpu/') || has('capture/out/'))) add(has('capture/gpu/') ? 'capture/gpu' : 'capture/out');
  }
  if (picked.length) doc.evidence = evidenceLink(evidenceUrl(path.join(manual.dir, picked[0]), doc.label), '原始运行');
}

function labRunsHtml(manual, where) {
  const dir = path.join(manual.dir, 'capture', 'gpu', 'summary');
  if (!fs.existsSync(dir)) return '';
  const rows = [];
  for (const name of fs.readdirSync(dir).filter(file => file.endsWith('.json')).sort()) {
    const file = path.join(dir, name);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const link = evidenceLink(evidenceUrl(file, where), '运行汇总');
    if (data.profile && data.environment) {
      for (const [sweep, configs] of Object.entries(data)) {
        if (['profile', 'slo', 'environment', 'quantiles'].includes(sweep) || !configs || typeof configs !== 'object') continue;
        const counts = Object.values(configs).flatMap(config => (config.points || []).map(point => point.output_throughput && point.output_throughput.n || 0)).filter(Boolean);
        const low = counts.length ? Math.min(...counts) : 0;
        const high = counts.length ? Math.max(...counts) : 0;
        const seeds = !high ? '见对应章节' : low === high ? String(high) : `${low}–${high}`;
        rows.push({ cells: [escapeHtml(sweep), escapeHtml(`${data.environment.gpu}${name.includes('throttled') ? '（降频）' : ''}`), String(Object.keys(configs).length), seeds, link] });
      }
    } else {
      for (const [run, result] of Object.entries(data)) {
        const started = result && Array.isArray(result.rollouts) && result.rollouts.length > 0;
        rows.push({ cells: [escapeHtml(run), '见对应章节', '1', started ? '1' : '未进入首次 rollout', link] });
      }
    }
  }
  return tableHtml(['实验', '硬件', '配置数', '每点种子数', '数据'], rows);
}

function keyValues(lines, label, kind, required, optional = []) {
  const allowed = [...required, ...optional];
  const values = {};
  let last = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const match = /^([a-z][a-z-]*):\s*(.*)$/.exec(line);
    if (match) {
      ensure(allowed.includes(match[1]), `${label}: unknown key "${match[1]}"`);
      ensure(!(match[1] in values), `${label}: duplicate key "${match[1]}"`);
      values[match[1]] = match[2].trim();
      last = match[1];
    } else {
      ensure(last && CONTINUATION.test(line), `${label}: expected "key: value", got "${line.trim()}"`);
      values[last] = `${values[last]} ${line.trim()}`;
    }
  }
  for (const key of required) ensure(values[key], `${label}: ${kind} "${key}" required`);
  return values;
}

function splitHeader(body, label) {
  const index = body.findIndex(line => /^---\s*$/.test(line));
  ensure(index >= 0, `${label}: header and body must be separated by a "---" line`);
  return { head: body.slice(0, index), rest: body.slice(index + 1) };
}

function fenceBlock(info, body, label) {
  if (info === 'figure') {
    const values = keyValues(body, label, 'figure', ['id', 'kind', 'title', 'claim', 'caption']);
    ensure(SLUG.test(values.id), `${label}: figure id "${values.id}" must be lowercase and hyphenated`);
    ensure(KINDS.includes(values.kind), `${label}: figure ${values.id} kind must be one of ${KINDS.join(', ')}`);
    return { type: 'figure', ...values };
  }
  if (info === 'listing') {
    const { head, rest } = splitHeader(body, label);
    const values = keyValues(head, label, 'listing', ['title', 'source', 'lang'], ['note']);
    while (rest.length && !rest[rest.length - 1].trim()) rest.pop();
    ensure(rest.length, `${label}: listing ${values.source} needs a body`);
    return { type: 'listing', ...values, code: rest.join('\n') };
  }
  if (info === 'rule') {
    const { head, rest } = splitHeader(body, label);
    const values = keyValues(head, label, 'rule', ['label', 'source']);
    const quote = rest.map(line => line.trim()).filter(Boolean).join(' ');
    ensure(quote, `${label}: rule needs a quote`);
    return { type: 'rule', ...values, quote };
  }
  if (info === 'takeaways') {
    const items = [];
    for (const line of body) {
      if (!line.trim()) continue;
      const match = /^[-*]\s+(.*)$/.exec(line);
      if (match) items.push(match[1].trim());
      else {
        ensure(items.length && CONTINUATION.test(line), `${label}: takeaways use "- item" lines`);
        items[items.length - 1] += ` ${line.trim()}`;
      }
    }
    ensure(items.length >= 2, `${label}: takeaways need at least two items`);
    return { type: 'takeaways', items };
  }
  if (['palette', 'parts', 'figure-index', 'contents', 'lab-runs'].includes(info)) {
    ensure(!body.some(line => line.trim()), `${label}: a ${info} block must be empty`);
    return { type: info };
  }
  ensure(/^[a-z0-9-]+$/.test(info), `${label}: every code fence needs a language tag`);
  return { type: 'code', lang: info, code: body.join('\n') };
}

function splitRow(line) {
  const cells = [];
  let current = '';
  let inCode = false;
  const row = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < row.length; i += 1) {
    const char = row[i];
    if (char === '\\' && row[i + 1] === '|') { current += '|'; i += 1; continue; }
    if (char === '`') inCode = !inCode;
    if (char === '|' && !inCode) { cells.push(current.trim()); current = ''; continue; }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

const BLOCK_START = [/^```/, /^#{1,6}\s/, /^([-*]|\d+\.)\s+/, /^\|/, /^>/];
const TABLE_RULE = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const FORBIDDEN = [
  [/^#\s/, 'only one "# " title per file'],
  [/^#{4,}\s/, 'headings deeper than ### are not allowed'],
  [/^\s*(-{3,}|\*{3,}|_{3,})\s*$/, 'horizontal rules are not allowed'],
  [/^>/, 'a quote block is only allowed as the thesis; use a rule block'],
  [/^\s*<[a-zA-Z!/]/, 'raw HTML is not allowed'],
];

function parseDocument(source, label) {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  const at = line => `${label}:${line}`;
  const skipBlank = () => { while (i < lines.length && !lines[i].trim()) i += 1; };
  skipBlank();
  const heading = /^#\s+(.+?)\s*$/.exec(lines[i] || '');
  ensure(heading, `${label}: the first line must be "# Title"`);
  const title = heading[1];
  const titleLine = i + 1;
  i += 1;
  skipBlank();
  let thesis = '';
  const thesisLine = i + 1;
  if (/^>\s?/.test(lines[i] || '')) {
    const parts = [];
    while (i < lines.length && /^>\s?/.test(lines[i])) { parts.push(lines[i].replace(/^>\s?/, '').trim()); i += 1; }
    thesis = parts.join(' ').trim();
  }
  const blocks = [];
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    const fence = /^```\s*([A-Za-z0-9_-]*)\s*$/.exec(line);
    if (fence) {
      const body = [];
      const start = i + 1;
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { body.push(lines[i]); i += 1; }
      ensure(i < lines.length, `${at(start)}: this fence is never closed`);
      i += 1;
      blocks.push({ ...fenceBlock(fence[1], body, at(start)), line: start });
      continue;
    }
    const sub = /^(#{2,3})\s+(.+?)(?:\s+\{#([a-z0-9-]+)\})?\s*$/.exec(line);
    if (sub) {
      blocks.push({ type: 'heading', level: sub[1].length, text: sub[2], id: sub[3] || '', line: i + 1 });
      i += 1;
      continue;
    }
    for (const [pattern, message] of FORBIDDEN) ensure(!pattern.test(line), `${at(i + 1)}: ${message}`);
    if (/^\|/.test(line) && TABLE_RULE.test(lines[i + 1] || '')) {
      const head = splitRow(line);
      const start = i + 1;
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        const row = splitRow(lines[i]);
        ensure(row.length === head.length, `${at(i + 1)}: the row has ${row.length} cells and the header has ${head.length}`);
        rows.push(row);
        i += 1;
      }
      blocks.push({ type: 'table', head, rows, line: start });
      continue;
    }
    ensure(!NESTED_ITEM.test(line), `${at(i + 1)}: nested lists are not allowed`);
    if (/^([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\d+\./.test(line);
      const items = [];
      const start = i + 1;
      while (i < lines.length) {
        const item = /^([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (item) {
          ensure(/^\d+\./.test(item[1]) === ordered, `${at(i + 1)}: do not mix list markers`);
          items.push(item[2].trim());
          i += 1;
          continue;
        }
        if (items.length && CONTINUATION.test(lines[i])) {
          ensure(!NESTED_ITEM.test(lines[i]), `${at(i + 1)}: nested lists are not allowed`);
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({ type: 'list', ordered, items, line: start });
      continue;
    }
    const start = i + 1;
    const parts = [];
    while (i < lines.length && lines[i].trim() && !BLOCK_START.some(pattern => pattern.test(lines[i]))) {
      parts.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: parts.join(' '), line: start });
  }
  return { title, titleLine, thesis, thesisLine, blocks };
}

function newInline() {
  return { refs: [], repoLinks: [] };
}

// 章节标题里的行内代码（`sbx kit pack`）：HTML 中渲染为 <code>，纯文本场景（<title>、结构化数据）去掉反引号。
function titleHtml(title) {
  // 代码在 / = : 之后可换行，长命令在手机上按分隔符断开，而不是从单词中间断开。
  return escapeHtml(title).replace(/`([^`]+)`/g, (_, code) => `<code>${code.replace(/([/=:])/g, '$1<wbr>')}</code>`);
}
function titleText(title) {
  return String(title).replace(/`([^`]+)`/g, '$1');
}

function inlineHtml(source, where, acc) {
  const codes = [];
  let html = String(source).replace(/`([^`]+)`/g, (match, code) => { codes.push(code); return `\u0000${codes.length - 1}\u0000`; });
  html = escapeHtml(html);
  html = html.replace(/\s*\{\{(.+?)\}\}/g, '');
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, href) => linkHtml(label, href.replace(/&amp;/g, '&').replace(/&#39;/g, "'"), where, acc));
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<em>$2</em>');
  return html.replace(/\u0000(\d+)\u0000/g, (match, index) => `<code>${escapeHtml(codes[Number(index)])}</code>`);
}

function linkHtml(label, href, where, acc) {
  if (href.startsWith('#')) {
    acc.refs.push({ id: href.slice(1), where });
    return `<a class="m-xref" href="${escapeHtml(href)}">${label}</a>`;
  }
  if (/^https?:\/\//.test(href)) return `<a href="${escapeHtml(href)}" rel="noopener">${label}</a>`;
  ensure(!/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('/'), `${where}: unsupported link target "${href}"`);
  const [target, fragment] = href.split('#');
  acc.repoLinks.push({ path: target, where });
  if (/^manuals\/[^/]+\/capture(?:\/|$)/.test(target)) {
    const full = within(ROOT, path.join(ROOT, target));
    return `<a class="m-evidence" href="${escapeHtml(evidenceUrl(full, where) + (fragment ? `#${fragment}` : ''))}" target="_blank" rel="noopener">${label}</a>`;
  }
  return `<a href="${escapeHtml(githubSourceUrl(target) + (fragment ? `#${fragment}` : ''))}" rel="noopener">${label}</a>`;
}

function loadSvg(file, id, where) {
  const raw = fs.readFileSync(file, 'utf8').replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const result = validateSvg(raw, id, figkit.WIDTH);
  ensure(!result.issues.length, `${where}: ${rel(file)}: ${result.issues[0]}`);
  return { svg: raw };
}

function schemaErrors(value, rule, where = '', errors = []) {
  const schema = rule.$ref ? SCHEMA.$defs[rule.$ref.replace('#/$defs/', '')] : rule;
  const kind = value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  const fail = message => errors.push(`${where || 'manifest'} ${message}`);
  const types = [].concat(schema.type || []);
  if (types.length && !types.includes(kind) && !(kind === 'integer' && types.includes('number'))) {
    fail(`must be ${types.join(' or ')}`);
    return errors;
  }
  if (schema.enum && !schema.enum.includes(value)) fail(`must be one of ${schema.enum.join(', ')}`);
  if (kind === 'string' && schema.minLength && value.length < schema.minLength) fail(`needs at least ${schema.minLength} character(s)`);
  if (kind === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) fail(`"${value}" must match ${schema.pattern}`);
  if (kind === 'integer' && schema.minimum !== undefined && value < schema.minimum) fail(`must be at least ${schema.minimum}`);
  if (kind === 'array') {
    if (schema.minItems && value.length < schema.minItems) fail(`needs at least ${schema.minItems} item(s)`);
    if (schema.items) value.forEach((item, index) => schemaErrors(item, schema.items, `${where}[${index}]`, errors));
  }
  if (kind === 'object') {
    for (const key of schema.required || []) if (!(key in value)) fail(`needs "${key}"`);
    for (const [key, item] of Object.entries(value)) {
      const path = where ? `${where}.${key}` : key;
      if (schema.propertyNames && !new RegExp(schema.propertyNames.pattern).test(key)) fail(`key "${key}" must match ${schema.propertyNames.pattern}`);
      if (schema.properties && schema.properties[key]) schemaErrors(item, schema.properties[key], path, errors);
      else if (schema.additionalProperties === false) fail(`has unknown key "${key}"`);
      else if (schema.additionalProperties) schemaErrors(item, schema.additionalProperties, path, errors);
    }
  }
  return errors;
}

function validateManifest(manual, label, dir) {
  const need = scope(label);
  const errors = schemaErrors(manual, SCHEMA);
  need(!errors.length, errors[0]);
  const hues = manual.palette.map(entry => entry.hue);
  need(new Set(hues).size === hues.length, 'palette hues must not repeat');
  const quoteSources = {};
  for (const [key, file] of Object.entries(manual.quoteSources || {})) quoteSources[key] = file === null ? null : localPath(dir, file, `${label}.quoteSources.${key}`);
  return quoteSources;
}

function loadManual(dir) {
  const manifestFile = path.join(dir, 'manual.json');
  if (!fs.existsSync(manifestFile)) return null;
  const label = rel(manifestFile);
  const need = scope(label);
  const manual = readJson(manifestFile);
  const id = path.basename(dir);
  need(manual.id === id && SLUG.test(id), `id must match the lowercase hyphenated directory name`);
  const quoteSources = validateManifest(manual, label, dir);
  const documents = [];
  const readDoc = (file, meta) => {
    const full = localPath(dir, file, `${label}: document`);
    const docLabel = rel(full);
    const doc = { ...meta, file, label: docLabel, ...parseDocument(fs.readFileSync(full, 'utf8'), docLabel) };
    documents.push(doc);
    return doc;
  };
  const front = manual.front ? readDoc(manual.front, { kind: 'front', id: 'front', anchor: 's-front', prefix: '0', accent: 'grey' }) : null;
  const parts = manual.parts.map((part, index) => {
    const number = index + 1;
    need(part.number === number, `parts must be numbered 1..N in order`);
    const sections = part.sections.map((entry, position) => {
      need(entry.id === `${number}.${position + 1}`, `part ${number} section ${position + 1} must have id "${number}.${position + 1}"`);
      return readDoc(entry.file, { kind: 'section', id: entry.id, anchor: sectionAnchor(entry.file), prefix: String(number), accent: part.accent });
    });
    return { ...part, anchor: `p-${number}`, sections };
  });
  let reference = null;
  if (manual.reference) {
    const accent = manual.reference.accent || 'grey';
    const sections = manual.reference.sections.map((entry, position) => {
      need(entry.id === `R.${position + 1}`, `reference section ${position + 1} must have id "R.${position + 1}"`);
      return readDoc(entry.file, { kind: 'reference', id: entry.id, anchor: sectionAnchor(entry.file), prefix: 'R', accent });
    });
    reference = { title: manual.reference.title || '参考', thesis: manual.reference.thesis || '', summary: manual.reference.summary || '', accent, anchor: 'p-r', sections };
  }
  const anchors = new Set([...parts.map(part => part.anchor), ...(reference ? ['p-r'] : [])]);
  const figures = new Map();
  const counters = new Map();
  for (const doc of documents) {
    need(!anchors.has(doc.anchor), `duplicate anchor ${doc.anchor}`);
    anchors.add(doc.anchor);
    for (const block of doc.blocks) {
      const where = docLine(doc, block.line);
      if (block.type === 'heading') {
        block.id = block.id || `${doc.anchor}-${slugify(block.text)}`;
        ensure(!anchors.has(block.id), `${where}: duplicate heading anchor ${block.id}`);
        anchors.add(block.id);
      }
      if (block.type === 'figure') {
        ensure(!anchors.has(block.id), `${where}: duplicate figure id ${block.id}`);
        const count = (counters.get(doc.prefix) || 0) + 1;
        counters.set(doc.prefix, count);
        const art = loadSvg(localPath(dir, `figures/${block.id}.svg`, `${where}: figure`), block.id, where);
        Object.assign(block, { number: `${doc.prefix}.${count}`, art, accent: doc.accent });
        figures.set(block.id, block);
        anchors.add(block.id);
      }
      if (block.type === 'listing') block.sourceFile = localPath(dir, block.source, `${where}: listing source`);
      if (block.type === 'rule') {
        const key = block.source.trim().split(/\s+/)[0];
        ensure(key in quoteSources, `${where}: rule source key "${key}" is not declared in manual.json quoteSources`);
      }
    }
  }
  let plate = null;
  if (manual.plate) {
    plate = { ...manual.plate, art: loadSvg(localPath(dir, `figures/${manual.plate.figure}.svg`, `${label}: plate`), manual.plate.figure, label) };
  }
  const built = { ...manual, label, dir, front, parts, reference, figures, plate, documents, quoteSources };
  const acc = newInline();
  renderAll(built, acc);
  for (const ref of acc.refs) ensure(anchors.has(ref.id), `${ref.where}: link to unknown anchor #${ref.id}`);
  for (const link of acc.repoLinks) {
    const target = within(ROOT, path.join(ROOT, link.path));
    ensure(fs.existsSync(target), `${link.where}: repository link target missing ${link.path}`);
  }
  need(manual.status === 'draft' || fs.existsSync(path.join(dir, 'README.md')), 'ready manuals need README.md');
  return built;
}

function* proseSpans(manual) {
  const label = manual.label;
  yield { text: manual.subtitle, kind: 'label', where: `${label} subtitle` };
  yield { text: manual.summary, kind: 'sentence', where: `${label} summary` };
  yield { text: manual.audience, kind: 'sentence', where: `${label} audience` };
  for (const outcome of manual.outcomes) yield { text: outcome, kind: 'sentence', where: `${label} outcomes` };
  for (const entry of manual.palette) yield { text: entry.meaning, kind: 'label', where: `${label} palette ${entry.hue}` };
  for (const part of manual.parts) {
    yield { text: part.title, kind: 'label', where: `${label} part ${part.number}` };
    yield { text: part.thesis, kind: 'thesis', where: `${label} part ${part.number} thesis` };
    if (part.summary) yield { text: part.summary, kind: 'sentence', where: `${label} part ${part.number} summary` };
  }
  if (manual.reference) {
    if (manual.reference.thesis) yield { text: manual.reference.thesis, kind: 'thesis', where: `${label} reference thesis` };
    if (manual.reference.summary) yield { text: manual.reference.summary, kind: 'sentence', where: `${label} reference summary` };
  }
  if (manual.plate) {
    yield { text: manual.plate.title, kind: 'label', where: `${label} plate title` };
    yield { text: manual.plate.caption, kind: 'sentence', where: `${label} plate caption` };
  }
  for (const doc of manual.documents) {
    yield { text: doc.title, kind: 'label', where: docLine(doc, doc.titleLine) };
    if (doc.thesis) yield { text: doc.thesis, kind: 'thesis', where: docLine(doc, doc.thesisLine) };
    for (const block of doc.blocks) {
      const where = docLine(doc, block.line);
      if (block.type === 'paragraph' && !SOURCE_LINE.test(block.text)) yield { text: block.text, kind: 'sentence', where };
      if (block.type === 'heading') yield { text: block.text, kind: 'label', where };
      if (block.type === 'list' || block.type === 'takeaways') for (const item of block.items) yield { text: item, kind: block.type === 'takeaways' ? 'step' : 'sentence', where };
      if (block.type === 'table') for (const row of [block.head, ...block.rows]) for (const cell of row) yield { text: cell, kind: 'label', where };
      if (block.type === 'figure') {
        yield { text: block.title, kind: 'label', where };
        yield { text: block.claim, kind: 'claim', where };
        yield { text: block.caption, kind: 'sentence', where };
      }
      if (block.type === 'listing') {
        yield { text: block.title, kind: 'label', where };
        if (block.note) yield { text: block.note, kind: 'sentence', where };
      }
      if (block.type === 'rule') yield { text: block.label, kind: 'label', where };
    }
  }
}

function frameHtml({ attrs, num, title, kind, svg, caption }) {
  return `<figure ${attrs}><div class="m-fig-box"><div class="m-fig-head"><span class="m-fig-num">${num}</span><span class="m-fig-title">${escapeHtml(title)}</span>${kind ? `<span class="m-fig-kind">${kind}</span>` : ''}</div><div class="m-fig-art">${svg}</div></div><figcaption class="m-fig-cap">${caption}</figcaption></figure>`;
}

function figureHtml(block) {
  return frameHtml({ attrs: `class="m-fig" id="${block.id}" data-accent="${block.accent}"`, num: `图 ${block.number}`, title: block.title, kind: KIND_LABELS[block.kind], svg: block.art.svg, caption: `<strong>${block.claimHtml}</strong> ${block.captionHtml}` });
}

function tableHtml(head, rows) {
  const keep = head.map((cell, index) => ({ cell, index })).filter(({ cell, index }) => cell.trim() && rows.some(row => String(row.cells[index] || '').trim()));
  return `<div class="m-table-wrap"><table class="m-table"><thead><tr>${keep.map(({ cell }) => `<th>${cell}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr${row.accent ? ` data-accent="${row.accent}"` : ''}>${keep.map(({ index }) => `<td>${row.cells[index] || ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function blockHtml(block, doc, manual, acc) {
  const where = docLine(doc, block.line);
  const inline = value => inlineHtml(value, where, acc);
  switch (block.type) {
    case 'heading': return `<h${block.level} id="${block.id}">${inline(block.text)}</h${block.level}>`;
    case 'paragraph': {
      if (SOURCE_LINE.test(block.text)) return '';
      const evidence = MEASURED.test(block.text) ? block.evidence || doc.evidence : '';
      return `<p${/^\*\*[^*]+[：:]\*\*\s/.test(block.text) ? ' class="m-def"' : ''}>${inline(block.text)}${evidence ? ` ${evidence}` : ''}</p>`;
    }
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      return `<${tag}>${block.items.map(item => `<li>${inline(item)}</li>`).join('')}</${tag}>`;
    }
    case 'table': return tableHtml(block.head.map(inline), block.rows.map(row => ({ cells: row.map(inline) })));
    case 'code': return code.render(block.code, block.lang);
    case 'figure': return figureHtml(block);
    case 'palette': return `<table class="m-palette"><tbody>${manual.paletteHtml.map(entry => `<tr data-accent="${entry.hue}"><td><span class="m-swatch"></span><span class="m-kicker">${HUE_LABELS[entry.hue]}</span></td><td>${entry.html}</td></tr>`).join('')}</tbody></table>`;
    case 'parts': {
      const rows = manual.parts.map(part => ({ accent: part.accent, cells: [`<span class="m-kicker">${part.number} · ${escapeHtml(part.title)}</span>`, part.summaryHtml] }));
      if (manual.reference) rows.push({ accent: manual.reference.accent, cells: [`<span class="m-kicker">R · ${escapeHtml(manual.reference.title)}</span>`, manual.reference.summaryHtml] });
      return tableHtml(['部分', '内容范围'], rows);
    }
    case 'figure-index': return tableHtml(['图', '图中说明的结论'], [...manual.figures.values()].map(figure => ({ accent: figure.accent, cells: [`<a class="m-xref" href="#${figure.id}">${figure.number}</a>`, figure.claimHtml] })));
    case 'contents': return tocHtml(manual, 'web');
    case 'listing': return `<figure class="m-listing" data-source="${escapeHtml(block.source)}">${code.render(block.code, block.lang, { extra: ` <span class="m-listing-title">${inline(block.title)}</span> ${evidenceLink(evidenceUrl(block.sourceFile, where))}` })}${block.note ? `<figcaption class="m-listing-note">${inline(block.note)}</figcaption>` : ''}</figure>`;
    case 'takeaways': return `<aside class="m-takeaways"><div class="m-box-label">${TAKEAWAYS_LABEL}</div><ul>${block.items.map(item => `<li>${inline(item)}</li>`).join('')}</ul></aside>`;
    case 'rule': return `<aside class="m-rule"><div class="m-box-label">${escapeHtml(block.label)}</div><p>${inline(block.quote)}</p></aside>`;
    case 'lab-runs': return labRunsHtml(manual, where);
    default: throw new Error(`${where}: unknown block ${block.type}`);
  }
}

function numberFigureLinks(html, manual) {
  return html.replace(/<a class="m-xref" href="#([a-z0-9-]+)">([Ff]igure|图)<\/a>/g, (match, id, word) => (manual.figures.has(id) ? `<a class="m-xref" href="#${id}">${word} ${manual.figures.get(id).number}</a>` : match));
}

function renderAll(manual, acc) {
  const label = manual.label;
  manual.paletteHtml = manual.palette.map(entry => ({ hue: entry.hue, html: inlineHtml(entry.meaning, `${label} palette`, acc) }));
  for (const part of manual.parts) part.summaryHtml = inlineHtml(part.summary || part.thesis, `${label} part ${part.number}`, acc);
  if (manual.reference) manual.reference.summaryHtml = inlineHtml(manual.reference.summary || manual.reference.thesis || '本手册所有名称的速查表。', `${label} reference`, acc);
  if (manual.plate) manual.plate.captionHtml = inlineHtml(readerCaption(manual.plate.caption), `${label} plate caption`, acc);
  for (const doc of manual.documents) {
    for (const block of doc.blocks.filter(item => item.type === 'figure')) {
      block.claimHtml = inlineHtml(block.claim, docLine(doc, block.line), acc);
      block.captionHtml = inlineHtml(readerCaption(block.caption), docLine(doc, block.line), acc);
    }
  }
  for (const doc of manual.documents) {
    measuredEvidence(doc, manual);
    doc.thesisHtml = doc.thesis ? inlineHtml(doc.thesis, docLine(doc, doc.thesisLine), acc) : '';
    doc.html = numberFigureLinks(doc.blocks.map(block => blockHtml(block, doc, manual, acc)).join('\n'), manual);
  }
  if (manual.plate) manual.plate.captionHtml = numberFigureLinks(manual.plate.captionHtml, manual);
}

function tocHtml(manual, mode) {
  const link = (href, kicker, title) => `<a href="#${href}"><span class="m-kicker">${kicker}</span><span>${titleHtml(title)}</span></a>`;
  const group = (accent, href, kicker, title, sections = []) => `<li class="m-toc-part" data-accent="${accent}">${link(href, kicker, title)}${sections.length ? `<ol>${sections.map(section => `<li>${link(section.anchor, section.id, section.title)}</li>`).join('')}</ol>` : ''}</li>`;
  const groups = [];
  if (manual.front) groups.push(group('grey', 's-front', '00', manual.front.title));
  for (const part of manual.parts) groups.push(group(part.accent, part.anchor, String(part.number).padStart(2, '0'), part.title, part.sections));
  if (manual.reference) groups.push(group(manual.reference.accent, 'p-r', 'R', manual.reference.title, manual.reference.sections));
  const head = mode === 'web' ? '<div class="m-kicker m-toc-label">目录</div>' : '<div class="m-section-head"><div class="m-section-num">目录</div></div>';
  return `<nav class="m-toc" aria-label="目录">${head}<ol>${groups.join('')}</ol></nav>`;
}

function docHtml(doc, mode, manual) {
  const front = doc.kind === 'front';
  // Print targets must travel with the kept-together heading, not a preceding section rule.
  const anchor = ` id="${doc.anchor}"`;
  const number = front ? '00' : doc.id;
  const numberHtml = mode === 'web' && manual && !front ? `<a class="m-section-link" href="${sectionHref(manual, doc)}">${number}</a>` : number;
  return `<section class="${front ? 'm-front-section' : 'm-section'}"${mode === 'print' ? '' : anchor} data-accent="${doc.accent}"><header class="m-section-head"${mode === 'print' ? anchor : ''}><div class="m-section-num">${numberHtml}</div><h1 class="m-section-title">${titleHtml(doc.title)}</h1>${doc.thesisHtml ? `<p class="m-thesis">${doc.thesisHtml}</p>` : ''}</header>${doc.html}</section>`;
}

function ditherHtml(seed, label, slim) {
  return `<div class="m-dither${slim ? ' is-slim' : ''}" data-seed="${escapeHtml(seed)}" aria-hidden="true"><span class="m-dither-label">${escapeHtml(label)}</span></div>`;
}

function partHtml(part, kicker, band = '') {
  return `<section class="m-part" id="${part.anchor}" data-accent="${part.accent}">${band}<div class="m-kicker m-part-kicker">${kicker}</div><h1 class="m-part-title">${escapeHtml(part.title)}</h1>${part.thesis ? `<p class="m-part-thesis">${escapeHtml(part.thesis)}</p>` : ''}<ol class="m-part-list">${part.sections.map(section => `<li><span class="m-kicker">${section.id}</span><a href="#${section.anchor}">${titleHtml(section.title)}</a></li>`).join('')}</ol></section>`;
}

function printUrl(manual) { return `manual-${manual.id}-print.html`; }
function sectionCount(manual) { return manual.parts.reduce((total, part) => total + part.sections.length, 0); }
function action(href, label, primary = false) { return `<a class="m-action${primary ? ' is-primary' : ''}" href="${href}">${label}</a>`; }
function sourceAction(manual) { return action(escapeHtml(githubSourceUrl(`manuals/${manual.id}`)), '源码文件'); }

// Only independently reviewed, published attachments belong here. Unknown/draft manuals stay print-only.
const PUBLISHED_PDFS = Object.freeze({
  'a2a-101': 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/releases/download/zh-manuals-20261013/aiefs-manual-a2a-101.pdf',
  'docker-sandboxes-101': 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/releases/download/zh-manuals-20261013/aiefs-manual-docker-sandboxes-101.pdf',
});
function pdfAction(manual, primary = false) {
  return manual.status === 'ready' && Object.hasOwn(PUBLISHED_PDFS, manual.id)
    ? action(PUBLISHED_PDFS[manual.id], '下载中文 PDF', primary) : '';
}

function pinLine(manual) {
  const pin = manual.pin;
  return `${escapeHtml(pin.subject)} ${escapeHtml(pin.version)} · ${escapeHtml(pin.commit.slice(0, 7))} · ${escapeHtml(pin.date)} · 版本 ${escapeHtml(manual.edition)}`;
}

function plateHtml(manual, attrs) {
  return manual.plate ? frameHtml({ attrs, num: '插图 I', title: manual.plate.title, svg: manual.plate.art.svg, caption: manual.plate.captionHtml }) : '';
}

function partDots(manual) {
  return `<ul class="m-cover-parts">${manual.parts.map(part => `<li data-accent="${part.accent}">${escapeHtml(part.title)}</li>`).join('')}</ul>`;
}

function copyLine(manual) { return `© ${manual.edition.slice(0, 4)} ${AUTHOR} · ${LICENSE}`; }

function editionHtml(manual) {
  const page = `${SITE_ORIGIN}/${pageName(manual.id)}`;
  return `<div class="m-cover-edition"><div class="m-kicker">版本 ${escapeHtml(manual.edition)} · 持续维护手册的固定快照 · 最新版本见下方链接</div><div class="m-cover-links"><a href="${page}">${page.replace('https://', '')}</a><a href="${escapeHtml(githubSourceUrl(`manuals/${manual.id}`))}">GitHub 源码</a></div></div>`;
}

function colophonHtml(manual) {
  const page = `${SITE_ORIGIN}/${pageName(manual.id)}`;
  const pin = manual.pin;
  return `<section class="m-colophon" id="colophon"><div class="m-kicker">关于本版</div><p>《${escapeHtml(manual.title)}》，版本 ${escapeHtml(manual.edition)}，原作者 ${AUTHOR}。本中文衍生版属于 AI Engineering from Scratch 中文课程，站点为 <a href="${SITE_ORIGIN}">aieng-zh.cn</a>。最新版本见 <a href="${page}">${page.replace('https://', '')}</a>。</p><p>本版锁定 ${escapeHtml(pin.subject)} ${escapeHtml(pin.version)}，源码提交 ${escapeHtml(pin.commit)}，发布日期 ${escapeHtml(pin.date)}。上游记录的核验日期为 ${escapeHtml(pin.verified)}，并非中文同步时重新运行系统的日期。代码清单的 source 字段指向原始捕获记录，引用规则按随仓库保存的来源逐字校验；这些历史记录不代表当前宿主、云服务或模型调用已通过验证。</p><p>${copyLine(manual)}。可以复制、分享本手册，但须保留本页与版权声明。错误反馈：<a href="${ISSUES_URL}">${ISSUES_URL.replace('https://', '')}</a>。</p></section>`;
}

function coverHtml(manual, mode) {
  const plate = plateHtml(manual, 'class="m-fig m-plate" id="plate"');
  const head = `<div class="m-cover-stamp"><span class="m-kicker m-cover-kicker">AI Engineering from Scratch · 手册</span><span class="m-kicker m-copy">${copyLine(manual)}</span></div><h1 class="m-cover-title">${escapeHtml(manual.title)}</h1><p class="m-cover-subtitle">${escapeHtml(manual.subtitle)}</p><div class="m-cover-pin">${pinLine(manual)}</div>`;
  if (mode === 'print') return `<section class="m-cover" id="cover">${plate}${head}${partDots(manual)}${editionHtml(manual)}</section>`;
  const band = ditherHtml(manual.id, `${manual.pin.subject} ${manual.pin.version}`, false);
  const download = pdfAction(manual, true) + action(printUrl(manual), '打印版', !pdfAction(manual));
  const draft = manual.status === 'draft' ? '<div class="m-draft-note">草稿版本，尚未列入目录</div>' : '';
  return `<section class="m-cover" id="cover">${band}${draft}${head}<div class="m-cover-actions">${download}${action(manual.front ? '#s-front' : `#${manual.parts[0].anchor}`, '开始阅读', !download)}${sourceAction(manual)}</div>${partDots(manual)}${plate}</section>`;
}

function manualArticle(manual, mode) {
  const band = (seed, label) => (mode === 'web' ? ditherHtml(`${manual.id}-${seed}`, label, true) : '');
  const body = [];
  if (manual.front) body.push(docHtml(manual.front, mode, manual));
  for (const part of manual.parts) {
    body.push(partHtml(part, `第 ${part.number} 部分`, band(part.anchor, `第 ${part.number} 部分 · ${part.title}`)));
    for (const section of part.sections) body.push(docHtml(section, mode, manual));
  }
  if (manual.reference) {
    body.push(partHtml(manual.reference, '参考', band('reference', manual.reference.title)));
    for (const section of manual.reference.sections) body.push(docHtml(section, mode, manual));
  }
  return `<article class="manual">${coverHtml(manual, mode)}${mode === 'print' ? tocHtml(manual, 'print') : ''}${body.join('\n')}\n${colophonHtml(manual)}</article>`;
}

const SITE_HEADER = renderHeader();

function highlightsScripts(highlights) {
  if (!highlights) return '';
  const ctx = JSON.stringify({ path: `manuals/${highlights.id}`, lang: 'zh-CN', title: highlights.title }).replace(/</g, '\u003c');
  return `<script src="highlights-anchor.js"></script>
<script src="highlights-store.js"></script>
<script src="highlights.js"></script>
<script>(function () { function mount() { var article = document.querySelector('article.manual'); if (article && window.AIFSHighlights) window.AIFSHighlights.mount(article, ${ctx}); } if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount(); }());</script>
`;
}

function codeCss() { return fs.readFileSync(path.join(SITE, 'code.css'), 'utf8'); }

function pageShell({ title, ogTitle, description, canonical, noindex, card, main, highlights, rooted = false, jsonld = [] }) {
  const base = rooted ? '/' : '';
  const css = shared('tokens.css') + shared('manual.css') + shared('web.css') + codeCss();
  const jsonldHtml = jsonld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonld }).replace(/</g, '\\u003c')}</script>` : '';
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${escapeHtml(ogTitle)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${SITE_ORIGIN}/og/${card}.png">
<link rel="icon" href="/favicon.ico?v=20260831a" sizes="32x32">
<link rel="icon" href="/favicon.svg?v=20260831a" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link href="${FONT_LINK}" rel="stylesheet">
<link rel="stylesheet" href="${base}style.css?v=${HEADER_ASSET_VERSION}">
${highlights ? `<link rel="stylesheet" href="${base}highlights.css">\n` : ''}<style>${css}</style>
${jsonldHtml}
<script>${shared('theme.js')}</script>
</head>
<body>
<a href="#main" class="skip-link">跳到正文</a>
${rooted ? renderHeader({ base: '/' }) : SITE_HEADER}
${main}
<footer class="site-footer"><div class="container footer-inner"><p>AI Engineering from Scratch · 中文开源课程。</p><div class="footer-links"><a href="${base}index.html">首页</a><a href="${base}manuals.html">手册</a><a href="${base}catalog.html">课程表</a><a href="https://github.com/fancyboi999/ai-engineering-from-scratch-zh" target="_blank" rel="noopener">GitHub</a></div></div></footer>
<script src="${base}data.js"></script>
<script src="${base}content-source.js"></script>
<script src="${base}header.js?v=${HEADER_ASSET_VERSION}" defer></script>
<script src="${base}search-terms.js" defer></script>
<script src="${base}cmdpalette.js" defer></script>
<script src="${base}code-copy.js?v=${CODE_COPY_VERSION}" defer></script>
<script>${shared('dither.js')}</script>
<script>${shared('motion.js')}</script>
${highlightsScripts(highlights)}</body>
</html>
`;
}

function webPage(manual) {
  return pageShell({
    title: `${manual.title}: ${manual.subtitle} - AI Engineering from Scratch`,
    ogTitle: `${manual.title} · AI Engineering from Scratch`,
    description: manual.summary,
    canonical: `${SITE_ORIGIN}/${pageName(manual.id)}`,
    noindex: manual.status === 'draft',
    card: manual.status === 'ready' ? `manual/${manual.id}` : 'page/manuals',
    highlights: { id: manual.id, title: manual.title },
    main: `<main id="main" class="m-web"><div class="m-layout"><aside class="m-sidebar">${tocHtml(manual, 'web')}</aside>${manualArticle(manual, 'web')}</div></main>`,
  });
}

const INDEX_LEDE = '每本手册讲清一个主题的一个确切版本，从用途讲到每次请求与响应。示例来自可运行系统的录制记录，每条规则都链接到它出自的规范原文。';
const INDEX_GIVES = [
  ['阅读', '网页版配有可随滚动播放的图表。'],
  ['留存', '已发布完整中文 PDF，并保留同一正文的打印版 HTML。'],
  ['复现', '一条命令运行捕获套件，重新生成手册中的每段代码清单。'],
];

function manualCard(manual) {
  const actions = [action(pageName(manual.id), '阅读手册', true)];
  if (pdfAction(manual)) actions.push(pdfAction(manual));
  actions.push(action(printUrl(manual), '打印版'));
  actions.push(sourceAction(manual));
  const draft = manual.status === 'draft' ? '<div class="m-draft-note">草稿版本</div>' : '';
  return `<article class="m-index-card">${plateHtml(manual, 'class="m-fig m-plate"')}<div class="m-index-body">${draft}<div class="m-kicker m-index-pin">${pinLine(manual)}</div><h2 class="m-index-name"><a href="${pageName(manual.id)}">${escapeHtml(manual.title)}</a></h2><p class="m-index-subtitle">${escapeHtml(manual.subtitle)}</p><p class="m-index-summary">${escapeHtml(manual.summary)}</p>${partDots(manual)}<div class="m-kicker m-index-stats">${manual.parts.length} 部分 · ${sectionCount(manual)} 节 · ${manual.figures.size} 图</div><div class="m-index-actions">${actions.join('')}</div></div></article>`;
}

function manualUrl(manual) { return `/manual-${manual.id}`; }

function readingOrder(manual) {
  const order = [];
  if (manual.front) order.push({ doc: manual.front, part: null });
  for (const part of manual.parts) for (const doc of part.sections) order.push({ doc, part: { title: part.title, anchor: part.anchor, label: `第 ${part.number} 部分` } });
  if (manual.reference) for (const doc of manual.reference.sections) order.push({ doc, part: { title: manual.reference.title, anchor: 'p-r', label: '参考' } });
  return order;
}

function sectionDescription(doc) {
  const first = doc.blocks.find(block => block.type === 'paragraph' && !SOURCE_LINE.test(block.text));
  const value = doc.thesis || first && first.text || doc.title;
  return String(value).replace(/`([^`]+)`/g, '$1').replace(/\{\{[^}]+\}\}/g, '').replace(/\s+/g, ' ').slice(0, 220);
}

function sectionTocHtml(manual, current) {
  const link = (href, kicker, title, selected = false) => `<li><a href="${escapeHtml(href)}"${selected ? ' aria-current="page"' : ''}><span class="m-kicker">${escapeHtml(kicker)}</span><span>${titleHtml(title)}</span></a></li>`;
  const groups = [];
  if (manual.front) groups.push(`<li class="m-toc-part" data-accent="grey"><ol>${link(sectionHref(manual, manual.front), '00', manual.front.title, manual.front === current)}</ol></li>`);
  for (const part of manual.parts) {
    const items = part.sections.map(doc => link(sectionHref(manual, doc), doc.id, doc.title, doc === current)).join('');
    groups.push(`<li class="m-toc-part" data-accent="${part.accent}"><a class="m-toc-label" href="${manualUrl(manual)}#${part.anchor}"><span class="m-kicker">${String(part.number).padStart(2, '0')}</span><span>${escapeHtml(part.title)}</span></a><ol>${items}</ol></li>`);
  }
  if (manual.reference) {
    const items = manual.reference.sections.map(doc => link(sectionHref(manual, doc), doc.id, doc.title, doc === current)).join('');
    groups.push(`<li class="m-toc-part" data-accent="${manual.reference.accent}"><a class="m-toc-label" href="${manualUrl(manual)}#p-r"><span class="m-kicker">R</span><span>${escapeHtml(manual.reference.title)}</span></a><ol>${items}</ol></li>`);
  }
  return `<nav class="m-toc" aria-label="章节"><div class="m-kicker m-toc-label"><a href="${manualUrl(manual)}">${escapeHtml(manual.title)}</a></div><ol>${groups.join('')}</ol></nav>`;
}

function sectionTargets(manual) {
  const targets = new Map();
  const base = manualUrl(manual);
  // Only store the destination page. retargetSectionLinks appends the fragment.
  for (const part of manual.parts) targets.set(part.anchor, base);
  if (manual.reference) targets.set('p-r', base);
  for (const { doc } of readingOrder(manual)) {
    const href = sectionHref(manual, doc);
    targets.set(doc.anchor, href);
    for (const match of doc.html.matchAll(/\sid="([a-z0-9-]+)"/g)) targets.set(match[1], href);
  }
  return targets;
}

function retargetSectionLinks(html, targets, current) {
  return html.replace(/href="#([a-z0-9-]+)"/g, (match, id) => {
    const target = targets.get(id);
    if (!target) return match;
    if (target === current) return `href="#${id}"`;
    return `href="${escapeHtml(target)}#${id}"`;
  });
}

function sectionPage(manual, order, index, targets, modified) {
  const { doc, part } = order[index];
  const pathName = sectionHref(manual, doc);
  const canonical = `${SITE_ORIGIN}${pathName}`;
  const description = sectionDescription(doc);
  const crumbs = [`<a href="/manuals">手册</a>`, `<a href="${manualUrl(manual)}">${escapeHtml(manual.title)}</a>`];
  if (part) crumbs.push(`<a href="${manualUrl(manual)}#${part.anchor}">${escapeHtml(`${part.label} · ${part.title}`)}</a>`);
  const pager = [];
  if (index > 0) pager.push(`<a class="m-action" rel="prev" href="${sectionHref(manual, order[index - 1].doc)}">上一节：${titleHtml(order[index - 1].doc.title)}</a>`);
  pager.push(action(`${manualUrl(manual)}#${doc.anchor}`, '在完整手册中阅读'));
  if (index < order.length - 1) pager.push(`<a class="m-action is-primary" rel="next" href="${sectionHref(manual, order[index + 1].doc)}">下一节：${titleHtml(order[index + 1].doc.title)}</a>`);
  const trail = [
    { '@type': 'ListItem', position: 1, name: '首页', item: `${SITE_ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name: '手册', item: `${SITE_ORIGIN}/manuals` },
    { '@type': 'ListItem', position: 3, name: manual.title, item: `${SITE_ORIGIN}${manualUrl(manual)}` },
    { '@type': 'ListItem', position: 4, name: titleText(doc.title), item: canonical },
  ];
  const body = retargetSectionLinks(docHtml(doc, 'web', manual), targets, pathName);
  const article = `<article class="manual m-section-page"><div class="m-kicker m-crumbs">${crumbs.join(' / ')}</div>${body}<nav class="m-cover-actions m-pager" aria-label="章节导航">${pager.join('')}</nav><p class="m-kicker m-section-pin">${escapeHtml(pinLine(manual))}；核验日期沿用上游记录，不代表本次中文同步重测。</p></article>`;
  const jsonld = [
    {
      '@type': 'TechArticle',
      '@id': `${canonical}#article`,
      headline: titleText(doc.title),
      description,
      url: canonical,
      dateModified: modified,
      isPartOf: { '@type': 'TechArticle', '@id': `${SITE_ORIGIN}${manualUrl(manual)}#article`, name: manual.title, url: `${SITE_ORIGIN}${manualUrl(manual)}` },
    },
    { '@type': 'BreadcrumbList', itemListElement: trail },
  ];
  return pageShell({
    title: `${titleText(doc.title)} · ${manual.title} · AI Engineering from Scratch`,
    ogTitle: `${titleText(doc.title)} · ${manual.title}`,
    description,
    canonical,
    noindex: false,
    card: `manual/${manual.id}`,
    rooted: true,
    jsonld,
    main: `<main id="main" class="m-web"><div class="m-layout"><aside class="m-sidebar">${sectionTocHtml(manual, doc)}</aside>${article}</div></main>`,
  });
}

function writeSections(manual, siteDir = SITE) {
  const dir = path.join(siteDir, 'manual', `manual-${manual.id}`);
  const markdownDir = path.join(siteDir, 'agent-pages', 'manual', `manual-${manual.id}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(markdownDir, { recursive: true, force: true });
  fs.rmSync(path.join(siteDir, 'agent-pages', `manual-${manual.id}.md`), { force: true });
  if (manual.status !== 'ready') return 0;
  const order = readingOrder(manual);
  const targets = sectionTargets(manual);
  const pages = new Map(manualSectionPages(manual).map(page => [page.href, page.lastmod]));
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(markdownDir, { recursive: true });
  order.forEach(({ doc }, index) => {
    const name = doc.anchor.replace(/^s-/, '');
    const html = sectionPage(manual, order, index, targets, pages.get(sectionHref(manual, doc)));
    fs.writeFileSync(path.join(dir, `${name}.html`), html, 'utf8');
    fs.writeFileSync(path.join(markdownDir, `${name}.md`), documentMarkdown(html, `${SITE_ORIGIN}${sectionHref(manual, doc)}`), 'utf8');
  });
  fs.writeFileSync(path.join(siteDir, 'agent-pages', `manual-${manual.id}.md`), manualMarkdown(manual), 'utf8');
  return order.length;
}

// llms.txt 逐条列出手册小节，与手册 Markdown 页面的小节列表同一来源。
function manualSectionLinks(manual) {
  return readingOrder(manual).map(({ doc }) => `- [${doc.kind === 'front' ? '' : `${doc.id} `}${doc.title}](${SITE_ORIGIN}${sectionHref(manual, doc)})：${sectionDescription(doc)}`);
}

// 整本手册的 HTML 超过 50 万字符，Markdown 版本只列出各小节；每个小节在自己的 URL 上另有 Markdown。
function manualMarkdown(manual) {
  const lines = [`# ${manual.title}：${manual.subtitle}`, '', `规范页面：${SITE_ORIGIN}/${pageName(manual.id)}`, '', `${manual.summary} 固定版本：${manual.pin.subject} ${manual.pin.version}。`, '',
    '本 Markdown 页面列出手册的各个小节。HTML 页面在一页内包含全文。下面每个小节都在自己的 URL 上提供 Markdown。', '', '## 小节', ''];
  lines.push(...manualSectionLinks(manual));
  lines.push('', `[全部手册](${SITE_ORIGIN}/manuals.html) | [课程索引](${SITE_ORIGIN}/llms.txt)`, '');
  return lines.join('\n');
}

function indexPage(listed) {
  const shortcuts = listed.length ? `<nav class="m-index-shortcuts" aria-label="打开手册">${listed.map(manual => `<a href="${pageName(manual.id)}">${escapeHtml(manual.title)}</a>`).join('')}</nav>` : '';
  const gives = INDEX_GIVES.map(([label, text]) => `<li><span class="m-kicker">${label}</span><p>${text}</p></li>`).join('');
  const body = listed.length ? `<div class="m-index-grid">${listed.map(manualCard).join('')}</div>` : '<p class="m-index-empty">尚无已发布的手册。</p>';
  return pageShell({
    title: '手册 - AI Engineering from Scratch',
    ogTitle: '手册 · AI Engineering from Scratch',
    description: '固定版本的技术手册，从用途讲到每次请求与响应。',
    canonical: `${SITE_ORIGIN}/manuals.html`,
    noindex: !listed.some(manual => manual.status === 'ready'),
    card: 'page/manuals',
    main: `<main id="main" class="m-web"><div class="manual m-index"><section class="m-index-hero">${ditherHtml('manuals', '手册', true)}<div class="m-index-intro"><div class="m-kicker m-cover-kicker">AI Engineering from Scratch</div><h1 class="m-index-title">手册</h1><p class="m-index-lede">${INDEX_LEDE}</p>${shortcuts}</div><ul class="m-index-gives">${gives}</ul></section>${body}</div></main>`,
  });
}

function stripMotion(html) {
  return html.replace(/<circle class="m-packet"[^>]*>[\s\S]*?<\/circle>/g, '').replace(/<animate(?:Transform|Motion)?\b[^>]*\/>/g, '');
}

function printCodeLines(html) {
  // Explicit line boxes let Paged.js split long preformatted listings without losing the tail.
  return html.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (match, code) =>
    `<div class="m-print-code">${code.split('\n').map(line => `<div class="m-print-line"><code>${line}</code></div>`).join('\n')}</div>`);
}

function printFonts() {
  // Inline full OFL fonts so an offline print job never falls back to host CJK fonts.
  return [['Manual Noto Sans', 'NotoSansSC-Regular.woff2'], ['Manual Noto Mono', 'NotoSansMonoCJKsc-Regular.woff2'], ['Manual Noto Symbols', 'NotoSansSymbols2-Regular.woff2'], ['Manual Noto Emoji', 'NotoEmoji.woff2']]
    .map(([family, file]) => {
      const data = fs.readFileSync(path.join(MANUALS, '_shared', 'fonts', file)).toString('base64');
      // Keep each face in its own sheet: Paged.js 0.4.3's CSS tokenizer has 24-bit offsets.
      return `<style>@font-face { font-family: '${family}'; src: url('data:font/woff2;base64,${data}') format('woff2'); font-weight: 400; font-style: normal; }</style>`;
    }).join('\n');
}

function printPage(manual) {
  const css = shared('tokens.css') + shared('manual.css') + codeCss() + shared('print.css');
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<link rel="icon" href="/favicon.ico?v=20260831a" sizes="32x32">
<link rel="icon" href="/favicon.svg?v=20260831a" type="image/svg+xml">
<title>${escapeHtml(manual.title)}: ${escapeHtml(manual.subtitle)}</title>
<meta name="author" content="${AUTHOR}">
<meta name="subject" content="${escapeHtml(manual.summary)}">
<meta name="keywords" content="${escapeHtml(manual.pin.subject)},AI Engineering from Scratch,${escapeHtml(manual.id)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE_ORIGIN}/${pageName(manual.id)}">
${printFonts()}
<style>${css}</style>
</head>
<body>
${printCodeLines(stripMotion(manualArticle(manual, 'print')))}
</body>
</html>
`;
}

function manualSummary(manual) {
  return {
    id: manual.id,
    title: manual.title,
    subtitle: manual.subtitle,
    summary: manual.summary,
    status: manual.status,
    edition: manual.edition,
    pin: manual.pin,
    parts: manual.parts.map(part => ({ number: part.number, title: part.title, accent: part.accent })),
    sections: sectionCount(manual),
    figures: manual.figures.size,
    url: pageName(manual.id),
    print: printUrl(manual),
  };
}

function loadAll(options = {}) {
  const base = options.root || MANUALS;
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !/^[_.]/.test(entry.name) && (!options.only || entry.name === options.only))
    .map(entry => loadManual(path.join(base, entry.name)))
    .filter(Boolean);
}

function writeWeb(manuals, siteDir = SITE, options = {}) {
  fs.mkdirSync(siteDir, { recursive: true });
  if (!options.only) {
    for (const name of fs.readdirSync(siteDir).filter(file => /^manual-[a-z0-9-]+\.html$/.test(file))) fs.rmSync(path.join(siteDir, name));
    const sectionRoot = path.join(siteDir, 'manual');
    if (fs.existsSync(sectionRoot)) {
      for (const name of fs.readdirSync(sectionRoot).filter(file => /^manual-[a-z0-9-]+$/.test(file))) fs.rmSync(path.join(sectionRoot, name), { recursive: true, force: true });
    }
    fs.rmSync(path.join(siteDir, 'agent-pages', 'manual'), { recursive: true, force: true });
    const agentPages = path.join(siteDir, 'agent-pages');
    for (const name of fs.existsSync(agentPages) ? fs.readdirSync(agentPages).filter(file => /^manual-[a-z0-9-]+\.md$/.test(file)) : []) fs.rmSync(path.join(agentPages, name));
  }
  for (const manual of manuals) {
    fs.writeFileSync(path.join(siteDir, pageName(manual.id)), webPage(manual), 'utf8');
    fs.writeFileSync(path.join(siteDir, printUrl(manual)), printPage(manual), 'utf8');
    writeSections(manual, siteDir);
  }
  if (options.only) return null;
  const listed = manuals.filter(manual => options.drafts || manual.status === 'ready');
  fs.writeFileSync(path.join(siteDir, 'manuals-data.js'), `window.AIFS_MANUALS = ${JSON.stringify(listed.map(manualSummary), null, 2)};\n`, 'utf8');
  const index = indexPage(listed);
  fs.writeFileSync(path.join(siteDir, 'manuals.html'), index, 'utf8');
  fs.mkdirSync(path.join(siteDir, 'agent-pages'), { recursive: true });
  fs.writeFileSync(path.join(siteDir, 'agent-pages', 'manuals.md'), documentMarkdown(index, `${SITE_ORIGIN}/manuals.html`), 'utf8');
  return listed.length;
}

function writePrint(manuals, outDir) {
  for (const manual of manuals) {
    const out = path.join(outDir, manual.id);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'print.html'), printPage(manual), 'utf8');
  }
}

async function main(argv) {
  await code.init();
  const args = argv.slice(2);
  const flag = name => args.includes(name);
  const value = name => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
  const options = { only: value('--manual'), drafts: flag('--drafts') };
  const manuals = loadAll({ ...options, root: value('--root') && path.resolve(value('--root')) });
  const printDir = value('--print');
  if (printDir) {
    const selected = flag('--ready') ? manuals.filter(manual => manual.status === 'ready') : manuals;
    writePrint(selected, path.resolve(printDir));
    console.log(`wrote print HTML for ${selected.length} manual(s) to ${printDir}`);
    return;
  }
  const listed = writeWeb(manuals, value('--out') ? path.resolve(value('--out')) : SITE, options);
  console.log(`built ${manuals.length} manual page(s)${listed === null ? '' : `; ${listed} listed on manuals.html`}`);
}

if (require.main === module) {
  main(process.argv).catch(error => {
    console.error(`build-manuals: ${error.message}`);
    process.exit(1);
  });
}

module.exports = {
  KINDS,
  OUTCOME_PHRASE,
  SOURCE_LINE,
  SCHEMA,
  LISTING_LANGS,
  inlineHtml,
  loadAll,
  loadManual,
  manualSectionLinks,
  manualSectionPages,
  sectionHref,
  newInline,
  parseDocument,
  printPage,
  proseSpans,
  writeWeb,
  writePrint,
};
