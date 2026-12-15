const assert = require('node:assert/strict');
const test = require('node:test');
const { parseMd } = require('./lesson-markdown.js');

function renderInline(markdown) {
  const html = parseMd(markdown);
  assert.match(html, /^<p>.*<\/p>$/);
  return html.slice(3, -4);
}

test('inline links keep balanced parentheses in URL destinations', () => {
  const html = renderInline(
    '[Goal-Directed Requirements Acquisition](https://doi.org/10.1016/0167-6423(93)90021-G)'
  );

  assert.match(html, /href="https:\/\/doi\.org\/10\.1016\/0167-6423\(93\)90021-G"/);
  assert.match(html, />Goal-Directed Requirements Acquisition<\/a>$/);
  assert.doesNotMatch(html, /90021-G<\/a>/);
});

test('ordinary inline links still render as external links', () => {
  const html = renderInline('[Example](https://example.com/path)');

  assert.equal(
    html,
    '<a href="https://example.com/path" target="_blank" rel="noopener">Example</a>'
  );
});

test('a closing bracket in preceding text does not become part of the link label', () => {
  const html = renderInline('[draft] See [Example](https://example.com)');

  assert.equal(
    html,
    '[draft] See <a href="https://example.com" target="_blank" rel="noopener">Example</a>'
  );
});

test('escaped parentheses in a destination are unescaped in the rendered URL', () => {
  const html = renderInline('[Example](https://example.com/foo\\(bar\\))');

  assert.equal(
    html,
    '<a href="https://example.com/foo(bar)" target="_blank" rel="noopener">Example</a>'
  );
});

test('an escaped closing bracket stays inside the link label', () => {
  const html = renderInline('[a\\]b](https://example.com)');

  assert.equal(
    html,
    '<a href="https://example.com" target="_blank" rel="noopener">a]b</a>'
  );
});

test('an escaped opening bracket does not start an inline link', () => {
  const html = renderInline('\\[Example](https://example.com)');

  assert.equal(html, '[Example](https://example.com)');
});

test('intro metadata accepts both colon placements and stops at the first section', () => {
  const html = parseMd([
    '# 课程', '', '> 引言', '', '**类型：** 实验', '**语言**: Python, Go',
    '**时间:** 约 25 分钟', '', '## 核心概念', '', '**输入：** 向量'
  ].join('\n'));
  assert.equal((html.match(/class="lesson-meta-tag"/g) || []).length, 3);
  assert.match(html, /<strong>类型：<\/strong> 实验/);
  assert.match(html, /<strong>语言：<\/strong> Python, Go/);
  assert.match(html, /<p[^>]*><strong>输入：<\/strong> 向量<\/p>/);
});

test('cloud exercises link to their localised outputs, and PMLE returns to its release capstone', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const blob = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/';
  for (const [provider, pattern, count] of [['aws', /^1(?:5\d|6[0-7])-/, 18], ['google', /^8[0-7]-/, 8]]) {
    const base = 'certifications/' + provider + '/lessons/';
    const lessons = fs.readdirSync(path.join(__dirname, '..', base)).filter(slug => pattern.test(slug));
    assert.equal(lessons.length, count);
    for (const slug of lessons) {
      const markdown = fs.readFileSync(path.join(__dirname, '..', base, slug, 'docs/zh.md'), 'utf8');
      const html = parseMd(markdown);
      assert.ok(html.includes('href="' + blob + base + slug + '/outputs/'), slug);
      if (provider === 'google' && !slug.startsWith('87-')) {
        assert.ok(html.includes('href="https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F87-ml-release-capstone&amp;track=google-pmle"'), slug);
      }
    }
  }
});
