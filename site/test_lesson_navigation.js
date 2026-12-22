'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const LESSON_HTML = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');

function readerFunction(name) {
  const start = LESSON_HTML.indexOf('      function ' + name + '(');
  assert.notEqual(start, -1, name);
  return LESSON_HTML.slice(start, LESSON_HTML.indexOf('\n      }', start) + '\n      }'.length);
}

function inlineScript(pattern) {
  const match = [...LESSON_HTML.matchAll(/<script(?: id="[^"]*")?>[\s\S]*?<\/script>/g)].find(script => pattern.test(script[0]));
  assert.ok(match, String(pattern));
  return match[0].replace(/^<script[^>]*>|<\/script>$/g, '');
}

// 打开一节静态课程页：导航先是构建时写入的阶段顺序，再由页面启动代码处理。
function openStaticLesson(current, { pathMode = true, completed = [], track = null } = {}) {
  const STATIC_NAV = '<div class="lesson-nav-bottom">阶段顺序</div>';
  const nav = { outerHTML: STATIC_NAV };
  const lesson = (name, extra) => ({ path: 'phases/' + name, lessonName: name, isReadable: true, required: true, ...extra });
  const noop = () => {};
  const context = vm.createContext({
    window: { AIFSLearningPathProgress: { unmetChecks: () => [] } },
    document: { querySelector: selector => (selector === '.lesson-nav-bottom' ? nav : null) },
    setTimeout: noop,
    prerendered: { path: current },
    lessonPath: current,
    learningPathMode: pathMode,
    learningPath: pathMode ? { id: 'demo path' } : null,
    certificationMode: !!track,
    certificationTrack: track,
    flatLessons: [
      lesson('01-a/01-one'),
      lesson('09-b/07-two', { prerequisitePaths: ['phases/01-a/01-one'] }),
      lesson('03-c/02-three'),
      lesson('04-d/04-optional', { required: false }),
    ],
    currentLessonIndex: -1,
    isLessonComplete: value => completed.includes(value),
    escapeHtml: String,
    escapeAttr: String,
    buildSidebar: noop, initSidebarToggle: noop, initScrollProgress: noop, initLearningPathGateNavigation: noop,
    startQuizFetch: noop, refreshProgressUi: noop,
  });
  vm.runInContext(`function initializeLessonData() {
    currentLessonIndex = flatLessons.findIndex(function (item) { return item.path === lessonPath; });
  }`, context);
  for (const name of ['lessonHref', 'learningPathLessonHref', 'learningPathCheckIds', 'learningPathPrerequisitePaths',
    'unmetLearningPathPrerequisites', 'learningPathPrerequisiteChecks', 'learningPathEntryLocked', 'learningPathGateClass',
    'learningPathGateAttributes', 'addBottomNav', 'startLesson']) vm.runInContext(readerFunction(name), context);
  context.window.AIFSProgress = { onChange: noop, isLessonComplete: context.isLessonComplete };
  context.startLesson();
  return {
    unchanged: nav.outerHTML === STATIC_NAV,
    html: nav.outerHTML,
    links: Object.fromEntries([...nav.outerHTML.matchAll(/class="lesson-nav-btn (prev|next)[^"]*" href="([^"]+)"/g)].map(match => [match[1], match[2]])),
  };
}

test('a static lesson opened on a learning path follows the path order and keeps the parameter', () => {
  const href = lesson => `/lessons/${lesson}/?learningPath=demo%20path`;
  assert.deepEqual(openStaticLesson('phases/01-a/01-one').links, { next: href('09-b/07-two') });
  assert.deepEqual(openStaticLesson('phases/09-b/07-two').links, { prev: href('01-a/01-one'), next: href('03-c/02-three') });
  assert.deepEqual(openStaticLesson('phases/03-c/02-three').links, { prev: href('09-b/07-two') });
});

test('the path order on a static lesson keeps the prerequisite lock', () => {
  const locked = openStaticLesson('phases/01-a/01-one').html;
  assert.match(locked, /class="lesson-nav-btn next learning-path-locked"/);
  assert.match(locked, /尚未解锁/);
  const open = openStaticLesson('phases/01-a/01-one', { completed: ['phases/01-a/01-one'] }).html;
  assert.doesNotMatch(open, /learning-path-locked|尚未解锁/);
});

test('a static lesson outside a learning path keeps the navigation from the build', () => {
  assert.equal(openStaticLesson('phases/09-b/07-two', { pathMode: false }).unchanged, true);
  assert.equal(openStaticLesson('phases/09-b/07-two', { pathMode: false, track: { id: 'exam' } }).unchanged, true);
  assert.equal(openStaticLesson('phases/99-x/99-missing').unchanged, true);
});

function openAnchor(hash, { readyState = 'loading' } = {}) {
  const source = inlineScript(/id="headingHashKeeper"/);
  const listeners = {};
  const page = { scrollHeight: 1000 };
  const heading = { rendered: false, offset: 400, getClientRects() { return this.rendered ? [{}] : []; }, scrollIntoView() { window.scrollY = this.offset; } };
  let resize = null;
  const window = {
    scrollY: 0,
    location: { hash, pathname: '/lessons/a/b/', search: '?q=1' },
    history: { state: null, replaceState(_state, _title, url) { window.location.hash = (url.match(/#.*/) || [''])[0]; } },
    setTimeout: fn => fn(),
    addEventListener(type, fn) { (listeners[type] = listeners[type] || new Set()).add(fn); },
    removeEventListener(type, fn) { if (listeners[type]) listeners[type].delete(fn); },
    ResizeObserver: function (fn) { this.observe = () => { resize = fn; }; this.disconnect = () => { resize = null; }; },
  };
  const document = { documentElement: page, body: {}, readyState, getElementById: id => (id === '3-小节' ? heading : null) };
  vm.runInNewContext(source, { window, document });
  return {
    window,
    page,
    fire: type => [...(listeners[type] || [])].forEach(fn => fn({ type })),
    layout(offset, height) { heading.rendered = true; heading.offset = offset; page.scrollHeight = height; if (resize) resize(); },
  };
}

test('a heading link follows its heading while late content changes the page height', () => {
  const reader = openAnchor('#3-%E5%B0%8F%E8%8A%82');
  reader.layout(400, 2000);
  assert.equal(reader.window.scrollY, 400);
  reader.layout(900, 2500);
  assert.equal(reader.window.scrollY, 900);
  // 浏览器自己的滚动锚定在高度变化后触发 scroll，不能当成读者操作。
  reader.page.scrollHeight = 3200;
  reader.window.scrollY = 1000;
  reader.fire('scroll');
  reader.layout(1300, 3200);
  assert.equal(reader.window.scrollY, 1300);
});

for (const input of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  test(`a heading link lets go for good after ${input}`, () => {
    const reader = openAnchor('#3-%E5%B0%8F%E8%8A%82');
    reader.layout(400, 2000);
    reader.fire(input);
    // 解析结束时浏览器会再按 # 滚动一次，加载完成前地址里不能留着它。
    assert.equal(reader.window.location.hash, '');
    reader.window.scrollY = 50;
    reader.layout(900, 2500);
    assert.equal(reader.window.scrollY, 50);
    reader.fire('load');
    assert.equal(reader.window.location.hash, '#3-%E5%B0%8F%E8%8A%82');
  });
}

for (const hash of ['#aifs-share=abc', '#hl-abc', '#missing']) {
  test(`reader input while loading keeps ${hash} in the address`, () => {
    const reader = openAnchor(hash);
    reader.fire('wheel');
    assert.equal(reader.window.location.hash, hash);
  });
}

test('a heading link lets go when something else scrolls the page, and never touches a loaded address', () => {
  const reader = openAnchor('#3-%E5%B0%8F%E8%8A%82', { readyState: 'complete' });
  reader.layout(400, 2000);
  reader.window.scrollY = 700;
  reader.fire('scroll');
  reader.layout(900, 2500);
  assert.equal(reader.window.scrollY, 700);
  assert.equal(reader.window.location.hash, '#3-%E5%B0%8F%E8%8A%82');
});

function normalizedAddress(search) {
  const window = { location: { search, pathname: '/lesson', hash: '#a' }, history: { state: null, replaceState(_s, _t, url) { window.address = url; } } };
  const loads = [];
  vm.runInNewContext(inlineScript(/__AIFS_CERTIFICATION_DATA_READY = new Promise/), {
    window, URLSearchParams, Promise,
    CERTIFICATIONS: { loadLesson: value => loads.push(value) },
    document: { createElement: () => ({}), head: { appendChild(script) { script.onload(); } } },
  });
  return Promise.resolve(window.__AIFS_CERTIFICATION_DATA_READY).then(() => ({ address: window.address, loads }));
}

test('a trailing slash in the lesson path is removed before anything reads the address', async () => {
  const core = await normalizedAddress('?path=phases/01-a/02-b/&learningPath=x');
  assert.equal(new URL(core.address, 'https://example.test').searchParams.get('path'), 'phases/01-a/02-b');
  assert.match(core.address, /&learningPath=x#a$/);
  assert.deepEqual((await normalizedAddress('?path=certifications/claude/lessons/01-models//')).loads, ['certifications/claude/lessons/01-models']);
  assert.equal((await normalizedAddress('?path=phases/01-a/02-b')).address, undefined);
});

test('a malformed lesson path shows the not found message instead of loading forever', () => {
  const start = LESSON_HTML.indexOf('      if (!prerendered && window.AIFSContentSource) {');
  const end = LESSON_HTML.indexOf('      var phaseMatch = lessonPath.match', start);
  assert.ok(start > 0 && end > start);
  const open = lessonPath => {
    const calls = [];
    const window = {
      location: { hostname: 'example.test', pathname: '/lesson', href: 'https://example.test/lesson' },
      AIFSProgress: { recordVisit: value => calls.push('visit ' + value) },
    };
    const context = vm.createContext({ window, URL, prerendered: null, lessonPath, showError: title => calls.push(title), escapeHtml: String });
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'content-source.js'), 'utf8'), context);
    vm.runInContext(readerFunction('showLessonNotFound') + '\n(function () {' + LESSON_HTML.slice(start, end) + '}());', context);
    return calls;
  };
  for (const value of ['phases/../x', '/phases/a/b', 'phases/01-a', '<img src=x>', 'phases/a/b?c']) assert.deepEqual(open(value), ['未找到课程'], value);
  assert.deepEqual(open('phases/01-a/02-b'), ['visit phases/01-a/02-b']);
});

test('path checks keep working in memory when the browser blocks site storage', () => {
  const window = {};
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError'); } });
  vm.runInNewContext(inlineScript(/id="learningPathProgressRuntime"/), { window });
  const store = window.AIFSLearningPathProgress;
  assert.equal(store.isConfirmed('path', 'check'), false);
  assert.equal(store.confirm('path', 'check'), true);
  assert.equal(store.isConfirmed('path', 'check'), true);
});
