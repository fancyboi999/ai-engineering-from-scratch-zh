'use strict';

// 全站 <head> 的搜索与分享字段：站名、语言、大图预览许可，以及导航页的结构化数据。
// 各页面由十来个构建器和手写模板产生，逐个补容易漏；在构建末尾统一补齐，已有的字段不覆盖。
// lesson.html 与 certification.html 是接口模板，站名等通用字段在这里写进模板，
// 每课、每条路线自己的结构化数据由 api/ 生成。

const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://aieng-zh.cn';
const SITE_NAME = 'AI 工程从零开始';
// 这些页面列出一组课程、项目、手册或技能；其余导航页按普通网页标注。
const COLLECTIONS = new Set(['catalog.html', 'certifications.html', 'learning-paths.html', 'manuals.html', 'projects.html', 'skills.html']);
const TEMPLATES = new Set(['lesson.html', 'certification.html', 'project.html', 'assessment.html']);
const JSON_LD_ID = 'pageJsonLd';

const escapeAttribute = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unescapeText = value => String(value || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();

function headOf(html) {
  const end = html.search(/<\/head>/i);
  return end < 0 ? null : { head: html.slice(0, end), rest: html.slice(end) };
}

function pageFacts(head) {
  const first = pattern => unescapeText((pattern.exec(head) || [])[1]);
  return {
    title: first(/<title>([^<]*)<\/title>/i),
    description: first(/<meta name="description" content="([^"]*)"/i),
    canonical: first(/<link rel="canonical" href="([^"]*)"/i),
  };
}

// 标题去掉站名后缀，剩下页面自己的名字，用在面包屑和结构化数据里。
function pageName(title) {
  return title.replace(/\s*(?: - |·|\|)\s*AI 工程从零开始.*$/, '').trim() || title;
}

function pageJsonLd(file, { title, description, canonical }) {
  const name = pageName(title);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': COLLECTIONS.has(file) ? 'CollectionPage' : 'WebPage',
        '@id': canonical,
        url: canonical,
        name,
        description,
        inLanguage: 'zh-CN',
        isAccessibleForFree: true,
        isPartOf: { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, name: SITE_NAME, url: ORIGIN },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name, item: canonical },
        ],
      },
    ],
  };
  return `<script type="application/ld+json" id="${JSON_LD_ID}">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`;
}

function withSearchHead(html, file = '') {
  const parts = headOf(html);
  if (!parts) return html;
  let { head } = parts;
  const facts = pageFacts(head);
  const add = tag => { head = `${head.trimEnd()}\n  ${tag}\n`; };
  const noindex = /<meta name="robots"[^>]*noindex/i.test(head);

  if (!/property="og:site_name"/.test(head)) add(`<meta property="og:site_name" content="${SITE_NAME}">`);
  if (!/property="og:locale"/.test(head)) add('<meta property="og:locale" content="zh_CN">');
  if (!/<meta name="robots"/i.test(head)) add('<meta name="robots" content="max-image-preview:large">');
  // 接口模板的标题、og:url 等由 api/ 和预渲染按每课每路线写入，这里补会多出一份指向模板地址的标签。
  if (noindex || TEMPLATES.has(file) || !facts.canonical || !facts.title) return head + parts.rest;

  if (!/property="og:title"/.test(head)) add(`<meta property="og:title" content="${escapeAttribute(facts.title)}">`);
  if (facts.description && !/property="og:description"/.test(head)) add(`<meta property="og:description" content="${escapeAttribute(facts.description)}">`);
  if (!/property="og:url"/.test(head)) add(`<meta property="og:url" content="${escapeAttribute(facts.canonical)}">`);
  if (!/property="og:type"/.test(head)) add('<meta property="og:type" content="website">');

  // 根目录的导航页才由这里生成；其他页面的结构化数据由各自构建器负责。
  if (file.includes('/')) return head + parts.rest;
  const own = new RegExp(`<script type="application/ld\\+json" id="${JSON_LD_ID}">[\\s\\S]*?</script>`);
  const jsonLd = pageJsonLd(file, facts);
  if (own.test(head)) head = head.replace(own, () => jsonLd);
  else if (!/application\/ld\+json/.test(html)) add(jsonLd);
  return head + parts.rest;
}

function injectSearchHead(siteDir, files) {
  let changed = 0;
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const output = withSearchHead(source, path.relative(siteDir, file).split(path.sep).join('/'));
    if (output !== source) { fs.writeFileSync(file, output); changed += 1; }
  }
  return changed;
}

module.exports = { SITE_NAME, pageName, withSearchHead, injectSearchHead };
