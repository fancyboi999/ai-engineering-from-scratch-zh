#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const PROGRESS_SOURCE = fs.readFileSync(path.join(__dirname, 'certification-progress.js'), 'utf8');
const PAGE_SOURCE = fs.readFileSync(path.join(__dirname, 'certifications.js'), 'utf8');
const MINUTE = 60000;
const START = Date.UTC(2026, 10, 6, 12, 0, 0);

function sharedStorage() {
  const data = new Map();
  const storage = {
    data,
    failWrites: false,
    failReads: false,
    get length() {
      if (storage.failReads) throw new Error('blocked');
      return data.size;
    },
    key(index) {
      if (storage.failReads) throw new Error('blocked');
      return Array.from(data.keys())[index] ?? null;
    },
    getItem(key) {
      if (storage.failReads) throw new Error('blocked');
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      if (storage.failWrites) throw new Error('QuotaExceededError');
      data.set(key, String(value));
    },
    removeItem(key) {
      if (storage.failWrites) throw new Error('blocked');
      data.delete(key);
    },
  };
  return storage;
}

function makeClock(start) {
  const clock = { time: start };
  class FakeDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [clock.time]));
    }
    static now() {
      return clock.time;
    }
  }
  clock.Date = FakeDate;
  return clock;
}

function fakeElement(id) {
  const listeners = {};
  return {
    id,
    innerHTML: '',
    textContent: '',
    hidden: false,
    listeners,
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    focus() {},
    dispatch(type, event) { (listeners[type] || []).forEach(fn => fn(event)); },
  };
}

function loadTab({ storage, clock, page, search, certifications, elements = new Map() }) {
  const windowListeners = {};
  const intervals = new Map();
  let intervalId = 0;
  const historyUrls = [];
  const document = {
    readyState: 'complete',
    title: '',
    documentElement: fakeElement('html'),
    body: { getAttribute: name => (name === 'data-cert-page' ? page : null) },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, fakeElement(id));
      return elements.get(id);
    },
    querySelector() { return null; },
    createElement() {
      let text = '';
      return {
        set textContent(value) { text = String(value); },
        get innerHTML() { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); },
      };
    },
    addEventListener() {},
  };
  const location = { search, pathname: '/assessment.html', hash: '' };
  const context = {
    document,
    localStorage: storage,
    location,
    Date: clock.Date,
    URLSearchParams,
    URL,
    AIFSLessonUrl: lessonPath => '/lesson?path=' + encodeURIComponent(lessonPath),
    CERTIFICATIONS: certifications,
    console,
    setInterval(fn) { intervalId += 1; intervals.set(intervalId, fn); return intervalId; },
    clearInterval(id) { intervals.delete(id); },
    scrollTo() {},
    matchMedia: () => ({ matches: false }),
    history: {
      replaceState(_state, _title, url) {
        historyUrls.push(url);
        location.search = url.slice(url.indexOf('?'));
      },
    },
    addEventListener(type, fn) { (windowListeners[type] = windowListeners[type] || []).push(fn); },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(PROGRESS_SOURCE, context);
  if (page) vm.runInContext(PAGE_SOURCE, context);
  return {
    context,
    api: context.AIFSCertProgress,
    el: id => document.getElementById(id),
    historyUrls,
    tick() { Array.from(intervals.values()).forEach(fn => fn()); },
    activeTimers: () => intervals.size,
    storageEvent(key) { (windowListeners.storage || []).forEach(fn => fn({ key })); },
    answer(questionId, value, checked = true) {
      const form = document.getElementById('assessmentForm');
      form.dispatch('change', {
        target: {
          value: String(value),
          checked,
          matches: selector => selector === 'input[data-question]',
          getAttribute: name => (name === 'data-question' ? questionId : null),
        },
      });
    },
    submit() {
      document.getElementById('assessmentForm').dispatch('submit', { preventDefault() {} });
    },
  };
}

function certificationData(timeLimitMinutes) {
  const assessment = {
    id: 'mock-a',
    title: 'Mock A',
    version: 1,
    timeLimitMinutes,
    questions: [
      { id: 'q1', domain: 'd1', prompt: 'One?', options: ['a', 'b'], correct: 0 },
      { id: 'q2', domain: 'd1', prompt: 'Two?', options: ['a', 'b'], correct: 1 },
    ],
  };
  return {
    programs: [{ id: 'p', name: 'Program' }],
    tracks: [{ id: 't1', programId: 'p', lessons: [], domains: [], assessments: [{ id: 'mock-a', title: 'Mock A' }] }],
    lessonsByPath: {},
    assessmentsById: { 'mock-a': assessment },
  };
}

