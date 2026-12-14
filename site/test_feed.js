'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const feed = require('./build-feed');

const ORIGIN = 'https://aieng-zh.cn';
const lessonPath = url => {
  const m = String(url || '').match(/(phases\/[^/]+\/[^/]+)\/?$/);
  return m ? m[1] : null;
};
const lessonHref = rel => '/lessons/' + rel.replace(/^phases\//, '') + '/';

function sample() {
  return feed.collectFeedEntries({
    origin: ORIGIN,
    lessonPath,
    lessonHref,
    phases: [{
      id: 0,
      name: '起步与工具',
      lessons: [
        { name: '开发环境', url: 'https://github.com/x/y/tree/main/phases/00-setup/01-env', summary: '装好工具链 <&> 开始' },
        { name: '无日期课', url: 'https://github.com/x/y/tree/main/phases/00-setup/02-nodate' },
      ],
    }],
    lessonManifest: {
      lessons: {
        'phases/00-setup/01-env': { dateModified: '2026-12-10' },
        'phases/00-setup/02-nodate': {},
      },
    },
    hubs: {
      comparePages: [{
        href: '/compare/a-vs-b', lastmod: '2026-12-12', type: 'comparison',
        entry: { data: { title: 'A vs B', description: '对比说明' } },
      }],
      credits: { href: '/free-credits', lastmod: '2026-12-11', count: 285 },
    },
  });
}

test('feed 条目汇总：只收有日期的内容，按日期倒序，含入口页', () => {
  const entries = sample();
  assert.deepEqual(entries.map(e => e.title), ['A vs B', '学习路径', '课程表', '免费额度目录', '开发环境']);
  assert.equal(entries.at(-1).link, `${ORIGIN}/lessons/00-setup/01-env/`);
  assert.ok(entries.every(e => e.link.startsWith(ORIGIN)));
});

test('Atom XML：转义、self 链接与 updated 齐全', () => {
  const xml = feed.atomXml(sample(), ORIGIN);
  assert.match(xml, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom" xml:lang="zh-CN">/);
  assert.match(xml, new RegExp(`<link href="${ORIGIN}/feed\\.xml" rel="self"`));
  assert.match(xml, /<updated>2026-12-12T00:00:00Z<\/updated>/);
  assert.match(xml, /装好工具链 &lt;&amp;&gt; 开始/);
  assert.doesNotMatch(xml, /无日期课/);
});

test('writeFeed 与 writeIndexNowKey 写到指定目录', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feed-'));
  const entries = feed.writeFeed({
    siteDir: dir, origin: ORIGIN, lessonPath, lessonHref,
    phases: [], hubs: {}, lessonManifest: null,
  });
  assert.equal(entries.length, 0);
  assert.match(fs.readFileSync(path.join(dir, 'feed.xml'), 'utf8'), /<feed /);
  const name = feed.writeIndexNowKey(dir);
  assert.equal(name, `${feed.INDEXNOW_KEY}.txt`);
  assert.equal(fs.readFileSync(path.join(dir, name), 'utf8').trim(), feed.INDEXNOW_KEY);
  assert.match(feed.INDEXNOW_KEY, /^[0-9a-f]{32}$/);
});
