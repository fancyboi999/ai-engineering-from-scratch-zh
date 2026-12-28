const fs = require('node:fs');
const path = require('node:path');
const { ORIGIN, SEARCH_PATH, agentMeta, agentDirectiveHtml, withAgentDirective, withMarkdownDirective } = require('../lib/agent-search');
const { ARD_LINK, ardManifest } = require('../lib/agent-ard');

const SITE = __dirname;
const ROOT = path.join(SITE, '..');
const CHUNK = 1400;
const MIN_CHUNK = 20;
const LIST_LIMIT = 30;
const SEARCH_HEADING = '## 搜索与完整索引';
const SKIPPED_SECTIONS = /^(?:练习|延伸阅读|参考资料|参考文献|exercises?|further reading|references)$/i;
const KINDS = { Practice: 'practice', 'Cheat sheet': 'cheatsheet', Phase: 'phase', Glossary: 'glossary', Manual: 'manual' };
const WEBMCP_SCRIPT = '<script src="/webmcp.js" defer></script>';
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&nbsp;': ' ' };

function chunks(text, size = CHUNK) {
  const out = [];
  let current = '';
  for (const line of String(text || '').split('\n')) {
    for (let at = 0; at < line.length || at === 0; at += size) {
      const piece = line.slice(at, at + size);
      if (current && current.length + piece.length + 1 > size) { out.push(current); current = ''; }
      current = current ? `${current}\n${piece}` : piece;
      if (!line.length) break;
    }
  }
  if (current) out.push(current);
  return out.map(value => value.trim()).filter(value => value.length >= MIN_CHUNK);
}

function markdownSections(markdown) {
  const sections = [{ section: '', lines: [] }];
  let fence = null;
  for (const line of String(markdown || '').split(/\r?\n/)) {
    const open = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && !fence) fence = open[1];
    else if (open && fence && open[1][0] === fence[0] && open[1].length >= fence.length && !open[2].trim()) fence = null;
    const heading = !fence && !open ? /^##\s+(.+?)\s*#*\s*$/.exec(line) : null;
    if (heading) sections.push({ section: heading[1], lines: [] });
    else sections[sections.length - 1].lines.push(line);
  }
  return sections.map(({ section, lines }) => ({ section, markdown: lines.join('\n') }));
}

function htmlText(html) {
  return String(html || '')
    .replace(/<(script|style|svg|template|noscript|pre)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(?:p|div|section|li|ul|ol|pre|tr|table|h[1-6]|header|dd|dt|blockquote)>|<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/g, entity => ENTITIES[entity])
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
}

function htmlSections(html) {
  const main = /<main\b[^>]*>([\s\S]*)<\/main>/i.exec(html);
  const body = main ? main[1] : html;
  const title = htmlText((/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(body) || [])[1] || '');
  const parts = body.split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
  const sections = [{ section: '', text: htmlText(parts[0]) }];
  for (let at = 1; at < parts.length; at += 2) sections.push({ section: htmlText(parts[at]), text: htmlText(parts[at + 1]) });
  return { title, sections };
}

function sitePath(url) {
  return url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) || '/' : url;
}

function collectPassages({ resources, pages = [], interviews = [], markdownText }) {
  const passages = [];
  const add = (url, title, section, kind, text) => {
    for (const piece of chunks(text)) passages.push({ url: sitePath(url), title, section, kind, text: piece });
  };
  for (const entry of resources) {
    for (const { section, markdown } of markdownSections(entry.markdown)) if (!SKIPPED_SECTIONS.test(section)) add(entry.url, entry.title, section, entry.kind, markdownText(markdown));
  }
  for (const page of pages) {
    const { title, sections } = htmlSections(page.content);
    for (const { section, text } of sections) add(page.url, title || page.url, section, KINDS[page.type] || 'page', text);
  }
  for (const record of interviews) add(record.url, record.meta.title, '', 'interview', record.content);
  return passages;
}

function writeSearchIndex({ root = ROOT, siteDir = SITE } = {}) {
  const { collectPages, markdownText } = require('./build-search');
  const resources = JSON.parse(fs.readFileSync(path.join(root, 'generated/agent-content.json'), 'utf8'));
  const interviews = require('./build-interviews').interviewSearchRecords();
  const passages = collectPassages({ resources, pages: collectPages(siteDir), interviews, markdownText });
  fs.writeFileSync(path.join(root, 'generated/agent-search.json'), JSON.stringify(passages));
  return passages.length;
}