test('the directory keeps lesson search and shared foundations without loading practice content', () => {
  const { certificationCatalog, parseCertifications } = require('./build');
  const source = parseCertifications();
  const catalog = certificationCatalog(source);
  assert.equal(catalog.assessmentsById, undefined);
  assert.deepEqual(Object.keys(catalog.lessonsByPath), Object.keys(source.lessonsByPath));
  for (const [path, lesson] of Object.entries(catalog.lessonsByPath)) {
    assert.equal(lesson.path, path);
    for (const key of ['name', 'programId', 'summary', 'keywords', 'type', 'languages']) {
      assert.deepEqual(lesson[key], source.lessonsByPath[path][key]);
    }
    assert.equal(lesson.markdown, undefined);
    assert.equal(lesson.quiz, undefined);
    assert.equal(lesson.files, undefined);
  }
  const tab = loadTab({ storage: sharedStorage(), clock: makeClock(START), page: 'catalog', certifications: catalog });
  const keys = source.programs.filter(program => source.tracks.some(t => t.programId === program.id))
    .map(program => program.id.replace(/-certifications?$/, ''));
  assert.ok(keys.includes('claude') && keys.includes('mcpa'));
  const home = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const links = Array.from(home.matchAll(/certifications(?:\.html)?\?program=(\w+)/g), m => m[1]);
  assert.deepEqual(links.sort(), [...keys].sort());
  for (const [key, value] of Object.entries(require('./build').certificationStats(source))) {
    if (key !== 'programs') assert.ok(home.includes('data-cert-stat="' + key + '">' + value + '</strong>'));
  }
  for (const key of keys) {
    assert.ok(tab.el('certTrackIndex').innerHTML.includes('data-program="' + key + '"'), key);
    assert.ok(fs.existsSync(path.join(__dirname, 'logos', 'certifications', key + '.png')), key);
  }
  for (const track of source.tracks) {
    assert.ok(tab.el('certProgramSections').innerHTML.includes('href="/certification?id=' + track.id + '"'));
  }
  const sections = tab.el('certProgramSections').innerHTML;
  for (const program of source.programs) {
    for (const lessonPath of program.sharedLessons || []) {
      assert.ok(sections.includes('href="/lesson?path=' + encodeURIComponent(lessonPath) + '"'), lessonPath);
    }
  }
});

test('visible tutor labels start each accessible name in the directory, fallback and track', () => {
  const certifications = certificationData(5);
  certifications.programs[0].learnerGuidePath = 'certifications/demo/GETTING_STARTED.md';
  certifications.programs[0].tutorSkillPath = 'skills/demo/SKILL.md';
  const options = { storage: sharedStorage(), clock: makeClock(START), certifications };
  const catalog = loadTab({ ...options, page: 'catalog' });
  const track = loadTab({ ...options, page: 'track', search: '?id=t1' });
  for (const html of [
    fs.readFileSync(path.join(__dirname, 'certifications.html'), 'utf8'),
    catalog.el('certProgramSections').innerHTML,
    track.el('trackHero').innerHTML,
  ]) {
    const links = Array.from(html.matchAll(/aria-label="([^"]+)">([^<]*导师[^<]*)<\/a>/gi));
    assert.ok(links.length);
    for (const [, name, text] of links) {
      assert.ok(name.startsWith(text.replace(/ ↗$/, '')), name);
      assert.match(name, /新标签页/);
    }
  }
});

