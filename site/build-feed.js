'use strict';

// 中文站独有：Atom 更新 feed 与 IndexNow key 文件。
// 上游英文站没有这两项；中文站靠必应等搜索引擎分发，新页面收录速度与
// 回访订阅都用得上。产物与 sitemap/llms 同款策略：构建时生成、不提交 Git。

const fs = require('node:fs');
const path = require('node:path');

// IndexNow key 不是密钥：它必须公开放在站点根目录供搜索引擎核对所有权。
// 换 key 时同步改 scripts/indexnow-ping.mjs 的读取来源（它从本模块导入）。
const INDEXNOW_KEY = '49a6364fc480b87b36dc4f2b76058626';

const FEED_TITLE = 'AI Engineering from Scratch · 简体中文版 — 站点更新';
const FEED_SUBTITLE = '新课程、课程修订、对比与实操指南、免费额度目录的最近更新。';

function escapeXml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// 日期源统一是 YYYY-MM-DD（git 提交日期或页面 updated 字段）；
// Atom 需要 RFC 3339，这里补 UTC 零点。无日期的条目不进 feed，
// 不用构建日冒充更新时间（与 sitemap lastmod 同一原则）。
function atomDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? `${date}T00:00:00Z` : '';
}

// 汇总 feed 条目：最近更新的课程、对比/指南页、免费额度目录与主要入口页。
// lessonPath/lessonHref 由 build.js 注入，与 sitemap/llms 共用同一套地址规则。
function collectFeedEntries({ phases = [], hubs = {}, lessonManifest = null, origin, lessonPath, lessonHref }) {
  const dateOf = rel => ((lessonManifest && lessonManifest.lessons[rel]) || {}).dateModified;
  const entries = [];

  const lessons = [];
  for (const phase of phases) {
    for (const lesson of phase.lessons || []) {
      const rel = lessonPath(lesson.url);
      if (!rel) continue;
      const date = dateOf(rel);
      if (!atomDate(date)) continue;
      lessons.push({
        title: lesson.name,
        link: origin + lessonHref(rel),
        date,
        summary: lesson.summary || `阶段 ${phase.id}：${phase.name}`,
        category: '课程',
      });
    }
  }
  lessons.sort((a, b) => b.date.localeCompare(a.date));
  entries.push(...lessons.slice(0, 40));

  const guides = (hubs.comparePages || [])
    .filter(page => page.entry && atomDate(page.lastmod))
    .map(page => ({
      title: page.entry.data.title,
      link: origin + page.href,
      date: page.lastmod,
      summary: page.entry.data.description || '',
      category: page.type === 'guide' ? '实操指南' : '对比',
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  entries.push(...guides.slice(0, 20));

  if (hubs.credits && atomDate(hubs.credits.lastmod)) {
    entries.push({
      title: '免费额度目录',
      link: origin + hubs.credits.href,
      date: hubs.credits.lastmod,
      summary: `${hubs.credits.count} 个面向创业团队、开源维护者与研究者的免费额度与权益项目，逐项对照服务商页面核对。`,
      category: '免费额度',
    });
  }

  // 主要入口页没有独立日期源，用全站最近一次内容更新日期标注，
  // 表示「站点在这一天有更新」，不冒充页面本身的修订时间。
  const latest = entries.map(entry => entry.date).sort().pop();
  if (latest) {
    for (const [title, href, summary] of [
      ['课程表', '/catalog.html', '全部阶段的每一节课，可搜索、筛选、排序。'],
      ['学习路径', '/learning-paths.html', '按目标组织的学习路线，不知道从哪开始先看这里。'],
    ]) {
      entries.push({ title, link: origin + href, date: latest, summary, category: '站点' });
    }
  }

  const seen = new Set();
  return entries
    .filter(entry => !seen.has(entry.link) && seen.add(entry.link))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .slice(0, 60);
}

function atomXml(entries, origin) {
  const updated = entries.length ? atomDate(entries[0].date) : '1970-01-01T00:00:00Z';
  const body = entries.map(entry => [
    '  <entry>',
    `    <title>${escapeXml(entry.title)}</title>`,
    `    <link href="${escapeXml(entry.link)}"/>`,
    `    <id>${escapeXml(entry.link)}</id>`,
    `    <updated>${atomDate(entry.date)}</updated>`,
    entry.category ? `    <category term="${escapeXml(entry.category)}"/>` : '',
    entry.summary ? `    <summary>${escapeXml(entry.summary)}</summary>` : '',
    '  </entry>',
  ].filter(Boolean).join('\n')).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN">\n' +
    `  <title>${escapeXml(FEED_TITLE)}</title>\n` +
    `  <subtitle>${escapeXml(FEED_SUBTITLE)}</subtitle>\n` +
    `  <link href="${origin}/feed.xml" rel="self" type="application/atom+xml"/>\n` +
    `  <link href="${origin}/"/>\n` +
    `  <id>${origin}/feed.xml</id>\n` +
    `  <updated>${updated}</updated>\n` +
    '  <author><name>AI Engineering from Scratch · 简体中文版</name></author>\n' +
    (body ? body + '\n' : '') +
    '</feed>\n';
}

function writeFeed(options) {
  const siteDir = options.siteDir || __dirname;
  const entries = collectFeedEntries(options);
  fs.writeFileSync(path.join(siteDir, 'feed.xml'), atomXml(entries, options.origin), 'utf8');
  console.log(`   wrote feed.xml (${entries.length} entries)`);
  return entries;
}

// IndexNow 所有权验证文件：根目录 /<key>.txt，内容就是 key 本身。
function writeIndexNowKey(siteDir = __dirname) {
  const name = `${INDEXNOW_KEY}.txt`;
  fs.writeFileSync(path.join(siteDir, name), INDEXNOW_KEY + '\n', 'utf8');
  console.log(`   wrote ${name} (IndexNow key)`);
  return name;
}

module.exports = { INDEXNOW_KEY, atomDate, atomXml, collectFeedEntries, escapeXml, writeFeed, writeIndexNowKey };
