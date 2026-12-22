'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, 'progress.js'), 'utf8');
const KEY = 'aifs:progress:v2';
const LESSON = 'phases/02-ml-fundamentals/02-linear-regression';
const CERT = 'certifications/claude/lessons/01-models';

function browser(lessons) {
  const storage = new Map();
  if (lessons) storage.set(KEY, JSON.stringify({ schemaVersion: 2, lessons, updatedAt: 500 }));
  const files = [];
  const context = {
    localStorage: {
      getItem: key => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key),
    },
    window: { addEventListener() {} },
    Blob: function (parts) { files.push(parts.join('')); },
    URL: { createObjectURL: () => 'blob:progress', revokeObjectURL() {} },
    document: { body: { appendChild() {}, removeChild() {} }, createElement: () => ({ click() {} }) },
  };
  vm.runInNewContext(SOURCE, context, { filename: path.join(__dirname, 'progress.js') });
  const api = context.window.AIFSProgress;
  return {
    api,
    lessons: () => JSON.parse(storage.get(KEY) || '{"lessons":{}}').lessons,
    importLessons: value => JSON.parse(JSON.stringify(api.importJSON(JSON.stringify({ schema: 'aifs:progress', version: 1, lessons: value })))),
    async exported() { assert.equal(await api.exportJSON(), true); return files.pop(); },
  };
}

const answer = (picked, t, correct = true) => ({ picked, correct, t });

function fullLesson(extra) {
  return {
    answers: { 'pre-q0': answer(1, 100) },
    quizPassedAt: 110,
    checkpoints: { readAt: 90, builtAt: null, ranAt: 95, evidenceAt: null },
    checkpointSources: { ran: 'browser' },
    completedAt: 120,
    completionSource: 'learner',
    visitedAt: 80,
    ...extra,
  };
}

test('importing a file without lessons leaves every stored lesson field unchanged', () => {
  const lessons = { [LESSON]: fullLesson({ futureField: { kept: true } }), [CERT]: fullLesson({ quizVersion: 'v1' }) };
  const page = browser(lessons);
  assert.deepEqual(page.importLessons({}), { ok: true });
  assert.deepEqual(page.lessons(), lessons);
  assert.equal(page.api.importJSON('').ok, false);
  assert.deepEqual(page.lessons(), lessons);
});

test('importing another lesson does not touch lessons the file does not mention', () => {
  const page = browser({ [LESSON]: fullLesson() });
  page.importLessons({ [CERT]: fullLesson({ quizVersion: 'v1' }) });
  assert.deepEqual(page.lessons(), { [LESSON]: fullLesson(), [CERT]: fullLesson({ quizVersion: 'v1' }) });
});

test('export, reset and import restores the full record, including fields this version does not know', async () => {
  const lessons = { [LESSON]: fullLesson({ futureField: 7 }), [CERT]: fullLesson({ quizVersion: 'v1' }) };
  const page = browser(lessons);
  const file = await page.exported();
  page.api.reset();
  assert.deepEqual(page.lessons(), {});
  assert.equal(page.api.importJSON(file).ok, true);
  assert.deepEqual(page.lessons(), lessons);
});

test('recording a visit keeps fields written by a newer version', () => {
  const page = browser({ [LESSON]: fullLesson({ futureField: 7, checkpoints: { readAt: 90, reviewedAt: 91 } }) });
  page.api.recordVisit(LESSON);
  assert.equal(page.lessons()[LESSON].futureField, 7);
  assert.equal(page.lessons()[LESSON].checkpoints.reviewedAt, 91);
});

