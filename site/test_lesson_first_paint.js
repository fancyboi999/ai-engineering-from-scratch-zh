'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { parseMd, lessonLocationHtml, lessonVideoHtml, withLessonActionPanel } = require('./md-render');

const PANEL = '<aside id="lessonActionPanel"';

test('lesson facts share one row and the action panel follows them once', () => {
  const html = withLessonActionPanel(parseMd('# 标题\n\n> 一句话\n\n**类型：** Build\n**语言：** Python\n\n正文第一段。\n\n## 小节\n'));
  assert.equal((html.match(/lesson-meta-tag/g) || []).length, 2);
  assert.match(html, /<div class="lesson-meta"><div class="lesson-meta-tag">.*?<\/div><div class="lesson-meta-tag">.*?<\/div><\/div><aside id="lessonActionPanel"/);
  assert.equal(html.split(PANEL).length, 2);
  assert.ok(html.indexOf('</blockquote>') < html.indexOf(PANEL) && html.indexOf(PANEL) < html.indexOf('正文第一段'));
});

test('a lesson without facts gets no empty row and keeps the panel under the title', () => {
  const html = withLessonActionPanel(parseMd('# 标题\n\n正文第一段。\n'));
  assert.doesNotMatch(html, /lesson-meta/);
  assert.match(html, /<\/h1><aside id="lessonActionPanel"/);
});

test('lessons without a video or sections reserve no space for them', () => {
  assert.equal(lessonVideoHtml(null), '');
  assert.equal(lessonVideoHtml({ bilibili: 'BV1' }), '');
  assert.equal(lessonLocationHtml(null, false), '');
  assert.doesNotMatch(lessonLocationHtml({ id: 1, name: '数学' }, false), /lesson-jump/);
  assert.doesNotMatch(lessonVideoHtml({ r2: 'https://example.test/a.mp4' }), /lesson-video-src-btn/);
});

test('first paint controls stay disabled until the reader binds them, and text is escaped', () => {
  const video = lessonVideoHtml({ r2: 'https://example.test/a.mp4?x="><script>', bilibili: 'BV1' });
  assert.match(video, /class="lesson-video-body open"[^>]*><video controls preload="none"/);
  assert.doesNotMatch(video, /<script>/);
  const location = lessonLocationHtml({ id: 3, name: 'A & <b>' }, true);
  assert.match(location, /href="\/catalog\.html\?phase=3">阶段 03 \/ A &amp; &lt;b&gt;</);
  for (const html of [video, location, withLessonActionPanel('<h1>t</h1>')]) {
    for (const [button] of html.matchAll(/<(?:button|select)\b[^>]*>/g)) assert.match(button, / (?:disabled|hidden)>/, button);
  }
});

test('the video bar nests no buttons, so Enter on a source switches it', () => {
  const video = lessonVideoHtml({ r2: 'https://example.test/a.mp4', bilibili: 'BV1' });
  assert.doesNotMatch(video, /role="button"|tabindex/);
  assert.match(video, /id="lvToggle" aria-label="收起视频讲解" aria-expanded="true" aria-controls="lvBody"/);
  const lesson = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.doesNotMatch(lesson, /header\.addEventListener\('keydown'/);
});

test('the reader reuses the shared templates instead of its own copies', () => {
  const lesson = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  for (const name of ['lessonLocationHtml', 'lessonVideoHtml', 'withLessonActionPanel']) assert.ok(lesson.includes('MDRender.' + name + '('), name);
  assert.doesNotMatch(lesson, /视频讲解<|把这节课落实成行动|aria-label="跳转到章节"/);
});