function searchSection() {
  return `${SEARCH_HEADING}\n\n` +
    `- [搜索](${ORIGIN}${SEARCH_PATH}?q=注意力机制)：GET ${ORIGIN}${SEARCH_PATH}?q=<关键词或问题>。返回按相关度排序的中文 Markdown 段落，来自课程、实战项目、术语表、手册、编程练习和面试题，每段附来源 URL。无需密钥。\n` +
    `- [完整索引](${ORIGIN}/llms-full.txt)：每节课、每个项目、编程练习、面试题和手册章节的完整链接。\n\n`;
}

function hasSearch(llms) {
  return llms.split('\n').includes(SEARCH_HEADING);
}

function withSearch(llms) {
  if (hasSearch(llms)) return llms;
  const at = llms.search(/^## /m);
  return at < 0 ? llms.trimEnd() + '\n\n' + searchSection() : llms.slice(0, at) + searchSection() + llms.slice(at);
}

function compactSection(block) {
  const isBullet = line => /^\s*- /.test(line);
  let lines = block.split('\n');
  const before = lines.filter(isBullet).length;
  lines = lines.filter(line => !(isBullet(line) && line.includes(' · [raw](')));
  if (lines.filter(isBullet).length > LIST_LIMIT) lines = lines.filter(line => !isBullet(line));
  const removed = before - lines.filter(isBullet).length;
  if (!removed) return block;
  const kept = lines.filter((line, at) => {
    if (!line.startsWith('### ')) return true;
    const next = lines.slice(at + 1).find(value => value.trim());
    return Boolean(next) && !next.startsWith('#');
  });
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + `\n\n另有 ${removed} 个链接见[完整索引](${ORIGIN}/llms-full.txt)。\n\n`;
}

function compactLlms(full) {
  const blocks = full.split(/^(?=## )/m);
  return blocks.map((block, at) => (at === 0 || block.startsWith(SEARCH_HEADING) ? block : compactSection(block))).join('');
}

function splitLlms(siteDir = SITE) {
  const file = path.join(siteDir, 'llms.txt');
  const source = fs.readFileSync(file, 'utf8');
  if (hasSearch(source)) return false;
  const full = withSearch(source);
  fs.writeFileSync(path.join(siteDir, 'llms-full.txt'), full);
  fs.writeFileSync(file, compactLlms(full));
  return true;
}

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return ['pagefind', 'node_modules', 'agent-pages'].includes(entry.name) ? [] : htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

function withAgentMeta(html) {
  if (html.includes('name="agent:endpoint"')) return html;
  const at = html.search(/<\/head>/i);
  return at < 0 ? html : html.slice(0, at) + agentMeta() + html.slice(at);
}

function injectAgentMeta(siteDir = SITE) {
  let changed = 0;
  for (const file of htmlFiles(siteDir)) {
    const source = fs.readFileSync(file, 'utf8');
    const output = withAgentMeta(source);
    if (output !== source) { fs.writeFileSync(file, output); changed += 1; }
  }
  return changed;
}

// 页面是否有对应的 Markdown 版本（.md URL 或 Accept: text/markdown）。没有的页面只给索引与搜索提示。
function hasMarkdown(siteDir, rel) {
  const parts = rel.split(path.sep);
  if (['lessons', 'practice', 'interviews'].includes(parts[0])) return true;
  if (parts[0] === 'hubs') return ['phase', 'glossary', 'compare', 'how-to', 'index'].includes(parts[1]);
  // 速查表、手册小节、项目与阶段页的 Markdown 由各自构建器写进 agent-pages 的同名路径。
  if (['cheatsheets', 'manual', 'project'].includes(parts[0])) {
    const twin = (parts[0] === 'project' ? parts.join('/').replace(/\/index\.html$/, '') : parts.join('/')).replace(/\.html$/, '');
    return fs.existsSync(path.join(siteDir, 'agent-pages', `${twin}.md`));
  }
  if (parts.length !== 1) return false;
  const name = parts[0].replace(/\.html$/, '');
  return name === 'index' || name === 'lesson' || name === 'certification' || fs.existsSync(path.join(siteDir, 'agent-pages', `${name}.md`));
}

function injectAgentDirective(siteDir = SITE) {
  let changed = 0;
  for (const file of htmlFiles(siteDir)) {
    const source = fs.readFileSync(file, 'utf8');
    const markdown = hasMarkdown(siteDir, path.relative(siteDir, file));
    // 已跟踪的根页面带着上次构建写入的提示；页面新增或失去 Markdown 版本时换成对应的句子。
    const output = withAgentDirective(source.replace(agentDirectiveHtml({ markdown: !markdown }), () => agentDirectiveHtml({ markdown })), { markdown });
    if (output !== source) { fs.writeFileSync(file, output); changed += 1; }
  }
  return changed;
}

function markdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return entry.name.endsWith('.md') ? [full] : [];
  });
}