test('directory filters restore from the URL, combine, and clear without losing other parameters', () => {
  const certifications = certificationData(5);
  const index = fakeElement('certTrackIndex');
  const mount = fakeElement('certProgramSections');
  const button = fakeElement('program');
  button.dataset = { program: 'p' };
  const row = { dataset: { search: 'ai practitioner aif c01' } };
  const section = { dataset: button.dataset, querySelectorAll: () => [row] };
  index.querySelectorAll = () => [button];
  mount.querySelectorAll = () => [section];
  const tab = loadTab({
    storage: sharedStorage(), clock: makeClock(START), page: 'catalog', certifications,
    elements: new Map([[index.id, index], [mount.id, mount]]),
    search: '?src=home&program=p&q=AIF-C01',
  });
  const input = tab.el('certTrackSearch');
  assert.equal(input.value, 'AIF-C01');
  assert.equal(row.hidden, false);
  row.dataset.search += ' 架构师基础';
  input.value = '基础';
  input.dispatch('input');
  assert.equal(row.hidden, false);
  input.value = 'architect';
  input.dispatch('input');
  assert.equal(section.hidden, true);
  assert.equal(tab.el('certNoResults').hidden, false);
  assert.match(tab.historyUrls.at(-1), /src=home&program=p&q=architect/);
  button.dispatch('click');
  assert.match(tab.historyUrls.at(-1), /src=home&q=architect/);
  tab.el('certReset').dispatch('click');
  assert.equal(input.value, '');
  assert.equal(section.hidden, false);
  assert.equal(tab.el('certNoResults').hidden, true);
  assert.equal(tab.el('certReset').hidden, true);
  assert.match(tab.historyUrls.at(-1), /\?src=home$/);
});

test('the catalog shows planned programs without counting them as available tracks', () => {
  const certifications = certificationData(5);
  certifications.programs.push({
    id: 'preview',
    name: 'Preview Program',
    status: 'planned',
    summary: 'Two tracks are planned.',
    learnerGuidePath: 'certifications/preview/GETTING_STARTED.md',
    disclaimer: 'Not affiliated with the provider.',
  });
  const tab = loadTab({ storage: sharedStorage(), clock: makeClock(START), page: 'catalog', certifications });
  const html = tab.el('certProgramSections').innerHTML;
  const preview = html.split('id="certProgram-preview"')[1];
  assert.match(preview, /Two tracks are planned\./);
  assert.match(preview, /阅读入门指南/);
  assert.doesNotMatch(preview, /cert-track-grid|certification\?id=/);
  assert.match(tab.el('certProgramMeta').innerHTML, /Program 已开放/);
  assert.doesNotMatch(tab.el('certProgramMeta').innerHTML, /Preview/);
  assert.match(tab.el('certProgramNotice').innerHTML, /Not affiliated with the provider\./);
});

test('the catalog states the latest verification date of the available programs', () => {
  const certifications = require('./build').certificationCatalog(require('./build').parseCertifications());
  const latest = certifications.programs.filter(program => certifications.tracks.some(track => track.programId === program.id))
    .map(program => program.lastVerified).sort().pop();
  const tab = loadTab({ storage: sharedStorage(), clock: makeClock(START), page: 'catalog', certifications });
  const shown = new Date(latest).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
  assert.ok(tab.el('certProgramMeta').innerHTML.includes('核验于 ' + shown));
});

test('the lesson reader follows the shared foundation order without an exam track', () => {
  const program = { id: 'demo', sharedLessons: Array.from({ length: 10 },
    (_, i) => 'certifications/demo/lessons/10' + i + '-foundation') };
  const track = { id: 'demo-route', programId: program.id,
    lessons: [program.sharedLessons[5], program.sharedLessons[9]].map(path => ({ path })) };
  const published = { programs: [program], tracks: [track], lessonsByPath: Object.fromEntries(
    program.sharedLessons.map(path => [path, { path, programId: program.id, trackIds: [track.id] }])) };
  const [lastSaaFoundation, firstSkipped] = program.sharedLessons.slice(5);
  const source = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  const context = vm.createContext({
    CERTIFICATIONS: published,
    lessonPath: lastSaaFoundation,
    flatLessons: [],
    currentLessonIndex: -1,
    originatingTrackId: '',
    requestedTrackId: '',
    requestedLearningPathId: '',
    findLearningPath: () => null,
    syncCertificationQuizProgressVersion() {},
    document: { documentElement: {}, getElementById: () => null },
    window: { AIFSLessonUrl: (lessonPath, query) => 'lesson?path=' + encodeURIComponent(lessonPath) + (query ? '&track=' + query.track : '') },
    escapeHtml: value => value,
  });
  for (const name of ['lessonHref', 'certificationData', 'certificationRefPath', 'certificationTrackContains', 'findCertificationTrack', 'initializeLessonData', 'addBottomNav']) {
    const start = source.indexOf('      function ' + name + '(');
    assert.notEqual(start, -1, name);
    const end = source.indexOf('\n      }', start);
    vm.runInContext(source.slice(start, end + '\n      }'.length), context);
  }
  context.initializeLessonData();
  assert.equal(context.certificationMode, false);
  assert.equal(context.currentLessonIndex, 5);
  assert.deepEqual(Array.from(context.flatLessons, lesson => lesson.path), program.sharedLessons);
  const nav = context.addBottomNav('');
  assert.ok(nav.includes('class="lesson-nav-btn prev" href="/lesson?path=' + encodeURIComponent(program.sharedLessons[4]) + '"'));
  assert.ok(nav.includes('class="lesson-nav-btn next" href="/lesson?path=' + encodeURIComponent(firstSkipped) + '"'));

  context.requestedTrackId = 'demo-route';
  context.initializeLessonData();
  assert.equal(context.certificationMode, true);
  assert.equal(context.certificationFoundation, null);
  assert.ok(context.addBottomNav('').includes('href="/lesson?path=' + encodeURIComponent(program.sharedLessons[9]) + '&track=demo-route"'));
});

