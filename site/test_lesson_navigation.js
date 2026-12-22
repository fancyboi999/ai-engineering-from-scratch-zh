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

