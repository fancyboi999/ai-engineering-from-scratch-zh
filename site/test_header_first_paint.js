'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { renderHeader } = require('../lib/site-navigation');

const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const bannerId = read('header.js').match(/BANNER_ID = '([^']+)'/)[1];
const HEAD = `<!doctype html><html lang="zh-CN" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${read('style.css')}</style>`;
const HELPERS = `<script>
  const $ = selector => document.querySelector(selector);
  const topOf = selector => Math.round($(selector).getBoundingClientRect().top);
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const visible = selector => [...document.querySelectorAll(selector)].filter(item => item.getClientRects().length).length;
</script>`;

// 在真实浏览器里打开页面；页面脚本抛出的错误就是断言失败。
async function runPages(t, pages, widths) {
  const { findChrome, takeShot } = await import('../skills/lesson-screen/scripts/lesson-screen.mjs');
  try {
    findChrome();
  } catch {
    return t.skip('no Chrome, Chromium, or Edge on this machine');
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'header-paint-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of ['theme-menu', 'tts', 'star-nudge']) fs.writeFileSync(path.join(dir, name + '.js'), '');
  for (const [name, html] of Object.entries(pages)) {
    const file = path.join(dir, name + '.html');
    fs.writeFileSync(file, html);
    for (const width of widths) {
      const shot = await takeShot({ url: pathToFileURL(file).href, width, height: 800, out: path.join(dir, 'shot.png'), wait: 0 });
      assert.deepEqual(shot.errors, [], `${name} ${width}px: ${shot.errors.join(', ')}`);
    }
  }
}

function headerPage({ dismissed = false, script }) {
  return `${HEAD}<script>localStorage.setItem('aifs:banner:dismissed', '${dismissed ? bannerId : ''}'); window.fetch = () => Promise.reject();</script></head><body>
    ${renderHeader({ base: '/' })}<main><h1 style="padding-top:80px">标题</h1></main>${HELPERS}${script}</body></html>`;
}

const PENDING = `<script>
  const before = { h1: topOf('h1'), search: Math.round($('.search-toggle').getBoundingClientRect().left), header: $('.site-header').offsetHeight, banner: topOf('.site-header') };
  check(before.header < 80, 'the navigation is expanded before header.js runs: ' + before.header);
  $('.header-menu-toggle').click();
  check(visible('.header-nav a') === document.querySelectorAll('.header-nav a').length, 'the menu cannot be opened before header.js runs');
  check($('.header-menu-toggle').getAttribute('aria-expanded') === 'true', 'the early menu state is not announced');
</script>`;

test('the header paints collapsed and nothing moves when header.js takes over', async (t) => {
  const pages = {};
  for (const dismissed of [false, true]) {
    pages[dismissed ? 'dismissed' : 'banner'] = headerPage({ dismissed, script: `${PENDING}<script>
      check(before.banner === ${dismissed ? 0 : 45}, 'wrong space above the header: ' + before.banner);
      window.addEventListener('DOMContentLoaded', () => {
        check($('.header-enhanced'), 'header.js did not take over');
        check(document.querySelectorAll('.header-menu-toggle').length === 1, 'duplicate menu button');
        check($('.header-menu-toggle').getAttribute('aria-expanded') === 'true', 'an open menu closed during takeover');
        check(!!$('.site-banner') === ${!dismissed}, 'wrong banner state');
        check(topOf('h1') === before.h1, 'content moved from ' + before.h1 + ' to ' + topOf('h1'));
        check(topOf('.site-header') === before.banner, 'the header moved');
        check(Math.round($('.search-toggle').getBoundingClientRect().left) === before.search, 'the search button moved');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        check($('.header-menu-toggle').getAttribute('aria-expanded') === 'false', 'Escape does not close the menu');
      });
    </script><script>${read('header.js')}</script>` });
  }
  await runPages(t, pages, [390, 1000, 1440]);
});

test('the full navigation stays available when header.js never takes over', async (t) => {
  await runPages(t, {
    failed: headerPage({ script: `${PENDING}<script>window.addEventListener('DOMContentLoaded', () => {
      check(visible('.header-nav a') === document.querySelectorAll('.header-nav a').length, 'links are locked away');
      check(getComputedStyle($('.header-nav')).position === 'static', 'the navigation covers the page');
      check(!visible('.header-menu-toggle'), 'a dead menu button is shown');
      check(topOf('.site-header') === 0, 'the banner space was not released');
    });</script>` }),
    noscript: headerPage({ script: '' }).replace(/<header[\s\S]*?<\/header>/, header => header.replace(/<script>[\s\S]*?<\/script>/, ''))
      .replace('</body>', `<script>
        check(visible('.header-nav a') === document.querySelectorAll('.header-nav a').length, 'links need JavaScript');
        check(!visible('.header-menu-toggle'), 'a dead menu button is shown');
      </script></body>`),
  }, [390, 1440]);
});

test('dark tokens apply on screen only, so print keeps the light ones', async (t) => {
  await runPages(t, {
    print: `${HEAD}<style>${read('code.css')}</style><style>${fs.readFileSync(path.join(__dirname, '..', 'manuals', '_shared', 'tokens.css'), 'utf8')}</style><style>${read('practice.css')}</style><style>${read('interviews.css')}</style></head><body>${HELPERS}<script>
      let screenBlocks = 0;
      const isDark = rule => /^\\[data-theme="dark"\\](?: \\.(?:pr|iv)-body)?$/.test(rule.selectorText);
      for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) {
        check(!isDark(rule), 'dark tokens also reach print');
        if (rule.media && rule.media.mediaText === 'screen') screenBlocks += [...rule.cssRules].filter(isDark).length;
      }
      check(screenBlocks === 5, 'found ' + screenBlocks + ' dark token blocks');
    </script></body></html>`,
  }, [800]);
});

test('text on the landscape accent blocks meets 4.5:1 in both themes', async (t) => {
  await runPages(t, {
    landscape: `${HEAD}<style>${read('landscape.css')} *{transition:none!important}</style></head><body class="ls-body">
      <div class="ls-promo"><p class="ls-promo-eyebrow">a</p><h2>a</h2><p>a</p><a class="ls-button">a</a><a class="ls-button ls-button-star">a</a></div>
      <div class="ls-rail"><h2 class="ls-group">a<span class="ls-group-count">1</span></h2></div>${HELPERS}<script>
      const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const luminance = color => {
        pixel.clearRect(0, 0, 1, 1); pixel.fillStyle = color; pixel.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        return .2126 * r + .7152 * g + .0722 * b;
      };
      for (const theme of ['light', 'dark']) {
        document.documentElement.dataset.theme = theme;
        for (const item of document.querySelectorAll('.ls-promo > *, .ls-group, .ls-group-count')) {
          let base = item;
          while (getComputedStyle(base).backgroundColor === 'rgba(0, 0, 0, 0)') base = base.parentElement;
          const [low, high] = [getComputedStyle(item).color, getComputedStyle(base).backgroundColor].map(luminance).sort((a, b) => a - b);
          const ratio = (high + .05) / (low + .05);
          check(ratio >= 4.5 && getComputedStyle(item).opacity === '1', theme + ' ' + item.className + ' ' + ratio.toFixed(2));
        }
      }
    </script></body></html>`,
  }, [800]);
});

test('practice statement lists keep their markers inside the column and indent sub-steps', async (t) => {
  await runPages(t, {
    practice: `${HEAD}<style>${read('practice.css')}</style></head><body><div class="pr-statement"><ol><li>a</li></ol><ul><li>b</li></ul><ol start="2"><li>c</li></ol><ul><li>d</li></ul></div>${HELPERS}<script>
      const [first, nested, next, last] = [...document.querySelectorAll('li')].map(item => item.getBoundingClientRect().left - $('.pr-statement').getBoundingClientRect().left);
      check(first >= 20 && next === first && last === first, 'markers hang outside the column');
      check(nested >= first + 20, 'sub-steps are not indented');
    </script></body></html>`,
  }, [390, 1440]);
});
