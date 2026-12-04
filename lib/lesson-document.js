'use strict';

function normalizeWhitespace(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function plainMarkdown(value) {
  return normalizeWhitespace(value)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~]+/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\\([\\`*_[\]{}()#+\-.!])/g, '$1');
}

// 长度沿用 SEO 校验器的 UTF-16 单位；不截断 surrogate pair，
// 中文正文也不回退到英文空格边界。
const CJK_SOURCE = '[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}]';
const CJK = new RegExp(CJK_SOURCE, 'u');
const NON_CJK_WORD = `(?:(?!${CJK_SOURCE})[\\p{L}\\p{N}])+`;
const TEXT_UNITS = new RegExp(`${CJK_SOURCE}|${NON_CJK_WORD}(?:['’-]${NON_CJK_WORD})*`, 'gu');

function truncateText(value, limit) {
  const text = normalizeWhitespace(value);
  if (!limit || text.length <= limit) return text;
  let clipped = '';
  for (const character of text) {
    if (clipped.length + character.length > Math.max(0, limit - 1)) break;
    clipped += character;
  }
  if (CJK.test(text)) return clipped.trimEnd() + '…';
  const boundary = clipped.lastIndexOf(' ');
  return (boundary >= Math.floor(limit * 0.65) ? clipped.slice(0, boundary) : clipped).trimEnd() + '…';
}

// 保留既有 API 名称；CJK 字符计长度单位，不按空格猜测中文词数。
function wordCount(value) {
  return textUnits(value).length;
}

function textUnits(value) {
  return [...normalizeWhitespace(value).matchAll(TEXT_UNITS)];
}

// CJK 字符计 1，其他语言词语计 2；70 单位对应上游 35 个英文词的门槛。
// 这是明确的长度启发式，不是中文分词。
function explanationUnits(value) {
  return textUnits(value).reduce((sum, match) => sum + (CJK.test(match[0]) ? 1 : 2), 0);
}

function truncateWords(value, limit) {
  const text = normalizeWhitespace(value);
  const units = textUnits(text);
  if (!limit || units.length <= limit) return text;
  const last = units[limit - 1];
  return text.slice(0, last.index + last[0].length).trimEnd() + '…';
}

function seoTitleFor(title) {
  const brandedTitle = `${title} | AI 工程从零开始`;
  return brandedTitle.length <= 60 ? brandedTitle : truncateText(title, 60);
}

function descriptionFromParts(title, parts) {
  const uniqueParts = [];
  for (const value of parts) {
    const text = normalizeWhitespace(value);
    if (text && !uniqueParts.includes(text)) uniqueParts.push(text);
  }
  let body = '';
  for (const part of uniqueParts) {
    body = normalizeWhitespace(`${body} ${part}`);
    const candidate = body.toLowerCase().startsWith(title.toLowerCase()) ? body : `${title}：${body}`;
    if (candidate.length >= 125) break;
  }
  const source = body
    ? (body.toLowerCase().startsWith(title.toLowerCase()) ? body : `${title}：${body}`)
    : title;
  return { description: truncateText(source, 160), descriptionSourceLength: source.length };
}

function outsideFences(markdown) {
  const kept = [];
  let fence = '';
  for (const line of String(markdown || '').split(/\r?\n/)) {
    const mark = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (!fence && mark) fence = mark[1];
    else if (fence && mark && mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = '';
    else if (!fence) kept.push(line);
  }
  return kept;
}

function plainObjective(value) {
  const codes = [];
  const text = String(value).replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
  return plainMarkdown(text).replace(/\u0000(\d+)\u0000/g, (_, index) => codes[Number(index)]);
}

// 只接受单一、明确的时长（「~75 分钟」「约 4 小时」「1 小时 30 分钟」，
// 允许前置说明「在两次专注会话中完成，约 6 小时」）；区间、「或/和」等含糊写法一律不输出。
function duration(value) {
  const parts = /^(?:[^\d]*?[，,]\s*)?[~约]?\s*(?:(\d{1,3})\s*小时)?\s*(?:(\d{1,4})\s*分钟)?$/.exec(normalizeWhitespace(value));
  if (!parts || (!parts[1] && !parts[2])) return '';
  return `PT${parts[1] ? Number(parts[1]) + 'H' : ''}${parts[2] ? Number(parts[2]) + 'M' : ''}`;
}

// 课程头部的元数据行：「**类型：** Build」，冒号在加粗内（全角或半角），也容忍在加粗外。
function lessonFacts(markdown) {
  const facts = {};
  const lines = outsideFences(markdown);
  const field = name => (lines.map(line => new RegExp(`^\\*\\*${name}(?:\\s*[:：]\\s*\\*\\*|\\*\\*\\s*[:：])\\s*(.+)$`).exec(line)).find(Boolean) || [])[1] || '';
  const type = truncateText(plainMarkdown(field('类型')), 60);
  if (type) facts.learningResourceType = type;
  const timeRequired = duration(field('预计时间'));
  if (timeRequired) facts.timeRequired = timeRequired;
  const start = lines.findIndex(line => /^##\s+学习目标\s*$/.test(line));
  if (start >= 0) {
    const teaches = [];
    for (const line of lines.slice(start + 1)) {
      if (/^#{1,6}\s/.test(line) || teaches.length === 8) break;
      const item = /^(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
      if (!item) continue;
      const text = truncateText(plainObjective(item[1]), 200);
      if (text) teaches.push(text);
    }
    if (teaches.length) facts.teaches = teaches;
  }
  return facts;
}

function lessonDocumentSeo(markdown, fallbackTitle) {
  const lines = String(markdown || '').split(/\r?\n/);
  let title = normalizeWhitespace(fallbackTitle);
  let headed = false;
  let summary = '';
  let fence = null;
  let paragraph = [];
  const paragraphs = [];

  function flushParagraph() {
    const text = plainMarkdown(paragraph.join(' '));
    if (text) paragraphs.push(text);
    paragraph = [];
  }

  for (const raw of lines) {
    const line = raw.trim();
    const marker = /^(`{3,}|~{3,})/.exec(line);
    if (marker) {
      flushParagraph();
      const token = marker[1].trim();
      if (!fence) fence = token;
      else if (token[0] === fence[0] && token.length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;
    if (!line) {
      flushParagraph();
      continue;
    }
    if (line.startsWith('# ')) {
      if (!headed) title = plainMarkdown(line.slice(2)) || title;
      headed = true;
      flushParagraph();
      continue;
    }
    if (line.startsWith('>')) {
      if (!summary) summary = plainMarkdown(line.replace(/^>\s*/, ''));
      flushParagraph();
      continue;
    }
    const listItem = line.match(/^(?:[-*+]\s|\d+[.)]\s)(.+)$/);
    if (listItem) {
      const item = plainMarkdown(listItem[1]).replace(/^\[[ xX]\]\s*/, '');
      if (item) paragraph.push(/[.!?。！？]$/.test(item) ? item : item + (CJK.test(item) ? '。' : '.'));
      continue;
    }
    if (/^#{2,6}\s/.test(line) ||
        /^\*\*(?:Type|Languages?|Prerequisites|Time|类型|语言|前置要求|预计时间)\s*[:：]\s*\*\*/i.test(line) ||
        /^\|/.test(line) ||
        /^(?:---+|===+)$/.test(line)) {
      flushParagraph();
      continue;
    }
    paragraph.push(line);
  }
  flushParagraph();

  const proseParts = [summary].concat(paragraphs).filter(Boolean);
  const excerptSource = proseParts.join(' ') || title;
  const excerpt = truncateWords(excerptSource, 220);
  const { description, descriptionSourceLength } = descriptionFromParts(title, proseParts);
  return {
    title,
    seoTitle: seoTitleFor(title),
    description,
    excerpt,
    sourceWordCount: wordCount(excerptSource),
    descriptionSourceLength,
    ...lessonFacts(markdown),
  };
}

module.exports = {
  normalizeWhitespace,
  plainMarkdown,
  truncateText,
  wordCount,
  explanationUnits,
  truncateWords,
  seoTitleFor,
  descriptionFromParts,
  lessonFacts,
  lessonDocumentSeo,
};