test('每条已发布路线都按官方题量展示，不用模拟卷题量替代区间', () => {
  const certifications = require('./build').parseCertifications();
  for (const track of certifications.tracks) {
    const tab = loadTab({ storage: sharedStorage(), clock: makeClock(START), page: 'track', search: '?id=' + track.id, certifications });
    const hero = tab.el('trackHero').innerHTML;
    const exam = track.exam || {};
    const count = exam.itemCountPublished === false ? '未公开' : (exam.questionCount || exam.questions || exam.items || '未列出');
    assert.ok(hero.includes('题数：' + count), track.id);
    for (const ref of track.assessments) {
      const bank = certifications.assessmentsById[ref.id];
      assert.ok(bank.questions.length > 0, ref.id);
      if (bank.answerOrder !== 'balanced-shuffle') continue;
      const key = bank.questions.filter(q => q.type !== 'multiple').map(q => q.correct[0]);
      if (key.length < 6) continue;
      const counts = [0, 1, 2, 3].map(position => key.filter(o => o === position).length);
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, ref.id);
      for (const period of [1, 2, 3, 4]) {
        assert.ok(key.some((position, i) => position !== key[i % period]), ref.id);
      }
    }
  }
});

function storedAttempts(storage) {
  return Array.from(storage.data.keys()).filter(key => key.includes(':attempt:')).map(key => JSON.parse(storage.data.get(key)));
}

function storedMeta(storage) {
  const raw = storage.data.get('aifs:cert-progress:v2:' + encodeURIComponent('mock-a@1'));
  return raw ? JSON.parse(raw) : null;
}

function validAttempt(overrides = {}) {
  return Object.assign({
    answers: { q1: [0] },
    correct: 1,
    total: 2,
    percent: 50,
    domains: { d1: { correct: 1, total: 2 } },
    startedAt: START,
    submittedAt: START + MINUTE,
    durationMs: MINUTE,
    version: 1,
  }, overrides);
}

test('viewing a timed assessment does not save a draft or start a deadline', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  assert.equal(storedMeta(storage), null);
  assert.equal(tab.activeTimers(), 0);
  assert.match(tab.el('assessmentMount').innerHTML, /<strong id="assessmentTimerValue">30:00<\/strong>/);
});

test('returning after the limit without answering records no attempt', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  clock.time += 45 * MINUTE;
  const back = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  back.tick();
  assert.equal(storedAttempts(storage).length, 0);
  assert.match(back.el('assessmentMount').innerHTML, /assessmentForm/);
});

test('reordered assessment versions do not reuse a previous attempt or draft', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const previous = certificationData(30);
  const old = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications: previous });
  old.answer('q1', 0);
  old.submit();
  const second = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications: previous });
  clock.time += MINUTE;
  second.answer('q1', 0);
  assert.equal(storedAttempts(storage).length, 1);
  assert.deepEqual(storedMeta(storage).draft.answers, { q1: [0] });

  const updated = certificationData(30);
  const assessment = updated.assessmentsById['mock-a'];
  assessment.version = 2;
  assessment.questions[0].options.reverse();
  assessment.questions[0].correct = 1;
  const current = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a&result=latest', certifications: updated });
  assert.match(current.el('assessmentMount').innerHTML, /assessmentForm/);
  assert.doesNotMatch(current.el('assessmentMount').innerHTML, /is-selected|\schecked/);
  assert.equal(current.api.getDraft('mock-a', 2), null);
  assert.equal(current.api.getAttempts('mock-a', 2).length, 0);
});