function injectMarkdownDirective(siteDir = SITE) {
  let changed = 0;
  for (const file of markdownFiles(path.join(siteDir, 'agent-pages'))) {
    const source = fs.readFileSync(file, 'utf8');
    const output = withMarkdownDirective(source);
    if (output !== source) { fs.writeFileSync(file, output); changed += 1; }
  }
  return changed;
}

function withAgentHead(html) {
  const at = html.search(/<\/head>/i);
  if (at < 0) return html;
  const tags = [];
  if (!/<link\b[^>]*\brel="ard"/i.test(html)) tags.push(ARD_LINK);
  if (!/<script\b[^>]*\bsrc="\/webmcp\.js(?:\?[^"]*)?"/i.test(html)) tags.push(WEBMCP_SCRIPT);
  return tags.length ? html.slice(0, at) + tags.map(tag => `  ${tag}\n`).join('') + html.slice(at) : html;
}

function injectAgentHead(siteDir = SITE) {
  let changed = 0;
  for (const file of htmlFiles(siteDir)) {
    const source = fs.readFileSync(file, 'utf8');
    const output = withAgentHead(source);
    if (output !== source) { fs.writeFileSync(file, output); changed += 1; }
  }
  return changed;
}

function writeArdManifest({ root = ROOT, siteDir = SITE } = {}) {
  const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
  const manifest = ardManifest({
    server: read(path.join(siteDir, 'server.json')),
    tools: require(path.join(root, 'api/mcp')).TOOLS,
    openapi: read(path.join(siteDir, 'openapi.json')),
    skills: read(path.join(siteDir, 'agent-skills/index.json')),
  });
  fs.writeFileSync(path.join(siteDir, 'ard.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest.entries.length;
}

function build() {
  if (!fs.existsSync(path.join(ROOT, 'generated/agent-content.json'))) {
    console.log('缺少 generated/agent-content.json，已跳过 Agent 搜索索引；先运行 node site/build.js 生成它。');
    return;
  }
  const passages = writeSearchIndex();
  const split = splitLlms();
  const pages = injectAgentMeta();
  const heads = injectAgentHead();
  const searchHeads = require('./build-head').injectSearchHead(SITE, htmlFiles(SITE));
  const ard = writeArdManifest();
  const directives = injectAgentDirective();
  const markdown = injectMarkdownDirective();
  console.log(`已写入 ${passages} 个搜索段落到 generated/agent-search.json；${split ? '已把 llms.txt 拆成精简索引和 llms-full.txt' : 'llms.txt 已是拆分后的版本'}；已为 ${pages} 个页面补上 Agent 搜索元数据。`);
  console.log(`已在 ${directives} 个 HTML 页面和 ${markdown} 个 Markdown 页面加入 Agent 提示。`);
  console.log(`已为 ${searchHeads} 个页面补齐站名、语言、图片预览许可或导航页结构化数据。`);
  console.log(`已写入 ${ard} 条 ARD 记录到 ard.json，并在 ${heads} 个页面链接 ARD 清单与 WebMCP 脚本。`);
}

module.exports = { chunks, markdownSections, htmlText, htmlSections, collectPassages, writeSearchIndex, withSearch, compactLlms, splitLlms, withAgentMeta, injectAgentMeta, withAgentHead, injectAgentHead, writeArdManifest, injectAgentDirective, injectMarkdownDirective, hasMarkdown, build, SEARCH_HEADING };

if (require.main === module) build();
