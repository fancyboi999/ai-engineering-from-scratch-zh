#!/usr/bin/env node
'use strict';
// 真实 DOM 布局回归：在主要页面族上检查四类曾经出现过的错位模式，并锁定 2026-12 修过的具体页面。
// 1. 块级兄弟元素互相重叠（弹窗搜索框压住课程列表）
// 2. 网格子项被压成 0 高、内容溢出（三行网格放进第四个子元素）
// 3. 整列都是链接、却带默认圆点缩进的列表（同步上游时类名对不上，样式丢失）
// 4. 中文大标题行高过紧，多行贴住或压住相邻元素
// 另外以「字体全部加载失败」再跑一遍，确认展示字体回退时英文单词不会在中间断开，且页面不再引用 Google Fonts。
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const ROUTES = [
  '/', '/catalog.html', '/learning-paths.html', '/roadmap.html', '/prereqs.html', '/projects.html', '/project/csv-repair-workbench/',
  '/practice', '/practice/tracks/math-foundations', '/practice/power-iteration', '/interviews', '/interviews/math-classical-ml',
  '/interviews/math-classical-ml/elementwise-or-matmul', '/glossary.html', '/glossary/attention', '/cheatsheets', '/cheatsheets/a2a-and-agent-messaging',
  '/compare', '/certifications.html', '/certification?id=google-pca', '/manuals', '/manual-langchain-101/front', '/manual-docker-sandboxes-101.html',
  '/inside-an-llm-serving-gpu.html', '/skills.html', '/about.html', '/playground', '/lessons/04-computer-vision/01-image-fundamentals/',
];
const WIDTHS = [390, 1280];

const PATTERNS = String.raw`(() => {
  const out = [];
  const vis = e => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getClientRects().length > 0 && !e.closest('[hidden],[aria-hidden="true"],.sr-only,[class*="visually-hidden"],[class*="sr-only"]'); };
  const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const hasText = e => (e.innerText || '').trim().length > 0;
  const flow = c => { const s = getComputedStyle(c); return !s.display.startsWith('inline') && s.display !== 'contents' && !['absolute', 'fixed', 'sticky'].includes(s.position) && s.float === 'none'; };
  const all = [...document.querySelectorAll('body *')].filter(vis);
  for (const p of all) {
    const kids = [...p.children].filter(c => vis(c) && hasText(c) && flow(c));
    for (let i = 1; i < kids.length; i++) {
      const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 8 && oy > 4 && a.height > 4 && b.height > 4) out.push('overlap ' + nm(kids[i - 1]) + ' x ' + nm(kids[i]));
    }
    if (getComputedStyle(p).display === 'grid') for (const k of [...p.children].filter(vis))
      if (k.getBoundingClientRect().height < 2 && k.scrollHeight > 10 && hasText(k)) out.push('collapsed-grid-item ' + nm(p) + ' > ' + nm(k));
  }
  for (const l of document.querySelectorAll('ul,ol')) {
    if (!vis(l) || !l.children.length) continue;
    const li = l.children[0], s = getComputedStyle(l);
    if (getComputedStyle(li).listStyleType !== 'none' && parseFloat(s.paddingLeft) >= 30 && l.querySelectorAll(':scope > li > a:only-child').length === l.children.length && l.querySelector(':scope > li > a > :is(strong,span)'))
      out.push('unstyled-link-list ' + nm(l));
  }
  for (const h of all) {
    if (!/^H[1-3]$/.test(h.tagName) && !/title/.test(typeof h.className === 'string' ? h.className : '')) continue;
    const s = getComputedStyle(h), fs = parseFloat(s.fontSize), lh = parseFloat(s.lineHeight);
    if (!(fs >= 24 && lh && /[一-鿿]/.test(h.innerText))) continue;
    const r = h.getBoundingClientRect(), lines = Math.round(r.height / lh), next = h.nextElementSibling;
    if (lines > 1 && lh / fs < 1) out.push('tight-cjk-heading ' + nm(h) + ' ' + (lh / fs).toFixed(2));
    if (next && vis(next) && flow(next) && hasText(next)) {
      // 比较实际文字区域：折叠按钮等元素的盒子可能横跨整行，但文字只在一侧。
      const range = document.createRange(); range.selectNodeContents(next);
      const hit = [...range.getClientRects()].some(t => t.width > 0 && t.top < r.bottom - 1 && t.bottom > r.top + 1 && Math.min(r.right, t.right) - Math.max(r.left, t.left) > 8);
      if (hit) out.push('heading-overlaps-next ' + nm(h));
    }
  }
  return [...new Set(out)];
})()`;

// 英文单词被拆到两行：同一个单词的文字区域出现两个以上的行框。
const BROKEN_WORDS = String.raw`(() => {
  const broken = [];
  for (const h of document.querySelectorAll('h1, h2, .m-cover-title')) {
    if (!h.getClientRects().length) continue;
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      for (const match of node.data.matchAll(/[A-Za-z][A-Za-z0-9]{4,}/g)) {
        const range = document.createRange(); range.setStart(node, match.index); range.setEnd(node, match.index + match[0].length);
        const tops = new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top)));
        if (tops.size > 1) broken.push(match[0]);
      }
    }
  }
  return broken;
})()`;