test('an expired legacy draft with no answers is discarded instead of submitted', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  storage.data.set('aifs:cert-progress:v2:' + encodeURIComponent('mock-a@1'), JSON.stringify({
    schemaVersion: 2,
    draft: { answers: { q1: [] }, startedAt: START, deadlineAt: START + 30 * MINUTE, version: 1 },
    updatedAt: START,
  }));
  clock.time += 45 * MINUTE;
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tab.tick();
  assert.equal(storedAttempts(storage).length, 0);
  assert.equal(storedMeta(storage).draft, null);
  assert.equal(tab.activeTimers(), 0);
});

test('the deadline starts at the first answer and an answered sitting still times out', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  clock.time += 10 * MINUTE;
  tab.answer('q1', 0);
  const draft = storedMeta(storage).draft;
  assert.equal(draft.startedAt, START + 10 * MINUTE);
  assert.equal(draft.deadlineAt, START + 40 * MINUTE);
  assert.equal(tab.activeTimers(), 1);
  clock.time += 31 * MINUTE;
  tab.tick();
  const attempts = storedAttempts(storage);
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].timedOut, true);
  assert.equal(attempts[0].correct, 1);
  assert.match(tab.el('assessmentMount').innerHTML, /练习结果/);
});

test('a second tab cannot resurrect or resubmit a sitting already submitted elsewhere', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(0);
  const tabA = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tabA.answer('q1', 0);
  const tabB = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  clock.time += MINUTE;
  tabA.submit();
  assert.equal(storedAttempts(storage).length, 1);
  assert.equal(storedMeta(storage).draft, null);

  tabB.answer('q2', 1);
  assert.equal(storedMeta(storage).draft, null);
  assert.match(tabB.el('assessmentMount').innerHTML, /练习结果/);
  tabB.submit();
  assert.equal(storedAttempts(storage).length, 1);
});

test('a storage event from another tab switches a stale sitting to the stored result', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  const tabA = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tabA.answer('q1', 0);
  const tabB = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  assert.equal(tabB.activeTimers(), 1);
  clock.time += MINUTE;
  tabA.submit();
  tabB.storageEvent('aifs:cert-progress:v2:' + encodeURIComponent('mock-a@1'));
  assert.match(tabB.el('assessmentMount').innerHTML, /练习结果/);
  assert.equal(tabB.activeTimers(), 0);
  clock.time += 60 * MINUTE;
  tabB.tick();
  assert.equal(storedAttempts(storage).length, 1);
});

// 带真实选项节点的作答表单，用来检查另一标签页的改动有没有显示出来。
function answerForm(questions) {
  const form = fakeElement('assessmentForm');
  const inputs = questions.flatMap(question => question.options.map((_, value) => ({
    question: question.id,
    value: String(value),
    checked: false,
    getAttribute: name => (name === 'data-question' ? question.id : null),
    closest: () => null,
  })));
  form.querySelectorAll = () => inputs;
  form.checked = () => inputs.filter(input => input.checked).map(input => input.question + ':' + input.value);
  return form;
}

function sharedSitting(timeLimitMinutes = 30) {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(timeLimitMinutes);
  const questions = certifications.assessmentsById['mock-a'].questions;
  questions.push({ id: 'q3', domain: 'd1', type: 'multiple', prompt: 'Three?', options: ['a', 'b', 'c'], correct: [0, 1] });
  const open = () => {
    const form = answerForm(questions);
    const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications, elements: new Map([[form.id, form]]) });
    return Object.assign(tab, { form, sync: () => tab.storageEvent('aifs:cert-progress:v2:' + encodeURIComponent('mock-a@1')) });
  };
  return { storage, clock, open, answers: () => storedMeta(storage).draft.answers };
}

