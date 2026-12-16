'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeHeaderNavigation } = require('./site-navigation');

test('rebuilding a utility page preserves theme ownership and narration opt-out', () => {
  const source = '<head></head><link href="/style.css" rel="stylesheet"><header class="site-header"><div class="header-inner"><a class="logo" href="/">Old</a><nav class="header-nav"><a href="/catalog.html" aria-current="page">课程表</a></nav></div></header><body></body>';
  const first = normalizeHeaderNavigation(source);
  assert.match(first, /data-header-theme-owner="header"/);
  assert.match(first, /data-header-narration="off"/);
  assert.match(first, /<link rel="stylesheet" href="\/fonts\/fonts\.css">/);
  const legacy = normalizeHeaderNavigation(source.replace('<head>', '<head><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=VT323&display=swap" rel="stylesheet">'));
  assert.doesNotMatch(legacy, /fonts\.(?:googleapis|gstatic)\.com/);
  assert.equal((legacy.match(/\/fonts\/fonts\.css/g) || []).length, 1);
  assert.match(first, /id="header-theme-bootstrap"/);
  assert.match(first, /href="\/catalog.html"[^>]*aria-current="page"/);
  assert.equal(normalizeHeaderNavigation(first), first);
  assert.equal((first.match(/src="\/header.js/g) || []).length, 1);
});

test('rebuilding a reader preserves its page theme handler and relative asset root', () => {
  const source = '<link href="../style.css" rel="stylesheet"><header class="site-header"><nav class="header-nav"></nav><button id="themeToggle"></button></header><body></body>';
  const result = normalizeHeaderNavigation(source);
  assert.match(result, /data-header-theme-owner="page"/);
  assert.match(result, /data-header-narration="auto"/);
  assert.match(result, /href="..\/index.html"/);
  assert.match(result, /src="..\/header.js/);
  assert.equal(normalizeHeaderNavigation(result), result);
});


test('the shared navigation exposes highlights and interviews on nested reader pages', () => {
  const { NAVIGATION, renderNavigation } = require('./site-navigation');
  const html = renderNavigation('/');
  assert.match(html, /href="\/highlights.html" data-header-page="highlights">我的高亮<\/a>/);
  assert.match(html, /href="\/interviews" data-header-page="interviews" data-header-priority>面试题库<\/a>/);
  assert.deepEqual(
    NAVIGATION.filter(item => item.priority).map(item => item.label),
    ['课程表', '学习路径', '实战项目', '编程练习', '面试题库']
  );
});

test('the shared menu lists learning tools first, then practice and references, then site information', () => {
  const { NAVIGATION } = require('./site-navigation');
  assert.deepEqual(NAVIGATION.map(item => item.label), [
    '学习方法', 'Agent 技能', '课程表', '学习路径', '课程目录', '路线图',
    '实战项目', '编程练习', '面试题库', '技术手册', '速查表', 'Agent 内部机制', '我的高亮', '术语表', '工具全景', '免费额度',
    '认证', '关于',
  ]);
  assert.ok(!NAVIGATION.some(item => /whats-new/.test(item.href)), 'the Chinese site publishes no release feed');
});
