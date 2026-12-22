/**
 * Local-only progress tracker.
 *
 * Stores everything in the learner's browser. No account, server, or network
 * request is involved. Version 2 keeps lesson work and quiz understanding as
 * separate signals while preserving version 1 completion history.
 *
 *   aifs:progress:v2 = {
 *     schemaVersion: 2,
 *     lessons: {
 *       "<lesson-path>": {
 *         answers: { "<qid>": { picked, correct, t } },
 *         quizPassedAt: number | null,
 *         checkpoints: {
 *           readAt: number | null,
 *           builtAt: number | null,
 *           ranAt: number | null,
 *           evidenceAt: number | null
 *         },
 *         checkpointSources: { "<checkpoint>": string },
 *         completedAt: number | null,
 *         completionSource: string,
 *         quizVersion: string,   // 仅认证课程：answers 对应的题目版本
 *         visitedAt: number,
 *         ...                    // 未知字段原样保留，旧页面不会删掉新字段
 *       }
 *     },
 *     updatedAt: number
 *   }
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'aifs:progress:v2';
  var LEGACY_STORAGE_KEY = 'aifs:progress:v1';
  var CHECKPOINT_FIELDS = {
    read: 'readAt',
    built: 'builtAt',
    ran: 'ranAt',
    evidence: 'evidenceAt'
  };
  var SOURCE_LIMIT = 40;
  var listeners = [];

  function emptyCheckpoints() {
    return { readAt: null, builtAt: null, ranAt: null, evidenceAt: null };
  }

  function emptyLesson() {
    return {
      answers: {},
      quizPassedAt: null,
      checkpoints: emptyCheckpoints(),
      checkpointSources: {},
      completedAt: null,
      completionSource: '',
      visitedAt: 0
    };
  }

  function emptyState() {
    return { schemaVersion: 2, lessons: {}, updatedAt: 0 };
  }

  function timestamp(value) {
    return Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;
  }

  function cleanSource(value) {
    return typeof value === 'string' ? value.trim().slice(0, SOURCE_LIMIT) : '';
  }

  function normalizeSources(raw, checkpoints) {
    var sources = {};
    if (!raw || typeof raw !== 'object') return sources;
    for (var name in CHECKPOINT_FIELDS) {
      var source = cleanSource(raw[name]);
      if (source && checkpoints[CHECKPOINT_FIELDS[name]]) sources[name] = source;
    }
    return sources;
  }

  function isRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function normalizeAnswers(raw) {
    var answers = {};
    if (!isRecord(raw)) return answers;
    Object.keys(raw).forEach(function (qid) {
      var answer = raw[qid];
      if (!isRecord(answer) || !Number.isInteger(answer.picked) || answer.picked < 0) return;
      answers[qid] = Object.assign({}, answer, { correct: answer.correct === true, t: timestamp(answer.t) || 0 });
    });
    return answers;
  }

  function normalizeLesson(raw, fromLegacy) {
    raw = isRecord(raw) ? raw : {};
    var checkpoints = isRecord(raw.checkpoints) ? raw.checkpoints : {};
    var legacyCompletion = timestamp(raw.completedAt);
    var lesson = Object.assign({}, raw, {
      answers: normalizeAnswers(raw.answers),
      quizPassedAt: timestamp(raw.quizPassedAt) || (fromLegacy ? legacyCompletion : null),
      checkpoints: Object.assign({}, checkpoints, {
        readAt: timestamp(checkpoints.readAt),
        builtAt: timestamp(checkpoints.builtAt),
        ranAt: timestamp(checkpoints.ranAt),
        evidenceAt: timestamp(checkpoints.evidenceAt)
      }),
      completedAt: legacyCompletion,
      completionSource: cleanSource(raw.completionSource) || (fromLegacy && legacyCompletion ? 'migrated-v1' : ''),
      visitedAt: timestamp(raw.visitedAt) || 0
    });
    lesson.checkpointSources = normalizeSources(raw.checkpointSources, lesson.checkpoints);
    if (typeof raw.quizVersion !== 'string' && typeof raw.quizVersion !== 'number') delete lesson.quizVersion;
    return lesson;
  }

  function normalizeState(raw, fromLegacy) {
    var state = emptyState();
    if (!raw || typeof raw !== 'object' || !raw.lessons || typeof raw.lessons !== 'object') return state;
    for (var path in raw.lessons) {
      if (!Object.prototype.hasOwnProperty.call(raw.lessons, path) || !isRecord(raw.lessons[path])) continue;
      state.lessons[path] = normalizeLesson(raw.lessons[path], fromLegacy);
    }
    state.updatedAt = timestamp(raw.updatedAt) || 0;
    return state;
  }

  // Keep the serialized snapshot so a failed edit cannot mutate the fallback.
  var lastSaved = null;
  var readable = true;

  function parseStored(raw) {
    try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  }

  function persistWithoutNotification(state) {
    if (!readable) return false;
    try {
      var raw = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, raw);
      lastSaved = raw;
      return true;
    } catch (_) {
      return false;
    }
  }

  function read() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var current = parseStored(raw);
      var legacy = current ? null : parseStored(localStorage.getItem(LEGACY_STORAGE_KEY));
    } catch (_) {
      readable = false;
      return normalizeState(parseStored(lastSaved), false);
    }
    readable = true;
    lastSaved = current ? raw : null;
    if (current) return normalizeState(current, false);
    if (!legacy) return emptyState();
    var migrated = normalizeState(legacy, true);
    if (!persistWithoutNotification(migrated)) lastSaved = JSON.stringify(migrated);
    return migrated;
  }

  function notify(state) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (_) {}
    }
  }

  function write(state) {
    state.schemaVersion = 2;
    state.updatedAt = Date.now();
    var saved = persistWithoutNotification(state);
    notify(saved ? state : read());
    return saved;
  }

  function ensureLesson(state, path) {
    if (!state.lessons[path]) state.lessons[path] = emptyLesson();
    else state.lessons[path] = normalizeLesson(state.lessons[path], false);
    return state.lessons[path];
  }

  function recordVisit(path) {
    if (!path) return;
    var state = read();
    ensureLesson(state, path).visitedAt = Date.now();
    write(state);
  }

  function recordAnswer(path, qid, picked, correct) {
    if (!path || !qid) return;
    var state = read();
    var lesson = ensureLesson(state, path);
    lesson.answers[qid] = { picked: picked, correct: !!correct, t: Date.now() };
    write(state);
  }

  function markQuizPassed(path) {
    if (!path) return;
    var state = read();
    var lesson = ensureLesson(state, path);
    if (lesson.quizPassedAt) return;
    lesson.quizPassedAt = Date.now();
    write(state);
  }

  function unmarkQuizPassed(path) {
    if (!path) return;
    var state = read();
    var lesson = ensureLesson(state, path);
    if (!lesson.quizPassedAt) return;
    lesson.quizPassedAt = null;
    write(state);
  }

  function setCheckpoint(path, checkpoint, complete, source) {
    var field = CHECKPOINT_FIELDS[checkpoint];
    if (!path || !field) return;
    var state = read();
    var lesson = ensureLesson(state, path);
    var done = complete !== false;
    var wasDone = !!lesson.checkpoints[field];
    var previous = lesson.checkpointSources[checkpoint] || '';
    var next = '';
    if (done) next = source === undefined && wasDone ? previous : cleanSource(source);
    if (done === wasDone && next === previous) return;
    if (done !== wasDone) lesson.checkpoints[field] = done ? Date.now() : null;
    if (next) lesson.checkpointSources[checkpoint] = next;
    else delete lesson.checkpointSources[checkpoint];
    write(state);
  }

  function toggleCheckpoint(path, checkpoint) {
    var field = CHECKPOINT_FIELDS[checkpoint];
    if (!path || !field) return;
    var lesson = getLessonProgress(path);
    setCheckpoint(path, checkpoint, !lesson.checkpoints[field]);
  }

  function setLessonComplete(path, done, source) {
    if (!path) return false;
    var state = read();
    var lesson = ensureLesson(state, path);
    if (!!lesson.completedAt === done) {
      // Another tab may have saved this change before its storage event arrived.
      var saved = readable;
      notify(state);
      return saved;
    }
    lesson.completedAt = done ? Date.now() : null;
    lesson.completionSource = done ? String(source || 'learner') : '';
    if (!done && !lesson.visitedAt && !lesson.quizPassedAt && !Object.keys(lesson.answers).length &&
        !Object.values(lesson.checkpoints).some(Boolean)) delete state.lessons[path];
    return write(state);
  }

  function markLessonComplete(path, source) {
    return setLessonComplete(path, true, source);
  }

  function unmarkLessonComplete(path) {
    return setLessonComplete(path, false);
  }

  function getLessonProgress(path) {
    if (!path) return null;
    var state = read();
    return state.lessons[path] ? normalizeLesson(state.lessons[path], false) : emptyLesson();
  }

  function isLessonComplete(path) {
    var progress = getLessonProgress(path);
    return !!(progress && progress.completedAt);
  }

  function hasLessonActivity(path) {
    var progress = getLessonProgress(path);
    if (!progress) return false;
    var checkpoints = progress.checkpoints || emptyCheckpoints();
    return !!(
      progress.visitedAt ||
      progress.quizPassedAt ||
      progress.completedAt ||
      Object.keys(progress.answers || {}).length ||
      checkpoints.readAt || checkpoints.builtAt || checkpoints.ranAt || checkpoints.evidenceAt
    );
  }

  function countCompletedFromUrls(urls) {
    var state = read();
    var n = 0;
    for (var i = 0; i < urls.length; i++) {
      var path = extractPath(urls[i]);
      if (path && state.lessons[path] && state.lessons[path].completedAt) n++;
    }
    return n;
  }

  function extractPath(url) {
    if (!url) return '';
    var match = String(url).match(/(phases\/[^/]+\/[^/]+)\/?/);
    return match ? match[1] : '';
  }

  function completedLessonPaths(snapshot) {
    var state = snapshot || read();
    var paths = [];
    for (var path in state.lessons) {
      if (Object.prototype.hasOwnProperty.call(state.lessons, path) && state.lessons[path].completedAt) paths.push(path);
    }
    return paths;
  }

  function lastVisited(prefix, accept) {
    var state = read();
    var last = null;
    var at = 0;
    for (var path in state.lessons) {
      if (!Object.prototype.hasOwnProperty.call(state.lessons, path)) continue;
      if (prefix && path.indexOf(prefix) !== 0) continue;
      if (accept && !accept(path)) continue;
      var visited = state.lessons[path].visitedAt || 0;
      if (visited > at) {
        at = visited;
        last = path;
      }
    }
    return last;
  }

  function totalCompleted() {
    var state = read();
    var n = 0;
    for (var path in state.lessons) {
      if (state.lessons[path].completedAt) n++;
    }
    return n;
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      lastSaved = null;
    } catch (_) {}
    notify(read());
  }

  function onChange(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      var index = listeners.indexOf(fn);
      if (index >= 0) listeners.splice(index, 1);
    };
  }

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY && event.key !== LEGACY_STORAGE_KEY) return;
    notify(read());
  });

  function earliest(a, b) {
    return a && b ? Math.min(a, b) : a || b || null;
  }

  function hasQuizRecord(lesson) {
    return !!lesson.quizPassedAt || Object.keys(lesson.answers).length > 0;
  }

  function lastQuizActivity(lesson) {
    return Object.keys(lesson.answers).reduce(function (latest, qid) {
      return Math.max(latest, lesson.answers[qid].t);
    }, lesson.quizPassedAt || 0);
  }

  // 题号按位置生成，换了题目版本后同一题号指向另一道题。
  // 所以版本不同时答案、通过时间和版本号整组取自最近作答的一侧，不逐题混合。
  function mergeQuiz(local, remote) {
    var from = null;
    if (!hasQuizRecord(remote)) from = local;
    else if (!hasQuizRecord(local)) from = remote;
    else if (String(local.quizVersion || '') !== String(remote.quizVersion || '')) {
      from = lastQuizActivity(remote) > lastQuizActivity(local) ? remote : local;
    }
    if (from) return { answers: from.answers, quizPassedAt: from.quizPassedAt, quizVersion: from.quizVersion };

    var answers = Object.assign({}, remote.answers, local.answers);
    Object.keys(remote.answers).forEach(function (qid) {
      if (remote.answers[qid].t > answers[qid].t) answers[qid] = remote.answers[qid];
    });
    return {
      answers: answers,
      quizPassedAt: earliest(local.quizPassedAt, remote.quizPassedAt),
      quizVersion: local.quizVersion
    };
  }

  function mergeLesson(local, remote) {
    // 先保留双方全部字段（同名未知字段以本机为准），再对已知字段定义冲突规则。
    var merged = Object.assign({}, remote, local, mergeQuiz(local, remote));
    if (merged.quizVersion === undefined) delete merged.quizVersion;

    merged.checkpoints = Object.assign({}, remote.checkpoints, local.checkpoints);
    merged.checkpointSources = {};
    for (var name in CHECKPOINT_FIELDS) {
      var field = CHECKPOINT_FIELDS[name];
      var at = earliest(local.checkpoints[field], remote.checkpoints[field]);
      merged.checkpoints[field] = at;
      // 来源说明的是那一次记录，跟着被采用的时间走。
      var source = (at === local.checkpoints[field] && local.checkpointSources[name]) ||
        (at === remote.checkpoints[field] && remote.checkpointSources[name]);
      if (source) merged.checkpointSources[name] = source;
    }

    merged.completedAt = earliest(local.completedAt, remote.completedAt);
    merged.completionSource = (merged.completedAt === local.completedAt && local.completionSource) ||
      (merged.completedAt === remote.completedAt && remote.completionSource) || '';
    merged.visitedAt = Math.max(local.visitedAt, remote.visitedAt);
    return merged;
  }

  /**
   * 合并两份进度。只在一侧出现的课程和字段原样保留；两侧都有时：
   * - completedAt、quizPassedAt、各检查点：完成不可撤销，取较早一次的时间和来源。
   * - answers：同一题目版本内逐题取较新的作答；版本不同见 mergeQuiz。
   * - visitedAt：取较新值。
   */
  function mergeStates(local, remote) {
    local = normalizeState(local, false);
    remote = normalizeState(remote, false);
    var merged = emptyState();
    merged.updatedAt = Math.max(local.updatedAt, remote.updatedAt);
    merged.lessons = Object.assign({}, remote.lessons, local.lessons);
    Object.keys(remote.lessons).forEach(function (path) {
      if (Object.prototype.hasOwnProperty.call(local.lessons, path)) {
        merged.lessons[path] = mergeLesson(local.lessons[path], remote.lessons[path]);
      }
    });
    return merged;
  }

  // --- File System Access API: remember a save location across sessions ---
  // On Chrome/Edge the user picks a save file once; the handle is persisted
  // in IndexedDB so later exports overwrite the same file without re-prompting.
  var FS_DB = 'aifs:fs';
  var FS_STORE = 'handles';
  var FS_KEY = 'progress-export';

  function openFSDB() {
    return new Promise(function (resolve) {
      if (!window.indexedDB) { resolve(null); return; }
      try {
        var req = indexedDB.open(FS_DB, 1);
        req.onupgradeneeded = function () {
          if (!req.result.objectStoreNames.contains(FS_STORE)) {
            req.result.createObjectStore(FS_STORE);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
  }

  function getStoredHandle() {
    return openFSDB().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(FS_STORE, 'readonly');
          var req = tx.objectStore(FS_STORE).get(FS_KEY);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }

  function setStoredHandle(handle) {
    return openFSDB().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(FS_STORE, 'readwrite');
          tx.objectStore(FS_STORE).put(handle, FS_KEY);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    });
  }

  async function canAutoExport() {
    if (!window.showSaveFilePicker) return false;
    try {
      var handle = await getStoredHandle();
      if (!handle) return false;
      if (!handle.queryPermission) return false;
      return await handle.queryPermission({ mode: 'readwrite' }) === 'granted';
    } catch (e) {
      return false;
    }
  }

  async function writeHandle(handle, text) {
    var writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
  }

  var SCHEMA_VERSION = 1;

  function dateStamp() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  // Wrap the raw localStorage state with schema metadata for export.
  function buildExportPayload(state) {
    return {
      schema: 'aifs:progress',
      version: SCHEMA_VERSION,
      exportedAt: Date.now(),
      lessons: state.lessons,
      updatedAt: state.updatedAt
    };
  }
  function legacyDownload(json) {
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'aifs-progress-' + dateStamp() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Export progress as JSON. Returns a Promise<boolean>.
   * On Chrome/Edge uses the File System Access API so the user can pick a
   * save location; the chosen file handle is remembered in IndexedDB and
   * overwritten on later exports. Falls back to a normal download where the
   * API is unavailable. Returns false if the user cancels the picker.
   */
  async function exportJSON(silent, forcePicker) {
    var state = read();
    var payload = buildExportPayload(state);
    var json = JSON.stringify(payload, null, 2);

    if (window.showSaveFilePicker) {
      try {
        var handle = forcePicker ? null : await getStoredHandle();
        if (handle) {
          var perm = handle.queryPermission
            ? await handle.queryPermission({ mode: 'readwrite' })
            : 'prompt';
          if (perm === 'granted') {
            await writeHandle(handle, json);
            return true;
          }
          if (!silent && perm === 'prompt' && handle.requestPermission) {
            var granted = await handle.requestPermission({ mode: 'readwrite' });
            if (granted === 'granted') {
              await writeHandle(handle, json);
              return true;
            }
            // denied -> fall through to picker
          } else if (silent) {
            // Silent mode: have a handle but permission not granted -> skip.
            return false;
          }
        }
        if (silent) return false; // no stored handle in silent mode -> skip
        handle = await window.showSaveFilePicker({
          suggestedName: 'aifs-progress-' + dateStamp() + '.json',
          types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
        });
        await writeHandle(handle, json);
        await setStoredHandle(handle);
        return true;
      } catch (e) {
        if (e && e.name === 'AbortError') return false; // user cancelled
        // other error -> fall through to legacy download
      }
    }

    var ok = legacyDownload(json);
    return ok;
  }

  /**
   * Parse an imported JSON string and merge it into local state.
   * Returns true on success, false if the input is invalid.
   */
  // Returns { ok: true } on success, or { ok: false, error: '...' } on failure.
  function importJSON(text) {
    var remote;
    try {
      // 导入文件不可信：丢掉会改写对象原型的键。
      remote = JSON.parse(text, function (key, value) { return key === '__proto__' ? undefined : value; });
    } catch (e) {
      return { ok: false, error: 'JSON 解析失败：文件内容不是有效的 JSON。' };
    }
    if (!remote || typeof remote !== 'object') {
      return { ok: false, error: '文件结构不正确：缺少 lessons 对象。' };
    }
    // Accept both wrapped (with schema/version) and raw localStorage dumps.
    var version = remote.version;
    var lessons = remote.lessons;
    if (!lessons && remote.schema === 'aifs:progress') {
      // Wrapped payload but missing lessons -> corrupt
      return { ok: false, error: '文件已损坏：缺少 lessons 对象。' };
    }
    if (!lessons) {
      return { ok: false, error: '文件结构不正确：缺少 lessons 对象。' };
    }
    if (version != null && version !== SCHEMA_VERSION) {
      return { ok: false, error: '版本不匹配：文件版本为 v' + version + '，当前支持 v' + SCHEMA_VERSION + '。' };
    }
    if (typeof lessons !== 'object' || Array.isArray(lessons)) {
      return { ok: false, error: '文件结构不正确：lessons 必须是对象。' };
    }
    try {
      var local = read();
      var merged = mergeStates(local, { lessons: lessons, updatedAt: remote.updatedAt || 0 });
      if (!write(merged)) {
        return { ok: false, error: '导入失败：浏览器无法保存进度。' };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: '导入失败：无法合并或保存进度。' };
    }
  }
  window.AIFSProgress = {
    recordVisit: recordVisit,
    recordAnswer: recordAnswer,
    markQuizPassed: markQuizPassed,
    unmarkQuizPassed: unmarkQuizPassed,
    setCheckpoint: setCheckpoint,
    toggleCheckpoint: toggleCheckpoint,
    markLessonComplete: markLessonComplete,
    unmarkLessonComplete: unmarkLessonComplete,
    getLessonProgress: getLessonProgress,
    isLessonComplete: isLessonComplete,
    hasLessonActivity: hasLessonActivity,
    countCompletedFromUrls: countCompletedFromUrls,
    extractPath: extractPath,
    completedLessonPaths: completedLessonPaths,
    lastVisited: lastVisited,
    totalCompleted: totalCompleted,
    reset: reset,
    exportJSON: exportJSON,
    canAutoExport: canAutoExport,
    importJSON: importJSON,
    mergeStates: mergeStates,
    onChange: onChange,
  };
}());
