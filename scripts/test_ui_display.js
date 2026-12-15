#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const vm = require('node:vm');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const assert = require('node:assert/strict');
const rootFlag = process.argv.indexOf('--root');
const root = rootFlag < 0 ? path.resolve(__dirname, '..') : path.resolve(process.argv[rootFlag + 1]);
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const concurrency = process.env.UI_DISPLAY_CONCURRENCY === undefined ? Math.min(6, os.availableParallelism()) : Number(process.env.UI_DISPLAY_CONCURRENCY);
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const longChinese = '这是一个需要保持完整可访问名称的很长中文阶段名称'.repeat(4);
const longMixed = 'LLM Engineering 与需要验证的中文阶段名称 Long Delivery Pipeline '.repeat(3);

async function main() {
  if (!fs.existsSync(chromePath)) throw Error('UI display gate requires Chrome; set CHROME_PATH');
  if (!Number.isInteger(concurrency) || concurrency < 1) throw Error('UI_DISPLAY_CONCURRENCY must be a positive integer');
  const data = vm.runInNewContext(fs.readFileSync(path.join(root, 'site/data.js'), 'utf8') + '\n({PHASES,ROADMAP_PREREQS})');
  const sourceServer = require(path.join(root, 'scripts/serve-agent-site')).createServer();
  const sourceRequest = sourceServer.listeners('request')[0];
  let fixture = 'long';
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'; img-src 'self' data:");
    if (new URL(req.url, 'http://localhost').pathname === '/data.js' && fixture !== 'real') {
      // Synthetic display data exists only in this response; never edit data.js or manifests.
      const phases = JSON.parse(JSON.stringify(data.PHASES));
      phases[0].name = longChinese; phases[1].name = longMixed; phases[2].name = '短名';
      res.setHeader('Content-Type', 'application/javascript'); res.setHeader('Cache-Control', 'no-store');
      res.end('const PHASES=' + JSON.stringify(fixture === 'empty' ? [] : phases) + ';const ROADMAP_PREREQS=' + JSON.stringify(fixture === 'empty' ? {} : data.ROADMAP_PREREQS) + ';const GLOSSARY=[];const LEARNING_PATHS=[];const ARTIFACTS=[];');
    } else sourceRequest(req, res);
  });
  const profile = fs.mkdtempSync('/tmp/aifs-ui-display-');
  let browser, browserError, port, watchdog, timedOut = false;
  const pages = new Set(), extraTargets = [], rows = [];
  // One CDP session per page target; the watchdog and finally path reach every session through `pages`.
  async function connectPage(wsUrl) {
    const socket = new WebSocket(wsUrl), pending = new Map(); let sequence = 0;
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
    socket.addEventListener('message', event => { const result = JSON.parse(event.data), operation = pending.get(result.id); if (!operation) return; pending.delete(result.id); if (result.error) operation.reject(Error(JSON.stringify(result.error))); else operation.resolve(result.result); });
    const fail = error => { for (const operation of pending.values()) operation.reject(error); pending.clear(); };
    socket.addEventListener('close', () => fail(Error(timedOut ? 'UI DOM gate timeout' : 'CDP socket closed')));
    const command = (method, params = {}) => new Promise((resolve, reject) => {
      if (timedOut) return reject(Error('UI DOM gate timeout'));
      if (socket.readyState !== WebSocket.OPEN) return reject(Error('CDP socket closed'));
      const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async expression => { const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw Error(result.exceptionDetails.text); return result.result.value; };
    const page = { socket, command, evaluate, fail, close: () => { pages.delete(page); socket.close(); } };
    pages.add(page);
    return page;
  }
  try {
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    browser = spawn(chromePath, ['--headless=new', '--disable-gpu', '--disable-extensions', '--disable-background-networking', '--no-first-run', '--no-default-browser-check', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
    browser.on('error', error => { browserError = error; });
    const active = path.join(profile, 'DevToolsActivePort');
    // 轮询到 DevToolsActivePort 出现即继续；30s 上限只决定真正启动失败时多久报错（CI 上多个浏览器检查同时启动）。
    for (let i = 0; i < 600 && !browserError && !fs.existsSync(active); i++) await delay(50);
    if (browserError) throw browserError;
    if (!fs.existsSync(active)) throw Error('Chrome startup failed; not a passing UI gate');
    port = fs.readFileSync(active, 'utf8').split('\n')[0];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const { command, evaluate } = await connectPage(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
    watchdog = setTimeout(() => { timedOut = true; for (const page of pages) { page.fail(Error('UI DOM gate timeout')); page.socket.close(); } }, 90000);
    await command('Page.enable'); await command('Network.setCacheDisabled', { cacheDisabled: true });
    for (const width of [390, 1440]) for (const kind of ['long', 'empty']) {
      fixture = kind;
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: width, screenHeight: 900 });
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/prereqs.html?displayFixture=${kind}` });
      let loaded = false;
      for (let i = 0; i < 200; i++) {
        loaded = await evaluate(kind === 'long' ? "document.querySelectorAll('.roadmap-node').length===20" : "!!document.querySelector('.roadmap-graph-message')");
        if (loaded) break; await delay(50);
      }
      if (!loaded) {
        rows.push(await evaluate("({width:innerWidth,fixture:" + JSON.stringify(kind) + ",message:document.getElementById('roadmapGraphWrap')?.textContent})"));
        console.log(JSON.stringify({ root, rows }, null, 2)); throw Error(`${kind}: synthetic UI did not reach its expected state`);
      }
      await evaluate('document.fonts.ready.then(()=>true)'); await delay(50);
      const row = await evaluate(`(function(){
        const nodes=[...document.querySelectorAll('.roadmap-node')].slice(0,3).map(node=>({id:node.getAttribute('data-phase'),title:node.querySelector('title')?.textContent||'',aria:node.getAttribute('aria-label'),lines:[...node.querySelectorAll('.roadmap-node-title')].map(text=>({text:text.textContent,width:text.getComputedTextLength()}))}));
        const fixtureHost=document.createElement('div'); fixtureHost.style.width='320px'; fixtureHost.style.maxWidth='100%';
        const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/certifications.css';document.head.appendChild(sheet);
        return new Promise(resolve=>{sheet.onload=()=>{
          const field=document.createElement('fieldset');field.className='cert-question';
          const legend=document.createElement('legend');const head=document.createElement('div');head.className='cert-question-head';
          const text=document.createElement('span');text.textContent='很长的中文题目'+('UnbrokenLongQuestion'.repeat(50));head.appendChild(text);legend.appendChild(head);field.appendChild(legend);fixtureHost.appendChild(field);document.body.appendChild(fixtureHost);
          resolve({kind:${JSON.stringify(kind)},width:${width},innerWidth:innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,nodes,
            stats:['roadmapPhaseCount','roadmapLessonCount','roadmapProgressCount','roadmapNextPhase'].map(id=>document.getElementById(id)?.textContent),
            message:document.querySelector('.roadmap-graph-message')?.textContent||'',graphSvg:!!document.getElementById('roadmapGraph'),
            fieldset:{width:field.offsetWidth,clientWidth:field.clientWidth,scrollWidth:field.scrollWidth,minInlineSize:getComputedStyle(field).minInlineSize}});
        };});
      })()`);
      rows.push(row);
    }
    console.log(JSON.stringify({ root, rows }, null, 2));
    for (const row of rows) {
      assert.equal(row.innerWidth, row.width); assert.ok(row.scrollWidth <= row.clientWidth);
      assert.equal(row.fieldset.minInlineSize, '0px'); assert.ok(row.fieldset.width <= 320); assert.ok(row.fieldset.scrollWidth <= row.fieldset.clientWidth);
      if (row.kind === 'long') {
        assert.equal(row.nodes[0].title, longChinese); assert.equal(row.nodes[1].title, longMixed); assert.equal(row.nodes[2].title, '短名');
        assert.ok(row.nodes[0].aria.includes(longChinese)); assert.ok(row.nodes[1].aria.includes(longMixed));
        assert.equal(row.nodes[2].lines[0].text, '短名');
        for (const node of row.nodes) for (const line of node.lines) assert.ok(line.width <= 182, JSON.stringify(line));
      } else {
        assert.equal(row.message, '还没有已发布的阶段。'); assert.equal(row.graphSvg, false);
        assert.deepEqual(row.stats, ['0', '0', '0 / 0', '暂无阶段']);
      }
    }
    fixture = 'real';
    // 浏览器真实入口：预渲染补充课只取目录；路线页不取题库，单课和测验各取一片。
    await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const [route, selector, chunks] of [
      ['/lessons/11-llm-engineering/14-model-context-protocol/?fromTrack=google-paa', '.sidebar-phase-nav a[href*="id=google-paa"]', 0],
      ['/certification?id=google-paa', '#trackLessons a.cert-lesson-open', 0],
      ['/lesson?path=certifications%2Fgoogle%2Flessons%2F31-cloud-run-deployment&track=google-paa', '.lesson-jump option', 1],
      ['/assessment.html?id=aws-mla-c02-diagnostic', '#assessmentForm fieldset.cert-question', 1],
    ]) {
      const url = 'http://127.0.0.1:' + server.address().port + route;
      await command('Page.navigate', { url });
      let result;
      for (let attempt = 0; attempt < 120; attempt++) {
        result = await evaluate(`location.href === ${JSON.stringify(url)} && document.querySelector(${JSON.stringify(selector)}) &&
          performance.getEntriesByType('resource').map(r => new URL(r.name).pathname)
            .filter(path => /certification-(content|catalog|data)/.test(path))`);
        if (result) break;
        await delay(50);
      }
      assert.ok(result, '认证页面未加载：' + route);
      assert.equal(result.filter(p => p === '/certification-catalog.js').length, 1, route);
      assert.equal(result.filter(p => p.startsWith('/certification-content/')).length, chunks, route);
      assert.equal(result.length, 1 + chunks, route);
    }
    // Real shared header and generated glossary index, with external fonts blocked.
    for (const width of [1920, 1600, 1561, 1560, 1481, 1480, 1401, 1400, 820, 390, 320]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/glossary.html` });
      let loaded = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        // 导航是静态 HTML，header.js 延迟执行后才插入菜单按钮；等按钮出现再量布局。
        loaded = await evaluate("!!document.querySelector('.header-nav[aria-label=\"主导航\"]') && !!document.querySelector('.header-inner > .header-menu-toggle') && !!document.querySelector('.glossary-index-groups a')");
        if (loaded) break;
        await delay(50);
      }
      assert.ok(loaded, 'actual glossary/header did not initialize');
      await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const row = await evaluate(`(function(){
        const inner=document.querySelector('.header-inner'),logo=inner.querySelector('.logo');
        const range=document.createRange();range.selectNodeContents(logo);
        const boxes=[...inner.children].filter(e=>getComputedStyle(e).display!=='none'&&getComputedStyle(e).position!=='absolute').map(e=>({name:e.className,...e.getBoundingClientRect().toJSON()})).sort((a,b)=>a.left-b.left);
        const groups=document.querySelector('.glossary-index-groups');
        const group=groups.firstElementChild,heading=group.querySelector('h3'),link=group.querySelector('a');
        return {width:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
          boxes,labelRight:range.getBoundingClientRect().right,logoRight:logo.getBoundingClientRect().right,
          columns:getComputedStyle(groups).gridTemplateColumns.split(' ').length,
          headingGap:link.getBoundingClientRect().top-heading.getBoundingClientRect().bottom,
          listStyle:getComputedStyle(group.querySelector('ul')).listStyleType};
      })()`);
      for (let index = 1; index < row.boxes.length; index++) {
        assert.ok(row.boxes[index].left >= row.boxes[index-1].right-1, JSON.stringify(row));
      }
      assert.ok(row.boxes.at(-1).right <= row.client+1, JSON.stringify(row));
      assert.ok(row.scroll <= row.client+1, JSON.stringify(row));
      if (width > 1480) assert.ok(row.labelRight <= row.logoRight+1, JSON.stringify(row));
      assert.equal(row.columns, width <= 600 ? 1 : width <= 1000 ? 2 : 3);
      assert.ok(row.headingGap >= 12, JSON.stringify(row));
      assert.equal(row.listStyle, 'none');
      console.log('header/glossary layout:', JSON.stringify({width,columns:row.columns,headingGap:row.headingGap,overlap:false}));
    }
    const menu = [
      '学习方法', '课程表', '学习路径', '课程目录', '路线图', '实战项目', '编程练习', '面试题库', '认证',
      'Agent 技能', '技术手册', '速查表', 'Agent 内部机制', '术语表', '工具全景', '免费额度',
      '我的高亮', '关于',
    ];
    const priorities = ['课程表', '学习路径', '实战项目', '编程练习', '面试题库'];
    const contexts = [
      ['index.html#contents', null, false], ['prereqs.html', '路线图', true],
      ['roadmap', '路线图', true], ['path', '路线图', true],
      ['catalog.html', '课程表', false], ['glossary.html', '术语表', true],
      ['landscape.html', '工具全景', true],
      ['projects.html', '实战项目', true], ['manuals.html', '技术手册', true],
      ['manual-reverse-engineering-101.html', '技术手册', true],
      ['contact.html', null, false], ['privacy.html', null, false], ['developer.html', null, false],
      ['skills.html', 'Agent 技能', true], ['how-to-learn.html', '学习方法', true],
      ['inside-an-ai-agent.html', 'Agent 内部机制', true], ['certifications.html', '认证', true],
      ['certification?id=claude-ccao-f', '认证', true],
      ['lessons/13-tools-and-protocols/32-program-anatomy-elf-from-scratch/', '课程表', true],
      ['project/binary-inspector/', '实战项目', true],
      ['hubs/phase/tools-and-protocols.html', '课程表', true],
      ['hubs/glossary/activation-checkpointing.html', '术语表', true],
      ['cheatsheets/sglang-serving.html', '速查表', true],
      ['practice/index.html', '编程练习', true],
      ['practice/adam-step.html', '编程练习', true],
      ['practice/tracks/agent-building-blocks.html', '编程练习', true],
      ['manual/manual-a2a-101/a-client.html', '技术手册', true],
    ];
    for (const width of [1920, 1280, 1024, 390]) {
      // Every generator on desktop; representative pages at compact and mobile breakpoints.
      const expectedPriorities = width <= 820 ? [] : width <= 1180 ? priorities.slice(0, 3) : priorities;
      for (const [page, active, narration] of (width === 1920 ? contexts : contexts.filter(([page]) => ['catalog.html', 'certifications.html', 'contact.html', 'lessons/13-tools-and-protocols/32-program-anatomy-elf-from-scratch/'].includes(page)))) {
        await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
        await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${page}` });
        let ready = false;
        for (let attempt = 0; attempt < 100; attempt++) {
          ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.header-menu-toggle')");
          if (ready) break;
          await delay(50);
        }
        assert.ok(ready, page + ' header did not initialize');
        await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
        const state = await evaluate(`({
          groups:[...document.querySelectorAll('.header-nav > div[role="group"]:not(.header-mobile-tools)')].map(el=>el.getAttribute('aria-label')),
          links:[...document.querySelectorAll('.header-nav a:not(.header-github)')].map(a=>a.textContent.trim()),
          priority:[...document.querySelectorAll('.header-priority-nav>a')].map(a=>a.textContent.trim()),
          active:document.querySelector('.header-nav a[aria-current="page"],.header-priority-nav a[aria-current="page"]')?.textContent.trim()||null,
          home:document.querySelector('.logo')?.getAttribute('aria-current'),
          narration:!!document.getElementById('ttsToggle'),
          narrationRequested:!!document.querySelector('script[data-aifs-tts]'),
          github:document.querySelectorAll('.site-header .header-github').length,
          searchSvg:!!document.querySelector('.search-toggle svg circle'),
          searchSize:[document.querySelector('.search-toggle').offsetWidth,document.querySelector('.search-toggle').offsetHeight],
          slot:!!document.querySelector('.header-narration-slot'),
          themeSize:['width','height'].map(key=>parseFloat(getComputedStyle(document.querySelector('#themeToggle'))[key])),
          tabbarPresent:!!document.querySelector('.site-tabbar'),
          tabbarVisible:!!document.querySelector('.site-tabbar') && getComputedStyle(document.querySelector('.site-tabbar')).display!=='none',
          isLesson:!!document.querySelector('.lesson-layout')
        })`);
        assert.deepEqual(state.groups, ['学习', '查阅', '我的学习', '更多'], page);
        assert.deepEqual(state.links, menu.filter(label => !expectedPriorities.includes(label)), page);
        assert.deepEqual(state.priority, expectedPriorities, page);
        assert.equal(state.active, active, page);
        assert.equal(state.home, page.startsWith('index.html') ? 'page' : null, page);
        assert.equal(state.narration, narration, page);
        if (!narration) assert.equal(state.narrationRequested, false, page);
        assert.equal(state.github, 1, page);
        assert.equal(state.searchSvg, true, page);
        assert.deepEqual(state.searchSize, [44, 44], page);
        assert.equal(state.slot, true, page);
        assert.deepEqual(state.themeSize, [44,44], page);
        assert.equal(state.tabbarPresent, !state.isLesson, page);
        assert.equal(state.tabbarVisible, !state.isLesson && width <= 820, page);
        if (width === 390 && !state.isLesson) {
          const menuClearance = await evaluate(`(function(){
            const toggle=document.querySelector('.header-menu-toggle'),nav=document.querySelector('.header-nav'),tabbar=document.querySelector('.site-tabbar'),theme=document.getElementById('themeToggle');
            toggle.click(); nav.scrollTop=nav.scrollHeight;
            const navBox=nav.getBoundingClientRect(),tabBox=tabbar.getBoundingClientRect(),themeBox=theme.getBoundingClientRect();
            const hit=document.elementFromPoint(themeBox.left+themeBox.width/2, themeBox.bottom-6);
            const ok=!!hit && theme.contains(hit) && navBox.bottom<=tabBox.top;
            toggle.click();
            return {ok,navBottom:navBox.bottom,tabTop:tabBox.top,hitTag:hit?.tagName||null,hitClass:hit?.className||null};
          })()`);
          assert.equal(menuClearance.ok, true, `${page}: ${JSON.stringify(menuClearance)}`);
        }
        console.log('shared navigation:', JSON.stringify({page,width,active,narration,consistent:true}));
      }
    }
    fixture = 'real';
    for (const width of [320, 390, 768, 1440, 1920]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/index.html` });
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await evaluate("document.readyState==='complete' && !!document.querySelector('.header-menu-toggle') && !!document.querySelector('.course-phase-discovery')")) break;
        await delay(50);
      }
      for (const theme of ['light', 'dark']) {
        await evaluate(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)})`);
        const state = await evaluate(`(function(){
          const machines=[...document.querySelectorAll('.agent-machine-link')].map(link=>{
            const copy=link.querySelector('.agent-machine-copy').getBoundingClientRect();
            const images=[...link.querySelectorAll('img')].filter(img=>getComputedStyle(img).display!=='none');
            const image=images[0]?.getBoundingClientRect();
            return {visible:images.length,dark:images[0]?.classList.contains('agent-machine-dark'),
              fits:!!image && image.width>0 && image.right<=innerWidth+1,
              reflow:!!image && image.bottom<=copy.top+1};
          });
          const details=document.querySelector('.course-phase-discovery');
          return {width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,machines,
            phaseCards:document.querySelectorAll('.phase-card').length,
            resources:document.querySelectorAll('.course-resource-list>li>a').length,
            phases:details?.querySelectorAll('a').length,collapsed:details?.open===false};
        })()`);
        assert.ok(state.scroll <= state.width+1, JSON.stringify(state));
        assert.equal(state.machines.length, 3);
        assert.equal(state.phaseCards, data.PHASES.length);
        for (const machine of state.machines) {
          assert.equal(machine.visible, 1, JSON.stringify(machine));
          assert.equal(machine.dark, theme === 'dark');
          assert.ok(machine.fits && machine.reflow, JSON.stringify(machine));
        }
        assert.equal(state.resources, 8);
        assert.equal(state.phases, data.PHASES.length);
        assert.ok(state.collapsed);
      }
      await evaluate("document.querySelector('.course-phase-discovery').open=true");
      assert.ok(await evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth+1'), 'expanded phase links overflow at '+width);
    }
    console.log('homepage: machine layout, light/dark images, resource lists and expanded phase links passed at five widths');

    await command('Emulation.setScriptExecutionDisabled', { value: true });
    for (const width of [390, 1440]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/catalog.html` });
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await evaluate("document.readyState==='complete' && !!document.querySelector('.header-nav')")) break;
        await delay(50);
      }
      const state = await evaluate(`({
        headerBottom:document.querySelector('.site-header').getBoundingClientRect().bottom,
        contentTop:document.querySelector('main').getBoundingClientRect().top,
        links:document.querySelectorAll('.header-nav a[data-header-page]').length,
        position:getComputedStyle(document.querySelector('.header-nav')).position,
        client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth
      })`);
      assert.equal(state.links, menu.length);
      assert.equal(state.position, 'static');
      assert.ok(state.headerBottom <= state.contentTop+1 && state.scroll <= state.client+1, JSON.stringify(state));
    }
    await command('Emulation.setScriptExecutionDisabled', { value: false });
    console.log('navigation without JavaScript: all destinations remain in flow at mobile and desktop widths');

    const mathLesson = '01-math-foundations/01-linear-algebra-intuition';
    await command('Emulation.setScriptExecutionDisabled', { value: true });
    const route = '/lessons/' + mathLesson + '/';
    for (const width of [320, 390, 768, 1440]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}${route}` });
      let ready = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.lesson-article h1') && document.querySelectorAll('.math-inline').length>0");
        if (ready) break;
        await delay(50);
      }
      assert.ok(ready, route + ' did not render its real math content');
      const layout = await evaluate(`({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
        formulas:[...document.querySelectorAll('.lesson-article .math-inline')].map(e=>({width:e.getBoundingClientRect().width,parent:e.parentElement.getBoundingClientRect().width}))})`);
      assert.ok(layout.scroll <= layout.client+1, route + ' overflows at ' + width);
      assert.ok(layout.formulas.every(e=>e.width<=e.parent+1), route + ' formula escapes its text column');
      if (width === 390) {
        const target = await evaluate(`(function(){const e=[...document.querySelectorAll('.math-inline')].find(e=>e.scrollWidth>e.clientWidth+20);e.scrollIntoView({behavior:'instant',block:'center'});e.scrollLeft=0;e.dataset.scrollProbe='true';const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
        await command('Input.dispatchMouseEvent', { type: 'mouseWheel', x: target.x, y: target.y, deltaX: 200, deltaY: 0 });
        let scrolled = false;
        for (let attempt = 0; attempt < 30; attempt++) {
          scrolled = await evaluate("document.querySelector('[data-scroll-probe]').scrollLeft>0 && window.scrollX===0");
          if (scrolled) break;
          await delay(25);
        }
        assert.ok(scrolled, route + ' long formula does not accept horizontal wheel input');
      }
    }
    await command('Emulation.setEmulatedMedia', { media: 'print' });
    assert.ok(await evaluate("getComputedStyle(document.querySelector('.math-inline')).display==='inline' && getComputedStyle(document.querySelector('.math-inline')).overflowX==='visible'"), 'screen scrolling rules leaked into print');
    await command('Emulation.setEmulatedMedia', { media: 'screen' });
    await command('Emulation.setScriptExecutionDisabled', { value: false });
    console.log('real math lesson fallback: four widths fit, long formulas scroll with wheel input, and print keeps inline math');

    // Real content: narrow poster tables must stay in the card, not merely in
    // a document whose overflow is hidden. Include all generated topics.
    // Each (width, file) job runs on one of several page targets: metrics are set before navigation,
    // exactly as in the serial loop, so every page is still laid out at its width from first load.
    const sheetFiles = fs.readdirSync(path.join(root, 'site/cheatsheets')).filter(file => file.endsWith('.html'));
    const sheetWidths = [320, 390, 768, 1440];
    const sheetJobs = sheetWidths.flatMap(width => sheetFiles.map(file => ({ width, file })));
    let sheetFailed = false, sheetChecked = 0;
    // A separate window per worker keeps every page visible and focused, as the main page is; background tabs
    // would be hidden and skip rendering work such as requestAnimationFrame.
    const browserSession = await connectPage((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl);
    async function sheetWorker() {
      const { targetId } = await browserSession.command('Target.createTarget', { url: 'about:blank', newWindow: true });
      extraTargets.push(targetId);
      const page = await connectPage(`ws://127.0.0.1:${port}/devtools/page/${targetId}`), { command, evaluate } = page;
      try {
        await command('Page.enable'); await command('Network.setCacheDisabled', { cacheDisabled: true });
        let currentWidth;
        while (!sheetFailed && sheetJobs.length) {
          const { width, file } = sheetJobs.shift();
          if (width !== currentWidth) { await command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }); currentWidth = width; }
          await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/cheatsheets/${file}` });
          let ready = false;
          for (let attempt = 0; attempt < 100; attempt++) {
            ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.cs-page')");
            if (ready) break;
            await delay(50);
          }
          assert.ok(ready, file + ' did not load');
          const layout = await evaluate(`({
            client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
            grid:[...document.querySelectorAll('.cs-tile')].map(tile=>({right:tile.getBoundingClientRect().right,parentRight:tile.parentElement.getBoundingClientRect().right})),
            tables:[...document.querySelectorAll('.cs-table')].map(table=>({right:table.getBoundingClientRect().right,parentRight:table.closest('.cs-block').getBoundingClientRect().right})),
            clipped:[...document.querySelectorAll('.cs-table th,.cs-table td')].filter(cell=>cell.scrollWidth>cell.clientWidth+2).map(cell=>cell.textContent.slice(0,60)),
            diagramLabels:[...document.querySelectorAll('.cs-arch')].filter(svg=>svg.getBoundingClientRect().width>0).flatMap(svg=>[...svg.querySelectorAll('.cs-arch-node')].flatMap(node=>{
              const box=node.getBBox(),outside=[];
              for(let text=node.nextElementSibling;text&&!text.classList.contains('cs-arch-node');text=text.nextElementSibling){
                if(!text.matches('.cs-arch-label,.cs-arch-sub'))continue;
                const rect=text.getBBox();
                if(rect.x<box.x-1||rect.x+rect.width>box.x+box.width+1||rect.y<box.y-1||rect.y+rect.height>box.y+box.height+1)outside.push(text.textContent);
              }
              return outside;
            }))
          })`);
          assert.ok(layout.scroll <= layout.client + 1, file + ' scrolls horizontally at ' + width);
          assert.ok(layout.grid.every(box=>box.right<=box.parentRight+1), file + ' tiles escape their grid');
          assert.ok(layout.tables.every(box=>box.right<=box.parentRight+1), file + ' table escapes its card at ' + width);
          assert.deepEqual(layout.clipped, [], file + ' has overflowing table-cell content');
          assert.deepEqual(layout.diagramLabels, [], file + ' SVG labels escape their node boxes at ' + width);
          sheetChecked++;
        }
      } finally {
        page.close(); extraTargets.splice(extraTargets.indexOf(targetId), 1);
        await fetch(`http://127.0.0.1:${port}/json/close/${targetId}`).catch(() => {});
      }
    }
    await Promise.all(Array.from({ length: concurrency }, () => sheetWorker().catch(error => { sheetFailed = true; throw error; })));
    browserSession.close();
    assert.equal(sheetChecked, sheetWidths.length * sheetFiles.length, 'cheat sheet jobs did not all run');
    // The serial loop left the main page at the last width; later blocks rely on that viewport.
    await command('Emulation.setDeviceMetricsOverride', { width: sheetWidths.at(-1), height: 900, deviceScaleFactor: 1, mobile: false });
    for (const page of ['contact.html', 'privacy.html', 'developer.html', 'how-to-learn.html']) {
      await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${page}` });
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await evaluate("document.readyState==='complete' && !!document.querySelector('.trust-page h1')")) break;
        await delay(50);
      }
      const gaps = await evaluate(`({
        title:(()=>{const h=document.querySelector('.trust-page h1');return h.nextElementSibling.getBoundingClientRect().top-h.getBoundingClientRect().bottom;})(),
        headerGap:document.querySelector('.trust-page').firstElementChild.getBoundingClientRect().top-document.querySelector('.site-header').getBoundingClientRect().bottom,
        sections:[...document.querySelectorAll('.trust-page h2')].map(h=>h.nextElementSibling.getBoundingClientRect().top-h.getBoundingClientRect().bottom)
      })`);
      assert.ok(gaps.headerGap >= 24, page + ' document begins against the fixed header');
      assert.ok(gaps.title >= 20, page + ' title touches its lead');
      assert.ok(gaps.sections.every(gap=>gap>=12), page + ' section heading touches its content');
    }
    await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/__layout-audit-missing/nested` });
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate("document.readyState==='complete' && !!document.querySelector('h1')")) break;
      await delay(50);
    }
    assert.equal(await evaluate('innerWidth'), 390, '404 uses a desktop layout viewport on phones');
    assert.equal(await evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ink-mute').trim()"), '#666660', 'nested 404 does not load the site stylesheet');
    // Shared muted text remains readable on each supported surface in both themes.
    const contrast = await evaluate(`(()=>{
      const luminance=color=>{const c=color.match(/[\\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;});return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
      return ['light','dark'].flatMap(theme=>{document.documentElement.setAttribute('data-theme',theme);const style=getComputedStyle(document.documentElement);const probe=document.createElement('span');document.body.appendChild(probe);const colors=['--ink-mute','--bg','--bg-surface','--bg-surface-hover'].map(key=>{probe.style.color=style.getPropertyValue(key);return luminance(getComputedStyle(probe).color);});probe.remove();return colors.slice(1).map(background=>(Math.max(colors[0],background)+.05)/(Math.min(colors[0],background)+.05));});
    })()`);
    assert.ok(contrast.every(ratio=>ratio>=4.5), 'muted text contrast: ' + JSON.stringify(contrast));
    await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: false });
    await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/manual-a2a-101.html` });
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate("document.readyState==='complete' && !!document.querySelector('.manual')")) break;
      await delay(50);
    }
    const manualContrast = await evaluate(`(()=>{
      const luminance=color=>{const c=color.match(/[\\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;});return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
      return ['light','dark'].flatMap(theme=>{document.documentElement.setAttribute('data-theme',theme);const style=getComputedStyle(document.documentElement);const probe=document.createElement('span');document.body.appendChild(probe);const colors=['--m-ink-mute','--m-paper','--m-panel','--m-code-bg'].map(key=>{probe.style.color=style.getPropertyValue(key);return luminance(getComputedStyle(probe).color);});probe.remove();return colors.slice(1).map(background=>(Math.max(colors[0],background)+.05)/(Math.min(colors[0],background)+.05));});
    })()`);
    assert.ok(manualContrast.every(ratio=>ratio>=4.5), 'manual muted text contrast: ' + JSON.stringify(manualContrast));
    console.log(`site layout: ${sheetFiles.length} cheat sheet pages at 320/390/768/1440px, four document flows, mobile 404, and 12 muted-text contrasts passed`);
    // Exercise the real lazy-load boundary, including a failed request and retry.
    await command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await command('Network.enable');
    await command('Network.setBlockedURLs', { urls: ['*cmdpalette.js*'] });
    await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/contact.html` });
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate("document.readyState==='complete' && !!document.querySelector('.header-menu-toggle')")) break;
      await delay(50);
    }
    assert.equal(await evaluate("typeof CmdPalette"), 'undefined');
    await evaluate("document.querySelector('.search-toggle').click()");
    let failed = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      failed = await evaluate("document.querySelector('.search-toggle').hasAttribute('data-search-error')");
      if (failed) break;
      await delay(50);
    }
    assert.ok(failed, 'search request failure was not exposed for retry');
    await command('Network.setBlockedURLs', { urls: [] });
    await evaluate("document.querySelector('.search-toggle').click()");
    let opened = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      opened = await evaluate("!!document.querySelector('#cmdPalette input') && document.body.hasAttribute('data-palette-open')");
      if (opened) break;
      await delay(50);
    }
    assert.ok(opened, 'search retry did not open the palette');
    assert.equal(await evaluate("document.querySelector('.search-toggle').title"), '搜索（⌘K）');
    await evaluate("(function(){const input=document.querySelector('#cmdPalette input');input.value='反向传播';input.dispatchEvent(new Event('input',{bubbles:true}));})()");
    let results = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      results = await evaluate("!!document.querySelector('#cmdPalette [data-href*=\"/lessons/\"]')");
      if (results) break;
      await delay(50);
    }
    assert.ok(results, 'lazy search lacks the real lesson index');
    await evaluate("window.CmdPalette.close();document.querySelector('.header-menu-toggle').click()");
    async function waitForThemeMenu() {
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await evaluate("document.readyState==='complete' && document.getElementById('themeToggle')?.getAttribute('data-theme-menu')==='true'")) return;
        await delay(50);
      }
      throw Error('shared theme menu did not become ready');
    }
    await waitForThemeMenu();
    const beforeTheme = await evaluate("document.documentElement.getAttribute('data-theme')");
    await evaluate("document.getElementById('themeToggle').click()");
    const themeMenuState = await evaluate("({theme:document.documentElement.getAttribute('data-theme'),open:document.getElementById('themeToggle').getAttribute('aria-expanded'),hidden:document.getElementById('aifsThemeMenu').hidden,modes:[...document.querySelectorAll('#aifsThemeMenu [role=menuitemradio]')].map(item=>item.dataset.mode)})");
    assert.equal(themeMenuState.theme, beforeTheme, 'opening the menu must keep the selected theme');
    assert.equal(themeMenuState.open, 'true'); assert.equal(themeMenuState.hidden, false);
    assert.deepEqual(themeMenuState.modes, ['system', 'light', 'dark']);
    const nextTheme = beforeTheme === 'light' ? 'dark' : 'light';
    await evaluate(`document.querySelector('#aifsThemeMenu [data-mode="${nextTheme}"]').click()`);
    const afterTheme = await evaluate("({theme:document.documentElement.getAttribute('data-theme'),stored:localStorage.getItem('theme'),open:document.getElementById('themeToggle').getAttribute('aria-expanded')})");
    assert.equal(afterTheme.theme, nextTheme); assert.equal(afterTheme.stored, nextTheme);
    assert.equal(afterTheme.open, 'false');
    await command('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/contact.html?theme-check=reload` });
    await waitForThemeMenu();
    const restored = await evaluate("({theme:document.documentElement.getAttribute('data-theme'),mode:document.getElementById('themeToggle').getAttribute('data-theme-mode')})");
    assert.deepEqual(restored, { theme: nextTheme, mode: nextTheme });
    await evaluate("document.querySelector('.header-menu-toggle').click();document.getElementById('themeToggle').click();document.querySelector('#aifsThemeMenu [data-mode=system]').click()");
    const systemTheme = await evaluate("({theme:document.documentElement.getAttribute('data-theme'),stored:localStorage.getItem('theme'),mode:document.getElementById('themeToggle').getAttribute('data-theme-mode'),expected:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})");
    assert.equal(systemTheme.stored, null); assert.equal(systemTheme.mode, 'system');
    assert.equal(systemTheme.theme, systemTheme.expected);
    console.log('shared header controls: lazy search failure/retry, course result, three theme choices, reload restoration and system mode passed');
  } finally {
    clearTimeout(watchdog); for (const page of [...pages]) page.close();
    for (const id of extraTargets) await fetch(`http://127.0.0.1:${port}/json/close/${id}`).catch(() => {});
    server.closeAllConnections(); server.close();
    if (browser && browser.pid && browser.exitCode === null) { const stopped = new Promise(resolve => browser.once('exit', resolve)); browser.kill(); await stopped; }
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
