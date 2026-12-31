#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const rules = require('./landscape-rules.js');
const { logoProblems: imageProblems } = require('./build-landscape');
const { SITE_HEADER, breadcrumbJsonLd, longDate } = require('./build-hubs');
const { versionHtml } = require('./version-assets');
const { agentFrontMatter } = require('../lib/agent-search');

const ORIGIN = 'https://aieng-zh.cn';
const SITE_NAME = 'AI 工程从零开始';
const AUTHOR = 'Rohit Ghumare';
const REPO = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh';
const REPO_ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(REPO_ROOT, 'credits', 'programs.json');
const LOGO_DIR = path.join(__dirname, 'logos', 'credits');
const LOGO_WEB_PATH = '/logos/credits';
const HREF = '/free-credits';
const CANONICAL = `${ORIGIN}${HREF}`;
const HTML_FILE = 'hubs/index/free-credits.html';
const MARKDOWN_FILE = 'agent-pages/free-credits/index.md';
const IMAGE = `${ORIGIN}/og/page/free-credits.png`;
const TITLE = '面向开发者与创业团队的免费额度和计划';
const HEADING = '免费额度';
const DESCRIPTION = '查找云服务、AI 与开发者工具的免费额度，以及大使、合作伙伴和开源计划。每条都对照服务商自己的页面核验。';
const SUGGEST_URL = `${REPO}/issues/new?template=free-credits.yml&title=${encodeURIComponent('免费额度：')}`;
const REPORT_URL = `${REPO}/issues/new?template=free-credits-report.yml&title=${encodeURIComponent('免费额度修正：')}`;
const REPORT_ASK = '发现条目有误或已过期？';
const DATA_URL = `${REPO}/blob/main/credits/programs.json`;
const CONFIRM = '条款经常变动。申请前请到服务商页面确认金额与规则。';
const DISCLOSURE = '本页没有任何联盟或推荐链接。Logo 仅用于在条目旁标识各服务商；收录不代表服务商为本站背书，反之亦然。知道应该收录的项目吗？';
const SUBTITLE = '面向创业团队、开发者、开源维护者与研究者的免费额度、权益与计划，每条都对照服务商自己的页面核验。';
const METHOD = [
  '只收录官方条款明确写有面向软件构建者的具体权益、资格规则和申请方式的项目。',
  '我们阅读服务商自己的项目页面，按页面原文记录优惠内容、规则、申请方式与截止日期。',
  '只有页面写明“最高”时，金额才标为“最高”。页面未写明金额时，条目会如实说明。',
  '已结束或截止日期已过的项目会移到底部，并标注“已关闭”。',
];
const METHOD_DATA = '每条都标注核验日期。数据见';
const MAX_LOGO_BYTES = 20 * 1024;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRACKING_PARAM = /^(?:ref|refer|referrer|referral|ref_src|ref_id|via|aff|affiliate|aff_id|partner|promo|source|src|campaign|utm_[a-z_]+|gclid|fbclid|msclkid|mc_[a-z]+|_hs[a-z]+|igshid)$/i;
const STATUSES = ['open', 'closed', 'unclear'];
const PROGRAM_KEYS = ['slug', 'name', 'provider', 'category', 'audience', 'offer', 'summary', 'max_usd', 'access', 'eligibility', 'apply', 'deadline', 'status', 'url', 'checked_on', 'notes', 'logo'];
const REQUIRED_KEYS = PROGRAM_KEYS.filter(key => key !== 'notes');
const CATEGORIES = [
  { id: 'ai-tools', name: 'AI 与开发者工具', short: 'AI' },
  { id: 'cloud', name: '云与基础设施', short: '云服务' },
  { id: 'other-perks', name: '其他权益', short: '权益' },
  { id: 'ambassador', name: '大使计划', short: '大使' },
  { id: 'partner', name: '合作伙伴计划', short: '合作伙伴' },
  { id: 'oss', name: '开源计划', short: '开源' },
];
const AUDIENCES = [
  { id: 'startups', name: '创业团队' },
  { id: 'open-source', name: '开源维护者' },
  { id: 'researchers', name: '研究者' },
  { id: 'solo-founders', name: '独立创始人' },
  { id: 'ambassadors', name: '社区大使' },
  { id: 'partners', name: '合作伙伴' },
  { id: 'developers', name: '开发者' },
];
const SORTS = [['value', '价值'], ['name', '名称'], ['newest', '最近核验']];
const ACCESS = { direct: '直接申请', investor: '需要投资人', invite: '合作伙伴或邀请制' };
const MAX_SUMMARY = 120;
const FONT_LINK = '/fonts/fonts.css';
const THEME_SCRIPT = "(function(){var r=document.documentElement,s='';try{s=localStorage.getItem('theme')||'';}catch(_){}r.setAttribute('data-theme',s||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));function i(){var e=document.getElementById('themeIcon');if(e)e.textContent=r.getAttribute('data-theme')==='light'?'N':'D';}document.addEventListener('DOMContentLoaded',function(){i();var b=document.getElementById('themeToggle');if(b)b.addEventListener('click',function(){var n=r.getAttribute('data-theme')==='light'?'dark':'light';r.setAttribute('data-theme',n);try{localStorage.setItem('theme',n);}catch(_){}i();});});})();";
const HEAD_ASSETS = '<link rel="stylesheet" href="/style.css">\n<link rel="stylesheet" href="/hubs.css">\n<link rel="stylesheet" href="/credits.css">';
const BODY_ASSETS = '<script src="/header.js" defer></script>\n<script src="/credits.js" defer></script>';
const FOOTER_LINKS = [['/landscape', '工具全景'], ['/catalog', '课程目录'], ['/roadmap', '路线图'], ['/glossary', '术语表'], ['/about', '关于']];

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function jsonForHtml(value) {
  return JSON.stringify(value).replace(/&/g, '\\u0026').replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function repeated(values) {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

function validDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function urlProblems(value, label, { query = false } = {}) {
  const parsed = rules.parseHttps(value);
  if (!parsed) return [`${label} must be a public https:// address`];
  const problems = [];
  for (const key of parsed.searchParams.keys()) {
    if (TRACKING_PARAM.test(key)) problems.push(`${label} carries the tracking or affiliate parameter "${key}"`);
  }
  if (!query && parsed.search) problems.push(`${label} must not carry a query string`);
  if (!query && parsed.hash) problems.push(`${label} must not carry a fragment`);
  return problems;
}

function textProblems(value, label, max) {
  if (typeof value !== 'string' || !value.trim()) return [`${label} is required`];
  if (value !== value.trim()) return [`${label} has leading or trailing spaces`];
  if (value.length > max) return [`${label} must be ${max} characters or fewer`];
  return [];
}

function fieldProblems(value, label, allowed, required) {
  const problems = [];
  for (const key of Object.keys(value)) if (!allowed.includes(key)) problems.push(`${label} has unknown field "${key}"`);
  for (const key of required) if (!(key in value)) problems.push(`${label} needs "${key}"`);
  return problems;
}

function checkedOnProblems(value, label, today) {
  if (!validDate(value)) return [`${label}.checked_on must be a YYYY-MM-DD date`];
  if (value > today) return [`${label}.checked_on ${value} is in the future`];
  return [];
}

function logoProblems(logo, label, logoDir) {
  if (logo === null) return [];
  if (!isObject(logo)) return [`${label}.logo must be null or an object with file and source`];
  const problems = fieldProblems(logo, `${label}.logo`, ['file', 'source'], []);
  if (typeof logo.file !== 'string' || !/^[a-z0-9-]+\.(?:svg|png)$/.test(logo.file)) problems.push(`${label}.logo.file must be a .svg or .png file name`);
  problems.push(...urlProblems(logo.source, `${label}.logo.source`, { query: true }));
  if (problems.length) return problems;
  const file = path.join(logoDir, logo.file);
  if (!fs.existsSync(file)) return [`${label}: logo file site/logos/credits/${logo.file} is missing`];
  const bytes = fs.readFileSync(file);
  const type = logo.file.endsWith('.svg') ? 'svg' : 'png';
  const image = imageProblems(type, bytes).map(problem => `${label}: ${problem}`);
  if (bytes.length > MAX_LOGO_BYTES) image.push(`${label}: ${type.toUpperCase()} logo is larger than ${MAX_LOGO_BYTES / 1024} KB`);
  return image;
}

function programProblems(program, index, { today, logoDir }) {
  const label = program && typeof program.slug === 'string' ? `programs.${program.slug}` : `programs[${index}]`;
  if (!isObject(program)) return [`${label} must be an object`];
  const problems = fieldProblems(program, label, PROGRAM_KEYS, REQUIRED_KEYS);
  if (problems.length) return problems;
  if (typeof program.slug !== 'string' || !SLUG.test(program.slug)) problems.push(`${label}.slug must be lowercase letters, digits and hyphens`);
  problems.push(...textProblems(program.name, `${label}.name`, 80));
  problems.push(...textProblems(program.provider, `${label}.provider`, 60));
  problems.push(...textProblems(program.offer, `${label}.offer`, 500));
  problems.push(...textProblems(program.summary, `${label}.summary`, MAX_SUMMARY));
  if (program.max_usd !== null && !(Number.isInteger(program.max_usd) && program.max_usd > 0)) problems.push(`${label}.max_usd must be null or a positive whole number of US dollars`);
  if (!Object.keys(ACCESS).includes(program.access)) problems.push(`${label}.access must be one of: ${Object.keys(ACCESS).join(', ')}`);
  problems.push(...textProblems(program.apply, `${label}.apply`, 300));
  if (program.notes !== undefined) problems.push(...textProblems(program.notes, `${label}.notes`, 500));
  if (!CATEGORIES.some(category => category.id === program.category)) problems.push(`${label}.category must be one of: ${CATEGORIES.map(category => category.id).join(', ')}`);
  if (!Array.isArray(program.audience) || !program.audience.length) problems.push(`${label}.audience must list at least one audience`);
  else {
    for (const audience of program.audience) if (!AUDIENCES.some(item => item.id === audience)) problems.push(`${label}.audience "${audience}" must be one of: ${AUDIENCES.map(item => item.id).join(', ')}`);
    if (new Set(program.audience).size !== program.audience.length) problems.push(`${label}.audience lists an audience twice`);
  }
  if (!Array.isArray(program.eligibility) || !program.eligibility.length) problems.push(`${label}.eligibility must list at least one rule`);
  else program.eligibility.forEach((item, at) => problems.push(...textProblems(item, `${label}.eligibility[${at}]`, 240)));
  if (program.deadline !== null && !validDate(program.deadline)) problems.push(`${label}.deadline must be null or a YYYY-MM-DD date`);
  if (!STATUSES.includes(program.status)) problems.push(`${label}.status must be one of: ${STATUSES.join(', ')}`);
  problems.push(...urlProblems(program.url, `${label}.url`));
  problems.push(...checkedOnProblems(program.checked_on, label, today));
  problems.push(...logoProblems(program.logo, label, logoDir));
  return problems;
}

function validateCredits(data, { today = todayIso(), logoDir = LOGO_DIR } = {}) {
  if (!isObject(data)) return ['programs.json must hold an object'];
  const problems = fieldProblems(data, 'programs.json', ['programs'], []);
  if (!Array.isArray(data.programs) || !data.programs.length) return problems.concat('programs.json needs a nonempty "programs" list');
  data.programs.forEach((program, index) => problems.push(...programProblems(program, index, { today, logoDir })));
  for (const slug of repeated(data.programs.map(program => program && program.slug))) problems.push(`programs: slug "${slug}" is listed twice`);
  for (const url of repeated(data.programs.map(program => program && program.url))) problems.push(`programs: ${url} is listed twice`);
  const used = new Set(data.programs.map(program => program && program.logo && program.logo.file).filter(Boolean));
  if (fs.existsSync(logoDir)) {
    for (const file of fs.readdirSync(logoDir)) {
      if (!file.startsWith('.') && !used.has(file)) problems.push(`site/logos/credits/${file}: no program uses this logo`);
    }
  }
  return problems;
}

function loadCredits(file = DATA_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function effectiveStatus(program, today) {
  if (program.status === 'closed') return { closed: true, label: '已关闭', tone: 'closed' };
  if (program.deadline && program.deadline < today) return { closed: true, label: '已过截止日期', tone: 'closed' };
  if (program.status === 'unclear') return { closed: false, label: '状态未确认', tone: 'unclear' };
  if (program.deadline) return { closed: false, label: `开放至 ${longDate(program.deadline)}`, tone: 'deadline' };
  return { closed: false, label: '开放中', tone: 'open' };
}

function byName(a, b) {
  return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
}

function arrange(data, today) {
  const programs = data.programs.map(program => ({ ...program, state: effectiveStatus(program, today) })).sort(byValue);
  const open = programs.filter(program => !program.state.closed);
  const closed = programs.filter(program => program.state.closed);
  const dates = data.programs.map(program => program.checked_on).sort();
  const confirmed = open.filter(program => !unconfirmed(program));
  const total = confirmed.reduce((sum, program) => sum + (program.max_usd || 0), 0);
  const top = confirmed.reduce((best, program) => Math.max(best, program.max_usd || 0), 0);
  const counted = confirmed.filter(program => program.max_usd).length;
  const direct = open.filter(program => program.access === 'direct').length;
  const newest = dates[dates.length - 1];
  const lapsed = data.programs.filter(program => program.deadline && program.deadline < today).map(program => dayAfter(program.deadline));
  const modified = lapsed.concat(newest).filter(date => date <= today).sort().pop() || newest;
  return { programs: open.concat(closed), open, closed, total, top, counted, direct, oldest: dates[0], newest, modified };
}

function dayAfter(date) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

function byValue(a, b) {
  return ((b.max_usd || 0) - (a.max_usd || 0)) || byName(a, b);
}

function money(value) {
  const short = (amount, unit) => `$${Number.isInteger(amount) ? amount : amount.toFixed(1).replace(/\.0$/, '')}${unit}`;
  if (value >= 1e6) return short(Math.round(value / 1e5) / 10, 'M');
  if (value >= 1e3) return short(Math.round(value / 100) / 10, 'K');
  return `$${value}`;
}

function audienceNames(ids) {
  return AUDIENCES.filter(audience => ids.includes(audience.id)).map(audience => audience.name);
}

function categoryName(id) {
  return CATEGORIES.find(category => category.id === id).name;
}

function checkedText(view) {
  return view.oldest === view.newest ? `最近核验于 ${longDate(view.newest)}` : `核验日期为 ${longDate(view.oldest)} 至 ${longDate(view.newest)}`;
}

function captionText(view) {
  return `免费额度，覆盖 ${view.programs.length} 个项目`;
}

function basisText(view) {
  return `${view.counted} 个已确认且写明金额的项目的标称上限之和，免费套餐时长按服务商自己的定价计入，并非任何一家公司能拿到的金额 · ${checkedText(view)}`;
}

function monogram(provider) {
  const words = provider.replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
}

function logoHtml(program) {
  if (!program.logo) return `<span class="cr-logo cr-mono" aria-hidden="true">${escapeHtml(monogram(program.provider))}</span>`;
  return `<img class="cr-logo" src="${LOGO_WEB_PATH}/${escapeHtml(program.logo.file)}" alt="" width="32" height="32" loading="lazy" decoding="async">`;
}

function deadlineText(program) {
  return program.deadline ? longDate(program.deadline) : '页面未说明';
}

function accessText(program) {
  return program.state.closed ? program.state.label : ACCESS[program.access];
}

function unconfirmed(program) {
  return program.state.tone === 'unclear';
}

function valueText(program) {
  return program.max_usd ? money(program.max_usd) : '未说明';
}

function detailHtml(program) {
  const facts = [
    ['优惠内容', escapeHtml(program.offer)],
    ['申请资格', `<ul>${program.eligibility.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`],
    ['适用对象', escapeHtml(audienceNames(program.audience).join('、'))],
    ['如何申请', escapeHtml(program.apply)],
    ['截止日期', program.deadline ? `<time datetime="${program.deadline}">${longDate(program.deadline)}</time>` : escapeHtml(deadlineText(program))],
    ['状态', escapeHtml(program.state.label)],
  ].concat(program.notes ? [['备注', escapeHtml(program.notes)]] : []);
  return `<tr class="cr-detail" id="detail-${program.slug}"><td colspan="4"><div class="cr-detail-in">`
    + `<dl class="cr-facts">${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>`
    + `<div class="cr-detail-foot"><p class="cr-checked">核验于 <time datetime="${program.checked_on}">${longDate(program.checked_on)}</time></p>`
    + `<p><a class="cr-apply" href="${escapeHtml(program.url)}" target="_blank" rel="noopener">到 ${escapeHtml(program.provider)} 申请<span class="sr-only cr-sr">（在新标签页打开）</span></a></p></div>`
    + `</div></td></tr>`;
}

function rowHtml(program) {
  const access = program.state.closed ? 'closed' : program.access;
  return `<tbody class="cr-item" id="program-${program.slug}" data-name="${escapeHtml(program.name.toLowerCase())}" data-category="${program.category}" data-category-name="${escapeHtml(categoryName(program.category))}" data-audience="${program.audience.join(' ')}" data-access="${access}" data-value="${program.max_usd || 0}" data-checked="${program.checked_on}"${program.state.closed ? ' data-closed' : ''}>`
    + `<tr class="cr-row"><th scope="row" class="cr-co"><div class="cr-co-in">${logoHtml(program)}<span class="cr-names"><span class="cr-provider">${escapeHtml(program.provider)}</span> <span class="cr-program">${escapeHtml(program.name)}</span></span>`
    + `<button type="button" class="cr-toggle" aria-expanded="false" aria-controls="detail-${program.slug}" hidden><span class="sr-only cr-sr">${escapeHtml(program.name)} 的详情</span></button></div></th>`
    + `<td class="cr-offer">${escapeHtml(program.summary)}</td>`
    + `<td class="cr-access"><span class="cr-access-${access}">${escapeHtml(accessText(program))}</span>${unconfirmed(program) ? ' <span class="cr-unconfirmed">状态未确认</span>' : ''}</td>`
    + `<td class="cr-num${program.max_usd ? '' : ' cr-none'}">${valueText(program)}</td></tr>`
    + detailHtml(program)
    + `</tbody>`;
}

function chipsHtml(view) {
  const count = id => view.programs.filter(program => program.category === id || (id === 'oss' && program.audience.includes('open-source'))).length;
  const chip = (id, label, total, pressed) => `<button type="button" class="cr-chip" data-category="${id}" aria-pressed="${pressed}">${escapeHtml(label)} <span class="cr-chip-count">${total}</span></button>`;
  return `<div class="cr-chips" role="group" aria-label="分类">${chip('', '全部', view.programs.length, true)}`
    + CATEGORIES.filter(category => count(category.id)).map(category => chip(category.id, category.short, count(category.id), false)).join('') + `</div>`;
}

function toolsHtml(view) {
  return `<div class="cr-tools" id="creditsTools" role="search" aria-label="筛选项目" hidden>`
    + `<div class="cr-search"><label for="creditsSearch" class="sr-only cr-sr">搜索项目</label><input id="creditsSearch" type="search" autocomplete="off" placeholder="搜索项目"><kbd aria-hidden="true">/</kbd></div>`
    + `<button type="button" class="cr-chip cr-direct" id="creditsDirect" aria-pressed="false">无需投资人</button>`
    + chipsHtml(view)
    + `<div class="cr-sort"><label class="sr-only cr-sr" for="creditsSort">项目排序</label><select id="creditsSort">${SORTS.map(([value, label]) => `<option value="${value}">排序：${label}</option>`).join('')}</select></div>`
    + `</div><p class="cr-count" id="creditsCount" role="status" aria-live="polite"></p>`;
}

function tableHtml(view) {
  return `<table class="cr-table" id="creditsTable"><caption class="sr-only cr-sr">面向构建者的免费额度与计划</caption>`
    + `<thead><tr><th scope="col">公司</th><th scope="col">优惠内容</th><th scope="col">申请途径</th><th scope="col" class="cr-num">最高额度</th></tr></thead>`
    + view.programs.map(rowHtml).join('')
    + `<tbody class="cr-empty" id="creditsEmpty" data-markdown-ignore hidden><tr><td colspan="4">没有符合当前筛选条件的项目。</td></tr></tbody></table>`;
}

function notesHtml() {
  return `<section class="cr-notes" aria-labelledby="about-this-list"><h2 id="about-this-list">关于本目录</h2><p>${CONFIRM}</p>`
    + `<ul>${METHOD.map(item => `<li>${item}</li>`).join('')}<li>${METHOD_DATA} <a href="${DATA_URL}" target="_blank" rel="noopener">credits/programs.json</a>。</li></ul>`
    + `<p>${DISCLOSURE} <a href="${escapeHtml(SUGGEST_URL)}" target="_blank" rel="noopener">在 GitHub 上推荐项目</a>。${REPORT_ASK} <a href="${escapeHtml(REPORT_URL)}" target="_blank" rel="noopener">在 GitHub 上报告问题</a>。</p></section>`;
}

function footer() {
  const links = FOOTER_LINKS.map(([href, label]) => `<a href="${href}">${escapeHtml(label)}</a>`).join('');
  return `<footer class="site-footer"><div class="container"><div class="footer-inner"><p>${SITE_NAME} · 开源 · 永久免费</p><nav class="footer-links" aria-label="站点导航">${links}<a href="${REPO}" target="_blank" rel="noopener">GitHub</a></nav></div></div></footer>`;
}

function breadcrumbHtml(items) {
  return `<nav class="hub-breadcrumb" aria-label="面包屑导航"><ol>${items.map((item, index) => (index === items.length - 1
    ? `<li><span aria-current="page">${escapeHtml(item.name)}</span></li>`
    : `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a></li>`)).join('')}</ol></nav>`;
}

function jsonLd(view, crumbs) {
  const url = CANONICAL;
  return [
    {
      '@type': 'CollectionPage',
      '@id': `${url}#page`,
      name: TITLE,
      description: DESCRIPTION,
      url,
      inLanguage: 'zh-CN',
      dateModified: view.modified,
      isAccessibleForFree: true,
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${ORIGIN}/` },
      mainEntity: {
        '@type': 'ItemList',
        name: HEADING,
        numberOfItems: view.programs.length,
        itemListElement: view.programs.map((program, index) => ({ '@type': 'ListItem', position: index + 1, name: `${program.name} (${program.provider})`, url: program.url })),
      },
    },
    { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd(crumbs) },
  ];
}

function pageHtml(data, { today, assets }) {
  const view = arrange(data, today);
  const crumbs = [{ name: '首页', href: '/' }, { name: '免费额度', href: HREF }];
  const main = `<main id="main" class="hub-page cr-page"><div class="container cr-wrap">${breadcrumbHtml(crumbs)}`
    + `<header class="cr-head"><h1>${HEADING}</h1><p class="cr-sub">${SUBTITLE}</p>`
    + `<div class="cr-hero"><div class="cr-stat"><p class="cr-total">${money(view.total)}</p><p class="cr-caption">${escapeHtml(captionText(view))}</p><p class="cr-basis">${escapeHtml(basisText(view))}</p></div>`
    + `<div class="cr-side"><ul class="cr-figures"><li><strong>${view.programs.length}</strong> 个项目</li><li><strong>${view.direct}</strong> 个可直接申请</li><li>最高优惠 <strong>${money(view.top)}</strong></li></ul>`
    + `<div class="cr-actions"><a class="cr-suggest" href="${escapeHtml(SUGGEST_URL)}" target="_blank" rel="noopener">推荐项目<span class="sr-only cr-sr">（在 GitHub 上打开，新标签页）</span></a>`
    + `<a class="cr-report" href="${escapeHtml(REPORT_URL)}" target="_blank" rel="noopener">报告问题<span class="sr-only cr-sr">（在 GitHub 上打开，新标签页）</span></a></div></div></div></header>`
    + toolsHtml(view)
    + tableHtml(view)
    + notesHtml()
    + `</div></main>`;
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<base href="/">
<title>${escapeHtml(TITLE)}</title>
<meta name="description" content="${escapeHtml(DESCRIPTION)}">
<meta name="author" content="${AUTHOR}">
<link rel="canonical" href="${CANONICAL}">
<meta property="og:title" content="${escapeHtml(TITLE)}">
<meta property="og:description" content="${escapeHtml(DESCRIPTION)}">
<meta property="og:image" content="${IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE_NAME}">
<meta property="og:url" content="${CANONICAL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(TITLE)}">
<meta name="twitter:description" content="${escapeHtml(DESCRIPTION)}">
<meta name="twitter:image" content="${IMAGE}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link href="${FONT_LINK}" rel="stylesheet">
${assets.head}
<script>${THEME_SCRIPT}</script>
<script type="application/ld+json">${jsonForHtml({ '@context': 'https://schema.org', '@graph': jsonLd(view, crumbs) })}</script>
</head>
<body>
<a href="${HREF}#main" class="skip-link">跳转到正文</a>
${SITE_HEADER}
${main}
${footer()}
${assets.body}
<script defer src="https://va.vercel-scripts.com/v1/script.js"></script>
</body>
</html>
`;
}

function cell(value) {
  return String(value).replace(/\s*[\r\n]+\s*/g, ' ').replace(/\|/g, '\\|');
}

function markdownUrl(url) {
  return new URL(url).href.replace(/\(/g, '%28').replace(/\)/g, '%29');
}

function programMarkdown(program) {
  const lines = [`### ${program.provider}：${program.name}`, '',
    `- 优惠内容：${program.offer}`,
    '- 申请资格：',
    ...program.eligibility.map(item => `  - ${item}`),
    `- 适用对象：${audienceNames(program.audience).join('、')}`,
    `- 如何申请：${program.apply}`,
    `- 截止日期：${deadlineText(program)}`,
    `- 状态：${program.state.label}`];
  if (program.notes) lines.push(`- 备注：${program.notes}`);
  lines.push(`- 核验日期：${longDate(program.checked_on)}`, `- [到 ${program.provider} 申请](${markdownUrl(program.url)})`);
  return lines.join('\n');
}

function pageMarkdown(data, { today }) {
  const view = arrange(data, today);
  const lines = [`${agentFrontMatter()}# ${HEADING}`, '', `规范页面：${CANONICAL}`, `最近核验：${view.newest}`, '',
    SUBTITLE, '',
    `**${money(view.total)}** ${captionText(view)}。${basisText(view)}。`, '',
    `${view.programs.length} 个项目 · ${view.direct} 个可直接申请 · 最高优惠 ${money(view.top)} · [在 GitHub 上推荐项目](${SUGGEST_URL}) · [在 GitHub 上报告问题](${REPORT_URL})`, '',
    '| 公司 | 优惠内容 | 申请途径 | 最高额度 |', '| --- | --- | --- | --- |',
    ...view.programs.map(program => `| **${cell(program.provider)}** ${cell(program.name)} | ${cell(program.summary)} | ${cell(accessText(program))}${unconfirmed(program) ? '（状态未确认）' : ''} | ${valueText(program)} |`),
    '', '## 详情'];
  for (const program of view.programs) lines.push('', programMarkdown(program));
  lines.push('', '## 关于本目录', '', CONFIRM, '',
    ...METHOD.map(item => `- ${item}`),
    `- ${METHOD_DATA} [credits/programs.json](${DATA_URL})。`, '',
    `${DISCLOSURE} [在 GitHub 上推荐项目](${SUGGEST_URL})。${REPORT_ASK} [在 GitHub 上报告问题](${REPORT_URL})。`);
  lines.push('', `[工具全景](${ORIGIN}/landscape) | [课程目录](${ORIGIN}/catalog) | [课程索引](${ORIGIN}/llms.txt)`, '');
  return lines.join('\n');
}

function buildCredits({ data = loadCredits(), siteDir = __dirname, version = true, today = todayIso(), logoDir = LOGO_DIR } = {}) {
  const problems = validateCredits(data, { today, logoDir });
  if (problems.length) throw new Error(`credits/programs.json has problems:\n  ${problems.join('\n  ')}`);
  const assets = version ? { head: versionHtml(HEAD_ASSETS, siteDir), body: versionHtml(BODY_ASSETS, siteDir) } : { head: HEAD_ASSETS, body: BODY_ASSETS };
  const view = arrange(data, today);
  const files = new Map([[HTML_FILE, pageHtml(data, { today, assets })], [MARKDOWN_FILE, pageMarkdown(data, { today })]]);
  return { files, page: { href: HREF, lastmod: view.modified, count: view.programs.length, open: view.open.length }, view };
}

function writeCredits(options = {}) {
  const siteDir = options.siteDir || __dirname;
  const built = buildCredits(options);
  for (const [file, body] of built.files) {
    fs.mkdirSync(path.dirname(path.join(siteDir, file)), { recursive: true });
    fs.writeFileSync(path.join(siteDir, file), body, 'utf8');
  }
  return built;
}

function syncMenuTotal(view = arrange(loadCredits(), todayIso()), siteDir = __dirname) {
  const total = money(view.total);
  const file = path.join(siteDir, 'header.js');
  if (!fs.existsSync(file)) return total;
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/var FREE_CREDITS_TOTAL = '[^']*';/, `var FREE_CREDITS_TOTAL = '${total}';`);
  if (after !== before) fs.writeFileSync(file, after, 'utf8');
  return total;
}

function main(argv) {
  if (argv.includes('--check')) {
    const problems = validateCredits(loadCredits());
    for (const problem of problems) console.error(`  ${problem}`);
    console.log(problems.length ? `credits/programs.json: ${problems.length} problems` : 'credits/programs.json: ok');
    return problems.length ? 1 : 0;
  }
  const built = writeCredits();
  console.log(`Wrote ${HTML_FILE} and ${MARKDOWN_FILE} with ${built.page.count} programs`);
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { syncMenuTotal, CATEGORIES, AUDIENCES, ACCESS, HREF, HTML_FILE, MARKDOWN_FILE, LOGO_DIR, validateCredits, loadCredits, effectiveStatus, money, buildCredits, writeCredits, pageHtml, pageMarkdown };