test('two tabs answering the same sitting keep every answer and the latest change wins', () => {
  const { clock, storage, open, answers } = sharedSitting();
  const tabA = open();
  tabA.answer('q1', 0);
  const deadline = storedMeta(storage).draft.deadlineAt;
  const tabB = open();
  clock.time += MINUTE;
  tabB.answer('q2', 1);
  clock.time += MINUTE;
  tabA.answer('q3', 2);
  assert.deepEqual(answers(), { q1: [0], q2: [1], q3: [2] });
  clock.time += MINUTE;
  tabB.answer('q1', 1);
  clock.time += MINUTE;
  tabA.answer('q3', 0);
  assert.deepEqual(answers(), { q1: [1], q2: [1], q3: [0, 2] });
  assert.equal(storedMeta(storage).draft.deadlineAt, deadline);
  assert.equal(storedMeta(storage).draft.startedAt, START);
});

test('clearing a choice reaches the other tab and is not brought back by it', () => {
  const { open, answers } = sharedSitting();
  const tabA = open();
  tabA.answer('q3', 0);
  tabA.answer('q3', 1);
  const tabB = open();
  tabA.answer('q3', 0, false);
  tabB.answer('q2', 1);
  assert.deepEqual(answers(), { q2: [1], q3: [1] });
  tabA.answer('q3', 1, false);
  tabB.sync();
  assert.deepEqual(tabB.form.checked(), ['q2:1']);
  tabB.answer('q1', 0);
  assert.deepEqual(answers(), { q1: [0], q2: [1], q3: [] });
});

test('a tab opened before the first answer joins the running sitting without losing its own answer', () => {
  const { clock, open, answers } = sharedSitting();
  const tabA = open();
  const tabB = open();
  const tabC = open();
  tabA.answer('q1', 0);
  tabC.sync();
  assert.deepEqual(tabC.form.checked(), ['q1:0']);
  assert.equal(tabC.activeTimers(), 1);
  clock.time += MINUTE;
  tabB.answer('q2', 1);
  assert.deepEqual(answers(), { q1: [0], q2: [1] });
  assert.equal(tabB.activeTimers(), 1);
  assert.deepEqual(tabB.form.checked(), ['q1:0', 'q2:1']);
});

test('submitting or timing out in one tab scores the answers given in the other', () => {
  for (const finish of [(tab) => tab.submit(), (tab, clock) => { clock.time += 31 * MINUTE; tab.tick(); }]) {
    const { storage, clock, open } = sharedSitting();
    const tabA = open();
    tabA.answer('q1', 0);
    const tabB = open();
    tabB.answer('q2', 1);
    finish(tabA, clock);
    assert.deepEqual(storedAttempts(storage).map(attempt => attempt.answers), [{ q1: [0], q2: [1] }]);
    tabB.answer('q3', 0);
    assert.equal(storedMeta(storage).draft, null);
  }
});

test('starting again from the results joins a new sitting already running in another tab', () => {
  const { clock, open, answers } = sharedSitting();
  const tabA = open();
  tabA.answer('q1', 0);
  clock.time += MINUTE;
  tabA.submit();
  const tabB = open();
  clock.time += MINUTE;
  tabB.answer('q2', 1);
  tabA.el('assessmentRetake').dispatch('click', {});
  assert.deepEqual(answers(), { q2: [1] });
  clock.time += 31 * MINUTE;
  tabA.el('assessmentRetake').dispatch('click', {});
  assert.doesNotMatch(tabA.el('assessmentMount').innerHTML, / checked/);
});

test('answers held in memory after a failed write merge with the other tab by question', () => {
  const { storage, clock, open, answers } = sharedSitting();
  const tabA = open();
  tabA.answer('q1', 0);
  const tabB = open();
  storage.failWrites = true;
  tabA.answer('q2', 0);
  storage.failWrites = false;
  clock.time += MINUTE;
  tabB.answer('q1', 1);
  clock.time += MINUTE;
  tabA.answer('q3', 2);
  assert.deepEqual(answers(), { q1: [1], q2: [0], q3: [2] });
});

