// 衡量一个 Markdown 页面带走了多少 HTML 页面的正文：把 HTML 正文切成文本段，统计 Markdown 里找不到的段落占比。
// 导航、按钮、仅浏览器可用的控件（data-markdown-ignore）和给 agent 的隐藏提示不计入。
const { parse, decode } = require('../lib/html-markdown');

const STRIP_TAGS = new Set(['script', 'style', 'nav', 'footer', 'header', 'noscript', 'button', 'svg', 'aside', 'select', 'input', 'textarea']);
const STRIP_CLASSES = ['breadcrumb', 'pagination', 'prev-next', 'prevnext', 'page-nav', 'feedback', 'helpful', 'table-of-contents', 'toc'];
const BLOCK_TAGS = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'td', 'th', 'blockquote', 'pre', 'dt', 'dd', 'figcaption', 'section', 'article', 'details', 'summary', 'br', 'hr']);
const NOISE = [/^last updated/, /^was this page helpful/, /^thank you for your feedback/, /^previous\s+\S.*next\s+\S/, /^start from the beginning$/, /^join our .* server/, /^loading video content/, /^\/.+\/.+/, /^for ai agents:/, /^给 ai agent：/, /^最后更新/, /^上一[节篇页].*下一[节篇页]/];
const MIN_SEGMENT = 20;
// 中文一个字承载的信息约等于英文两个字母；按宽字符计两个长度，短标签仍被排除，中文正文句子不被漏掉。
const WIDE = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/g;
const segmentLength = value => value.replace(WIDE, 'xx').length;
const MIN_SEGMENTS = 10;

function attr(node, name) {
  const match = new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=\\s|$)`, 'i').exec(node.attrs || '');
  return match ? (match[1] ?? match[2] ?? match[3] ?? '') : null;
}

function find(node, test) {
  if (node.text !== undefined) return null;
  if (test(node)) return node;
  for (const child of node.children) {
    const found = find(child, test);
    if (found) return found;
  }
  return null;
}

function text(node) {
  return node.text !== undefined ? decode(node.text) : node.children.map(text).join('');
}

function stripped(node) {
  if (STRIP_TAGS.has(node.tag) || attr(node, 'data-markdown-ignore') !== null) return true;
  const classes = attr(node, 'class') || '';
  if (STRIP_CLASSES.some(part => classes.includes(part)) || classes.split(/\s+/).includes('sr-only')) return true;
  const label = attr(node, 'aria-label');
  const rel = attr(node, 'rel');
  return label === 'breadcrumb' || label === 'pagination' || label === 'Anchor' || rel === 'prev' || rel === 'next';
}

function prune(node) {
  if (node.text !== undefined) return;
  node.children = node.children.filter(child => child.text !== undefined || !stripped(child));
  node.children.forEach(prune);
}

function all(node, tag, out = []) {
  if (node.text !== undefined) return out;
  if (node.tag === tag) out.push(node);
  node.children.forEach(child => all(child, tag, out));
  return out;
}

function dropNavigation(node) {
  if (node.text !== undefined) return;
  node.children = node.children.filter(child => {
    if (child.text !== undefined) return true;
    const value = text(child);
    if (value.length < 100) return true;
    const anchors = all(child, 'a');
    return anchors.length < 10 || anchors.reduce((sum, anchor) => sum + text(anchor).length, 0) / value.length <= 0.7;
  });
  node.children.forEach(dropNavigation);
}

function walk(node) {
  if (node.text !== undefined) return decode(node.text);
  const inner = node.children.map(walk).join('');
  return BLOCK_TAGS.has(node.tag) ? `\n${inner}\n` : inner;
}

function htmlText(html) {
  const root = parse(html);
  const main = find(root, node => node.tag === 'main');
  const articles = main ? all(main, 'article') : [];
  const article = articles.length > 1 ? null : articles[0] || find(root, node => node.tag === 'article');
  const content = article || main || find(root, node => node.tag === 'body') || root;
  prune(content);
  dropNavigation(content);
  return walk(content);
}

function markdownText(markdown) {
  const out = [];
  let fence = null;
  for (const line of String(markdown).replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open && !fence) { fence = open[1]; continue; }
    if (open && fence && open[1][0] === fence[0] && open[1].length >= fence.length) { fence = null; continue; }
    if (fence) { out.push(line); continue; }
    if (/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line) && line.includes('|')) continue;
    out.push(line
      .replace(/^\s*(?:>\s*)+/, '')
      .replace(/^\s*#{1,6}\s+/, '')
      .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')
      .replace(/(`+)(.*?)\1/g, (_, ticks, code) => (/^\s*\|/.test(line) ? code.replace(/\\\|/g, '|') : code).replace(/([\\*_[\]<>|()!])/g, '\u0000$1'))
      .replace(/!?\[((?:\\.|[^\]\\])*)\]\((?:\\.|[^)\\])*\)/g, '$1')
      .replace(/(?<![\\\u0000])\|/g, pipe => (/^\s*\|/.test(line) ? '\n' : pipe))
      .replace(/(?<![\\\u0000])\*+(?=\S)|(?<=[^\s\\\u0000])\*+/g, '')
      .replace(/(?<![\\\u0000A-Za-z0-9])_+(?=\S)|(?<=\S)(?<![\\\u0000])_+(?![A-Za-z0-9(])/g, '')
      .replace(/\\([\\`*_[\]<>|#+\-.!()])/g, '$1')
      .replace(/\u0000/g, '')
      .replace(/&amp;/g, '&'));
  }
  return out.join('\n');
}

function normalize(value) {
  return value.replace(/[​‌‍﻿]/g, '').replace(/[‘’‚]/g, "'").replace(/[“”„]/g, '"')
    .replace(/[–—]/g, '-').replace(/-{2,}/g, '-').replace(/…/g, '...').replace(/<([^>\n]+)>/g, '$1').replace(/`/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim().replace(/^(?:[-*+]|\d+\.)\s+/, '');
}

function withoutMath(markdown) {
  return String(markdown).replace(/\$\$[\s\S]+?\$\$/g, ' ').replace(/\$[^$\n]+\$/g, ' ');
}

function parity(html, markdown, { math = true } = {}) {
  if (!math) {
    const strict = parity(html, markdown);
    const relaxed = parity(html.replace(/<(span|div)\b[^>]*class="math-[a-z]+"[^>]*>[\s\S]*?<\/\1>/g, ' '), withoutMath(markdown));
    return relaxed.share < strict.share ? relaxed : strict;
  }
  const seen = new Set();
  const segments = [];
  for (const line of htmlText(html).split('\n').map(value => value.trim())) {
    if (segmentLength(line) < MIN_SEGMENT || NOISE.some(pattern => pattern.test(line.toLowerCase()))) continue;
    const key = normalize(line);
    if (!seen.has(key)) { seen.add(key); segments.push(key); }
  }
  if (segments.length < MIN_SEGMENTS) return { segments: segments.length, missing: [], share: 0 };
  const target = normalize(markdownText(markdown));
  const missing = segments.filter(segment => !target.includes(segment));
  return { segments: segments.length, missing, share: missing.length / segments.length };
}

module.exports = { parity };