test('conflicting fields keep the first completion with its own source and the latest answer', () => {
  const page = browser({ [LESSON]: fullLesson({
    answers: { 'pre-q0': answer(1, 100), 'post-q0': answer(0, 300, false) },
    checkpoints: { readAt: 90, builtAt: null, ranAt: 95, evidenceAt: null },
    localOnly: 'local',
    shared: 'local',
  }) });
  page.importLessons({ [LESSON]: fullLesson({
    answers: { 'pre-q0': answer(2, 200, false), 'post-q0': answer(3, 250), 'check-q0': answer(2, 260) },
    quizPassedAt: 105,
    checkpoints: { readAt: 60, builtAt: 70, ranAt: 99, evidenceAt: null },
    checkpointSources: { read: 'reader', ran: 'terminal' },
    completedAt: 115,
    completionSource: 'quiz',
    visitedAt: 400,
    shared: 'file',
    fileOnly: 'file',
  }) });
  assert.deepEqual(page.lessons()[LESSON], {
    answers: { 'pre-q0': answer(2, 200, false), 'post-q0': answer(0, 300, false), 'check-q0': answer(2, 260) },
    quizPassedAt: 105,
    checkpoints: { readAt: 60, builtAt: 70, ranAt: 95, evidenceAt: null },
    checkpointSources: { read: 'reader', ran: 'browser' },
    completedAt: 115,
    completionSource: 'quiz',
    visitedAt: 400,
    localOnly: 'local',
    shared: 'local',
    fileOnly: 'file',
  });
});

test('answers from different quiz versions are never mixed; the most recently answered version wins whole', () => {
  const v1 = { quizVersion: 'v1', quizPassedAt: 210, answers: { 'pre-q0': answer(1, 200), 'post-q0': answer(2, 205) } };
  const v2 = { quizVersion: 'v2', quizPassedAt: null, answers: { 'pre-q0': answer(3, 900, false) } };
  const quiz = page => {
    const { quizVersion, quizPassedAt, answers } = page.lessons()[CERT];
    return { quizVersion, quizPassedAt, answers };
  };
  for (const [local, remote] of [[v1, v2], [v2, v1]]) {
    const page = browser({ [CERT]: fullLesson(local) });
    page.importLessons({ [CERT]: fullLesson(remote) });
    assert.deepEqual(quiz(page), v2);
    assert.equal(page.lessons()[CERT].completedAt, 120);
  }
  // 本机打开过新版题目但还没作答时，不丢掉文件里的作答记录及其版本。
  const opened = browser({ [CERT]: { quizVersion: 'v2', answers: {}, visitedAt: 5 } });
  opened.importLessons({ [CERT]: fullLesson(v1) });
  assert.deepEqual(quiz(opened), v1);
  // 没有版本号的旧记录同样不与带版本号的记录混合。
  const legacy = browser({ [CERT]: fullLesson({ answers: { 'pre-q0': answer(0, 50), 'pre-q1': answer(0, 51) }, quizPassedAt: null }) });
  legacy.importLessons({ [CERT]: fullLesson(v1) });
  assert.deepEqual(quiz(legacy), v1);
});

test('untrusted import values are validated before they reach storage', () => {
  const page = browser();
  const result = page.api.importJSON(`{"version":1,"lessons":{"__proto__":{"completedAt":1},"broken":"text","${LESSON}":{
    "answers":{"good":{"picked":1,"correct":"yes","t":"12"},"text":"x","selector":{"picked":"0\\"]","t":1},"negative":{"picked":-1},"none":null},
    "quizPassedAt":"never","checkpoints":{"readAt":-5,"ranAt":{}},"checkpointSources":{"ran":"browser"},
    "completedAt":"9","completionSource":{"a":1},"quizVersion":{"a":1},"visitedAt":null}}}`);
  assert.equal(result.ok, true);
  assert.deepEqual(page.lessons(), { [LESSON]: {
    answers: { good: { picked: 1, correct: false, t: 12 } },
    quizPassedAt: null,
    checkpoints: { readAt: null, builtAt: null, ranAt: null, evidenceAt: null },
    checkpointSources: {},
    completedAt: 9,
    completionSource: '',
    visitedAt: 0,
  } });
});