test('a failed write does not hide attempts that are still readable', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const tab = loadTab({ storage, clock });
  assert.equal(tab.api.recordAttempt('mock-a', 1, validAttempt()), true);
  storage.failWrites = true;
  tab.api.saveDraft('mock-a', 1, { answers: {}, startedAt: START, deadlineAt: 0, version: 1 });
  assert.equal(tab.api.isPersistent(), false);
  assert.equal(tab.api.getAttempts('mock-a', 1).length, 1);
  assert.equal(tab.api.getBest('mock-a', 1).percent, 50);
  assert.equal(tab.api.getDraft('mock-a', 1).startedAt, START);

  storage.failWrites = false;
  tab.api.saveDraft('mock-a', 1, { answers: { q1: [1] }, startedAt: START + 1, deadlineAt: 0, version: 1 });
  assert.equal(tab.api.isPersistent(), true);
  assert.equal(storedMeta(storage).draft.startedAt, START + 1);
});

test('an attempt that cannot be stored stays visible this session and returns false', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const tab = loadTab({ storage, clock });
  tab.api.recordAttempt('mock-a', 1, validAttempt({ submittedAt: START + 2 * MINUTE, durationMs: 2 * MINUTE }));
  storage.failWrites = true;
  assert.equal(tab.api.recordAttempt('mock-a', 1, validAttempt({ percent: 100, correct: 2, submittedAt: START + 5 * MINUTE, durationMs: 5 * MINUTE })), false);
  const attempts = tab.api.getAttempts('mock-a', 1);
  assert.deepEqual(Array.from(attempts, attempt => attempt.percent), [100, 50]);
  assert.equal(tab.api.getBest('mock-a', 1).percent, 100);
});

test('a failed attempt write shows the result without a resumable latest-result URL', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tab.answer('q1', 0);
  storage.failWrites = true;
  tab.submit();
  assert.match(tab.el('assessmentMount').innerHTML, /练习结果/);
  assert.ok(!tab.historyUrls.some(url => url.includes('result=latest')));
  assert.doesNotMatch(tab.el('assessmentMount').innerHTML, /再次查看最近结果/);
  assert.match(tab.el('assessmentMount').innerHTML, /结果未保存/);
});

test('a saved attempt keeps the revisit link and shows no unsaved warning', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tab.answer('q1', 0);
  tab.submit();
  assert.match(tab.el('assessmentMount').innerHTML, /再次查看最近结果/);
  assert.doesNotMatch(tab.el('assessmentMount').innerHTML, /结果未保存/);
});

test('track progress refreshes the attempted count when an attempt is recorded', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(0);
  const tab = loadTab({ storage, clock, page: 'track', search: '?id=t1', certifications });
  assert.match(tab.el('trackProgress').innerHTML, /0 \/ 1 套测评已作答/);
  tab.api.recordAttempt('mock-a', 1, validAttempt());
  assert.match(tab.el('trackProgress').innerHTML, /1 \/ 1 套测评已作答/);
});

test('legacy v1 attempts are still migrated and read', () => {
  const storage = sharedStorage();
  storage.data.set('aifs:cert-progress:v1', JSON.stringify({
    drafts: {},
    attempts: { 'mock-a@1': [validAttempt()] },
    bests: {},
    updatedAt: START,
  }));
  const tab = loadTab({ storage, clock: makeClock(START) });
  assert.equal(tab.api.getAttempts('mock-a', 1).length, 1);
  assert.equal(tab.api.getBest('mock-a', 1).percent, 50);
});

test('a draft held in memory after a failed write does not overwrite a newer sitting from another tab', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(0);
  const tabA = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  storage.failWrites = true;
  tabA.answer('q1', 0);
  assert.equal(storedMeta(storage), null);
  storage.failWrites = false;
  clock.time += MINUTE;
  const tabB = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tabB.answer('q1', 1);
  assert.equal(storedMeta(storage).draft.startedAt, START + MINUTE);
  tabA.answer('q2', 1);
  assert.equal(storedMeta(storage).draft.startedAt, START + MINUTE);
  assert.deepEqual(storedMeta(storage).draft.answers.q1, [1]);
  tabA.answer('q2', 1);
  assert.deepEqual(storedMeta(storage).draft.answers, { q1: [1], q2: [1] });
});

test('a retake after failed writes does not restore the submitted sitting', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(0);
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tab.answer('q1', 0);
  storage.failWrites = true;
  clock.time += MINUTE;
  tab.submit();
  assert.match(tab.el('assessmentMount').innerHTML, /练习结果/);
  const form = tab.el('assessmentForm');
  Object.keys(form.listeners).forEach(type => { form.listeners[type] = []; });
  tab.el('assessmentRetake').dispatch('click', {});
  assert.doesNotMatch(tab.el('assessmentMount').innerHTML, / checked/);
  clock.time += MINUTE;
  tab.answer('q2', 1);
  assert.doesNotMatch(tab.el('assessmentMount').innerHTML, /练习结果/);
  assert.equal(tab.api.getDraft('mock-a', 1).startedAt, START + 2 * MINUTE);
});