async function main() {
  if (!fs.existsSync(chromePath)) throw Error('layout pattern gate requires Chrome; set CHROME_PATH');
  const source = require(path.join(root, 'scripts/serve-agent-site')).createServer();
  const sourceRequest = source.listeners('request')[0];
  let failFonts = false;
  const server = http.createServer((req, res) => {
    if (failFonts && /\.woff2(\?|$)/.test(req.url)) { res.writeHead(404); res.end(); return; }
    sourceRequest(req, res);
  });
  const profile = fs.mkdtempSync('/tmp/aifs-layout-patterns-');
  let browser, socket;
  try {
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    browser = spawn(chromePath, ['--headless=new', '--disable-gpu', '--disable-extensions', '--disable-background-networking', '--no-first-run', '--no-default-browser-check',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
    const active = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 600 && !fs.existsSync(active); i++) await delay(50);
    if (!fs.existsSync(active)) throw Error('Chrome startup failed; not a passing layout gate');
    const port = fs.readFileSync(active, 'utf8').split('\n')[0];
    const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await once(socket, 'open');
    const pending = new Map(); let seq = 0;
    socket.addEventListener('message', event => { const r = JSON.parse(event.data), op = pending.get(r.id); if (!op) return; pending.delete(r.id); r.error ? op.reject(Error(JSON.stringify(r.error))) : op.resolve(r.result); });
    const command = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
    const evaluate = async expression => { const r = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.text + ' ' + expression.slice(0, 80)); return r.result.value; };
    const open = async (route, width) => {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await command('Page.navigate', { url: base + route });
      for (let i = 0; i < 200; i++) { if (await evaluate("document.readyState === 'complete'").catch(() => false)) break; await delay(50); }
      await evaluate("document.fonts.ready.then(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in-view', 'visible')))");
      await delay(250);
    };
    await command('Page.enable'); await command('Network.setCacheDisabled', { cacheDisabled: true });

    const findings = [];
    for (const width of WIDTHS) for (const route of ROUTES) {
      await open(route, width);
      for (const issue of await evaluate(PATTERNS)) findings.push(`${route} @${width}: ${issue}`);
      const google = await evaluate("[...document.querySelectorAll('link[href],script[src]')].map(e => e.href || e.src).filter(u => /fonts\\.(googleapis|gstatic)\\.com/.test(u))");
      if (google.length) findings.push(`${route} @${width}: still loads Google Fonts ${google[0]}`);
      if (route === '/') {
        const header = await evaluate(`(() => { const a = document.querySelector('.header-priority-nav a'); if (!a || !a.getClientRects().length) return null;
          const c = r => r.top + r.height / 2; return Math.abs(c(a.getBoundingClientRect()) - c(document.querySelector('.logo').getBoundingClientRect())); })()`);
        if (header !== null) assert.ok(header <= 2, `header quick links must be vertically centred with the logo (off by ${header}px at ${width})`);
        await evaluate("document.querySelector('.phase-card[data-phase=\"4\"]').click()"); await delay(500);
        for (const issue of await evaluate(PATTERNS)) findings.push(`/ phase modal @${width}: ${issue}`);
        const modal = await evaluate(`(() => { const s = document.getElementById('modalSearchWrap').getBoundingClientRect(), l = document.getElementById('modalLessons').getBoundingClientRect();
          document.getElementById('modalSearchWrap').hidden = true; const l2 = document.getElementById('modalLessons').getBoundingClientRect(), f = document.querySelector('.modal-footer').getBoundingClientRect();
          return { search: s.height, gap: l.top - s.bottom, lessonsWhenHidden: l2.height, footerGap: f.top - l2.bottom }; })()`);
        assert.ok(modal.search > 20 && modal.gap >= 0, `phase modal search must sit above the lessons ${JSON.stringify(modal)}`);
        assert.ok(modal.lessonsWhenHidden > 100 && Math.abs(modal.footerGap) <= 1, `lessons must keep the flexible row when search is hidden ${JSON.stringify(modal)}`);
      }
      if (route === '/practice/tracks/math-foundations') {
        const offset = await evaluate("document.querySelector('.pr-index-head h1').getBoundingClientRect().left - document.querySelector('.pr-crumbs').getBoundingClientRect().left");
        assert.ok(Math.abs(offset) <= 2, `practice track title must align with the breadcrumb (offset ${offset}px at ${width})`);
      }
      if (route === '/roadmap.html') assert.equal(await evaluate("getComputedStyle(document.querySelector('.roadmap-practice-links')).listStyleType"), 'none');
      if (route === '/playground') assert.equal(await evaluate("document.querySelectorAll('.pg-page-note h1, .pg-page-note-actions a').length"), 3);
      if (route === '/catalog.html' && width === 390) assert.equal(await evaluate("getComputedStyle(document.querySelector('.catalog-table thead tr'), '::before').content"), '"排序"');
    }

    // 字体全部加载失败：展示字体回退到系统等宽字体后，大标题里的英文单词仍不能被拆开。
    failFonts = true;
    for (const width of WIDTHS) for (const route of ['/', '/catalog.html', '/manual-docker-sandboxes-101.html', '/interviews', '/certification?id=google-pca', '/skills.html']) {
      await open(route, width);
      for (const word of await evaluate(BROKEN_WORDS)) findings.push(`${route} @${width} without web fonts: heading word "${word}" breaks across lines`);
    }
    failFonts = false;

    if (findings.length) { console.log(findings.join('\n')); }
    assert.deepEqual(findings, [], 'layout patterns found');
    console.log(`layout patterns: ${ROUTES.length} routes at ${WIDTHS.join('/')}px, phase modal, and a web-font failure pass are clean`);
  } finally {
    try { socket?.close(); } catch {}
    browser?.kill('SIGKILL'); server.close();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}

main().catch(error => { console.error(error); process.exit(1); });
