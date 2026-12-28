'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { withSearchHead, pageName } = require('./build-head');

const page = (extra = '') => `<!DOCTYPE html><html><head><title>课程表 - AI 工程从零开始</title><meta name="description" content="A &amp; B"><link rel="canonical" href="https://aieng-zh.cn/catalog.html">${extra}</head><body></body></html>`;
const jsonLd = html => JSON.parse(/id="pageJsonLd">([\s\S]*?)<\/script>/.exec(html)[1])['@graph'];

test('导航页补齐站名、语言、图片预览许可与结构化数据，重复构建结果不变', () => {
  const html = withSearchHead(page(), 'catalog.html');
  for (const tag of ['property="og:site_name" content="AI 工程从零开始"', 'property="og:locale" content="zh_CN"', 'name="robots" content="max-image-preview:large"', 'property="og:title"', 'property="og:url"']) {
    assert.equal(html.split(tag).length, 2, tag);
  }
  const [webPage, breadcrumb] = jsonLd(html);
  assert.equal(webPage['@type'], 'CollectionPage');
  assert.equal(webPage.name, '课程表');
  assert.equal(webPage.description, 'A & B');
  assert.equal(breadcrumb.itemListElement[1].item, 'https://aieng-zh.cn/catalog.html');
  assert.equal(withSearchHead(html, 'catalog.html'), html);
  assert.equal(jsonLd(withSearchHead(html.replace('<title>课程表', '<title>课程目录'), 'catalog.html'))[0].name, '课程目录');
});

test('不覆盖已有字段，不给 noindex 页、接口模板和子目录页面生成结构化数据', () => {
  const noindex = withSearchHead(page('<meta name="robots" content="noindex,follow">'), 'highlights.html');
  assert.equal(noindex.split('name="robots"').length, 2);
  assert.match(noindex, /content="noindex,follow"/);
  for (const [html, file] of [[page('<meta name="robots" content="noindex">'), 'x.html'], [page(), 'lesson.html'], [page(), 'certification.html'], [page(), 'lessons/a/b/index.html'], [page('<script type="application/ld+json">{}</script>'), 'about.html']]) {
    assert.doesNotMatch(withSearchHead(html, file), /pageJsonLd/, file);
  }
  assert.equal(withSearchHead('<p>片段</p>'), '<p>片段</p>');
  assert.equal(pageName('路线图 · AI 工程从零开始 · 简体中文版'), '路线图');
});

test('每个页面最多一个 og:url，且与 canonical 一致', () => {
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : entry.name.endsWith('.html') ? [path.join(dir, entry.name)] : []));
  const check = (html, label) => {
    const urls = [...html.matchAll(/property="og:url" content="([^"]*)"/g)].map(match => match[1]);
    const canonical = (/<link rel="canonical" href="([^"]*)"/.exec(html) || [])[1];
    assert.ok(urls.length <= 1, `${label}: ${urls.join(' ')}`);
    if (urls.length && canonical) assert.equal(urls[0], canonical, label);
  };
  const files = fs.readdirSync(__dirname).filter(name => name.endsWith('.html')).map(name => path.join(__dirname, name)).concat(walk(path.join(__dirname, 'lessons')), walk(path.join(__dirname, 'hubs')), walk(path.join(__dirname, 'project')));
  for (const file of files) check(fs.readFileSync(file, 'utf8').split('</head>')[0], path.relative(__dirname, file));
  for (const [api, url] of [['lesson', '/lesson?path=certifications%2Faws%2Flessons%2F100-architecture-decisions'], ['certification', '/certification?id=aws-aip']]) {
    let body = '';
    const res = { setHeader() {}, end(value) { body = String(value); } };
    require(`../api/${api}`)({ method: 'GET', url, headers: { host: 'aieng-zh.cn' }, query: Object.fromEntries(new URL(url, 'https://aieng-zh.cn').searchParams) }, res);
    assert.equal(body.split('<meta property="og:url"').length, 2, api);
    check(body.split('</head>')[0], api);
  }
});

test('服务端写好标题时，浏览器脚本不改写', () => {
  assert.match(fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8'), /if \(!document\.getElementById\('lessonJsonLd'\)\) \{\s*document\.title =/);
  assert.match(fs.readFileSync(path.join(__dirname, 'certifications.js'), 'utf8'), /function renderTrackSeo\(track\) \{[^}]*certificationJsonLd'\)\) return;/);
});

test('术语中文名都含汉字', () => {
  const names = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'glossary', 'zh-names.json'), 'utf8'));
  for (const [slug, name] of Object.entries(names)) assert.ok(/[\p{Script=Han}]/u.test(name), slug);
});

test('项目页和认证课都有静态入口，且链接用规范地址', () => {
  const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
  const sitemap = read('sitemap.xml');
  const projects = read('projects.html');
  const overviews = [...sitemap.matchAll(/<loc>https:\/\/aieng-zh\.cn(\/project\/[^/<]+\/)<\/loc>/g)].map(match => match[1]);
  assert.ok(overviews.length > 0);
  for (const href of overviews) assert.ok(projects.includes(`href="${href}"`), href);
  const certifications = read('certifications.html');
  const lessons = [...sitemap.matchAll(/<loc>https:\/\/aieng-zh\.cn(\/lesson\?path=certifications%2F[^<]+)<\/loc>/g)].map(match => match[1]);
  assert.ok(lessons.length > 0);
  for (const href of lessons) assert.ok(certifications.includes(`href="${href}"`), href);
});

test('IndexNow 只提交最近更新的页面，没有更新时正常结束', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-')), 'sitemap.xml');
  const today = new Date().toISOString().slice(0, 10);
  const url = (loc, lastmod) => `<url><loc>https://aieng-zh.cn/${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  const run = (...args) => execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'indexnow-ping.mjs'), '--dry-run', '--sitemap', file, ...args], { encoding: 'utf8' });
  fs.writeFileSync(file, `<urlset>${url('old', '2020-01-01')}${url('new', today)}${url('undated')}</urlset>`);
  assert.match(run('--since-days', '2'), /共 1 个 URL[\s\S]*aieng-zh\.cn\/new/);
  assert.match(run(), /共 3 个 URL/);
  fs.writeFileSync(file, `<urlset>${url('old', '2020-01-01')}</urlset>`);
  assert.match(run('--since-days', '2'), /没有页面更新/);
});