test('legacy v1 history stays visible when migration writes fail', () => {
  const storage = sharedStorage();
  storage.data.set('aifs:cert-progress:v1', JSON.stringify({
    drafts: {},
    attempts: { 'mock-a@1': [validAttempt()] },
    bests: {},
    updatedAt: START,
  }));
  storage.failWrites = true;
  const tab = loadTab({ storage, clock: makeClock(START) });
  assert.equal(tab.api.getAttempts('mock-a', 1).length, 1);
  assert.equal(tab.api.getBest('mock-a', 1).percent, 50);
  storage.failWrites = false;
  assert.equal(tab.api.getAttempts('mock-a', 1).length, 1);
  assert.equal(storedAttempts(storage).length, 1);
  assert.equal(tab.api.getAttempts('mock-a', 1).length, 1);
});

test('an untouched draft from before the upgrade is reset even before its deadline', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  storage.data.set('aifs:cert-progress:v2:' + encodeURIComponent('mock-a@1'), JSON.stringify({
    schemaVersion: 2,
    draft: { answers: {}, startedAt: START, deadlineAt: START + 30 * MINUTE, version: 1 },
    updatedAt: START,
  }));
  clock.time += 20 * MINUTE;
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  assert.equal(storedMeta(storage).draft, null);
  assert.equal(tab.activeTimers(), 0);
  assert.match(tab.el('assessmentMount').innerHTML, /<strong id="assessmentTimerValue">30:00<\/strong>/);
  tab.answer('q1', 0);
  assert.equal(storedMeta(storage).draft.deadlineAt, START + 50 * MINUTE);
});

test('a started sitting whose answers were all cleared still records a timeout after reload', () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(30);
  certifications.assessmentsById['mock-a'].questions.push({ id: 'q3', domain: 'd1', type: 'multiple', prompt: 'Three?', options: ['a', 'b', 'c'], correct: [0, 1] });
  const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  tab.answer('q3', 0);
  tab.answer('q3', 0, false);
  assert.deepEqual(storedMeta(storage).draft.answers, { q3: [] });
  clock.time += 31 * MINUTE;
  const back = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
  back.tick();
  const attempts = storedAttempts(storage);
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].timedOut, true);
  assert.match(back.el('assessmentMount').innerHTML, /练习结果/);
});

test('lazy assessment metadata preserves the version, draft and retake across page loads', async () => {
  const storage = sharedStorage();
  const clock = makeClock(START);
  const certifications = certificationData(5);
  const bank = certifications.assessmentsById['mock-a'];
  bank.version = 7;
  delete certifications.assessmentsById;
  Object.assign(certifications.tracks[0].assessments[0], { version: 7, chunk: 'fixture', questionCount: 2 });
  let reads = 0;
  certifications.loadAssessment = async meta => {
    assert.equal(meta.id, bank.id);
    reads++;
    return bank;
  };
  const launch = async () => {
    const tab = loadTab({ storage, clock, page: 'assessment', search: '?id=mock-a', certifications });
    await new Promise(resolve => setImmediate(resolve));
    return tab;
  };
  const first = await launch();
  first.answer('q1', 0);
  const second = await launch();
  assert.match(second.el('assessmentMount').innerHTML, / checked/);
  second.submit();
  const track = loadTab({ storage, clock, page: 'track', search: '?id=t1', certifications });
  assert.match(track.el('trackAssessments').innerHTML, /查看最近结果/);
  assert.equal(reads, 2, 'opening the track must not load any full exam');
  const bad = loadTab({ storage, clock, page: 'assessment', search: '?id=__proto__', certifications });
  assert.match(bad.el('assessmentMount').innerHTML, /未找到测评/);
  assert.equal(reads, 2);
  certifications.loadAssessment = async () => { throw Error('network unavailable'); };
  const failure = await launch();
  assert.match(failure.el('assessmentMount').innerHTML, /练习加载失败/);
  assert.equal(failure.api.getAttempts(bank.id, 7).length, 1);
});
