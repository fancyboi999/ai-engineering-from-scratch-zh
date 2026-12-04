(function (root, factory) {
  'use strict';
  var start = root && root.AIFSStart;
  if (!start && typeof module === 'object' && module.exports && typeof require === 'function') {
    start = require('./start-guide.js');
  }
  var api = factory(root, start);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AIFSPlacement = api;
}(typeof window !== 'undefined' ? window : this, function (root, Start) {
  'use strict';

  var PER_ANCHOR = 2;
  var FETCH_TIMEOUT_MS = 15000;
  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  var STAGE_RANK = { check: 0, post: 1 };

  function validQuestion(q) {
    if (!q || typeof q !== 'object') return false;
    if (typeof q.question !== 'string' || !q.question.trim()) return false;
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > LETTERS.length) return false;
    for (var i = 0; i < q.options.length; i++) {
      var option = q.options[i];
      if (typeof option !== 'string' && typeof option !== 'number') return false;
      if (!String(option).trim()) return false;
    }
    return typeof q.correct === 'number' && Math.floor(q.correct) === q.correct &&
      q.correct >= 0 && q.correct < q.options.length;
  }

  function quizItems(data) {
    var source = data && (Array.isArray(data) ? data : data.questions);
    return Array.isArray(source) ? source : [];
  }

  function pickQuestions(data, count) {
    var limit = typeof count === 'number' ? count : PER_ANCHOR;
    var ranked = quizItems(data).filter(validQuestion).map(function (q, index) {
      return { q: q, index: index, rank: STAGE_RANK.hasOwnProperty(q.stage) ? STAGE_RANK[q.stage] : 2 };
    });
    ranked.sort(function (a, b) { return a.rank - b.rank || a.index - b.index; });
    return ranked.slice(0, limit).map(function (item) {
      return {
        question: item.q.question.trim(),
        options: item.q.options.map(String),
        correct: item.q.correct,
        explanation: typeof item.q.explanation === 'string' ? item.q.explanation.trim() : '',
        stage: item.q.stage || ''
      };
    });
  }

  function buildQueue(anchors, quizzes) {
    var items = [];
    var dropped = [];
    var titles = {};
    (anchors || []).forEach(function (anchor) {
      var data = quizzes ? quizzes[anchor.lesson] : null;
      var picked = data ? pickQuestions(data, PER_ANCHOR) : [];
      if (!picked.length) {
        dropped.push(anchor);
        return;
      }
      var title = data && typeof data.title === 'string' ? data.title.split(/\s[\u2014\u2013:-]\s|:\s|\uff1a|\s*\u2014\u2014\s*/)[0].trim() : '';
      if (title) titles[anchor.lesson] = title;
      picked.forEach(function (question, slot) {
        items.push({ phase: anchor.phase, name: anchor.name, lesson: anchor.lesson, slot: slot, of: picked.length, question: question });
      });
    });
    return { items: items, dropped: dropped, titles: titles };
  }

  function recordAnswer(answers, phase, right) {
    var next = {};
    Object.keys(answers || {}).forEach(function (key) {
      next[key] = { right: answers[key].right, total: answers[key].total };
    });
    var got = next[phase] || { right: 0, total: 0 };
    next[phase] = { right: got.right + (right ? 1 : 0), total: got.total + 1 };
    return next;
  }

  function scoreAnswers(records) {
    return (records || []).reduce(function (answers, record) {
      return recordAnswer(answers, record.phase, record.right);
    }, {});
  }

  function stopIndex(items, answers) {
    var list = items || [];
    for (var i = 0; i < list.length; i++) {
      var got = answers && answers[list[i].phase];
      if (got && got.right < got.total) {
        var last = i;
        while (last + 1 < list.length && list[last + 1].phase === list[i].phase) last++;
        return last;
      }
    }
    return list.length - 1;
  }

  function plannedTotal(items, answers) {
    return stopIndex(items, answers) + 1;
  }

  function isFinished(items, answers, index) {
    return index >= stopIndex(items, answers);
  }

  function anchorFor(phase) {
    var anchors = (Start && Start.PLACEMENT) || [];
    for (var i = 0; i < anchors.length; i++) if (anchors[i].phase === phase) return anchors[i];
    return null;
  }

  function phaseLabel(phase) {
    return '阶段 ' + (phase < 10 ? '0' : '') + phase;
  }

  function sourceUrls(path) {
    var source = root && root.AIFSContentSource;
    if (source && source.repoUrl) {
      var primary = source.repoUrl(path);
      return [primary, source.rawRepoUrl ? source.rawRepoUrl(path) : primary];
    }
    var host = root && root.location ? root.location.hostname : '';
    var local = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
    var configured = (root && root.__AIFS_SOURCE) || {};
    var owner = /^[A-Za-z0-9-]+$/.test(configured.owner || '') ? configured.owner : 'fancyboi999';
    var repo = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(configured.repo || '') ? configured.repo : 'ai-engineering-from-scratch-zh';
    var ref = /^[A-Za-z0-9_-][A-Za-z0-9._/-]*$/.test(configured.revision || '') && configured.revision.indexOf('..') < 0
      ? configured.revision
      : 'main';
    var raw = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + ref + '/' + path;
    return local ? ['../' + path, raw] : [raw, raw];
  }

  function fetchJson(path) {
    var urls = sourceUrls(path);
    var options = urls[0].indexOf('../') === 0 ? { cache: 'no-store' } : undefined;
    function get(url) {
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS) : null;
      var opts = Object.assign({}, options || {}, controller ? { signal: controller.signal } : {});
      return root.fetch(url, opts).then(function (res) {
        if (!res.ok) throw new Error('fetch-failed');
        return res.json();
      }).then(function (data) {
        if (timer) clearTimeout(timer);
        return data;
      }, function (error) {
        if (timer) clearTimeout(timer);
        throw error;
      });
    }
    return get(urls[0]).catch(function (error) {
      if (urls[1] === urls[0]) throw error;
      return get(urls[1]);
    });
  }

  function loadQueue() {
    var anchors = (Start && Start.PLACEMENT) || [];
    return Promise.all(anchors.map(function (anchor) {
      return fetchJson(anchor.lesson + '/quiz.json').then(function (data) {
        return { lesson: anchor.lesson, data: data };
      }, function () {
        return { lesson: anchor.lesson, data: null };
      });
    })).then(function (loaded) {
      var quizzes = {};
      loaded.forEach(function (entry) { quizzes[entry.lesson] = entry.data; });
      return buildQueue(anchors, quizzes);
    });
  }

  function h(tag, attrs, children) {
    var node = root.document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === 'text') node.textContent = value;
      else if (key === 'className') node.className = value;
      else if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    });
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'string' ? root.document.createTextNode(child) : child);
    });
    return node;
  }

  function lessonHref(path) {
    return Start && Start.lessonUrl ? Start.lessonUrl(path) : 'lesson?path=' + encodeURIComponent(path);
  }

  function droppedLine(dropped) {
    if (!dropped.length) return null;
    var names = dropped.map(function (anchor) { return anchor.name; }).join('、');
    return h('p', { className: 'placement-notice', role: 'note', text: names + ' 的题目没能加载，已跳过，按未检查处理。' });
  }

  function mount(el) {
    Start = Start || root.AIFSStart || null;
    if (!el || !Start) return null;
    if (el.__aifsPlacement) return el.__aifsPlacement;
    var uid = 'placement-' + Math.random().toString(36).slice(2, 8);
    var state = { queue: null, index: 0, answers: {}, loading: false };

    el.classList.add('placement');
    el.setAttribute('data-placement', 'ready');

    function screen(name, children) {
      el.setAttribute('data-screen', name);
      el.textContent = '';
      children.forEach(function (child) { if (child) el.appendChild(child); });
    }

    function focusFirst(selector) {
      var target = el.querySelector(selector);
      if (target) target.focus({ preventScroll: true });
      if (target && el.getBoundingClientRect) {
        var rect = el.getBoundingClientRect();
        if (rect.top < 0 || rect.top > (root.innerHeight || 0) * 0.6) el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    }

    function renderStart(note) {
      var saved = Start && Start.getPlacement ? Start.getPlacement() : null;
      var anchors = (Start && Start.PLACEMENT) || [];
      var count = anchors.length * PER_ANCHOR;
      var savedAnchor = saved ? anchorFor(saved.phase) : null;
      var savedBlock = saved ? h('div', { className: 'placement-saved' }, [
        h('span', { className: 'placement-label', text: '上次结果' }),
        h('p', { className: 'placement-saved-title' }, [
          '从 ',
          h('a', { href: lessonHref(saved.start), text: savedAnchor ? savedAnchor.name : '保存的那节课' }),
          ' 开始'
        ]),
        h('p', { className: 'placement-saved-meta', text: anchors.length + ' 个阶段中已掌握 ' + (saved.known || []).length + ' 个。' })
      ]) : null;

      screen('start', [
        h('div', { className: 'placement-head' }, [
          h('span', { className: 'placement-label', text: '水平测试' }),
          h('h2', { className: 'placement-title', id: uid + '-title', tabindex: '-1', text: '跳过你已经会的' })
        ]),
        h('p', { className: 'placement-lede', text: '回答 ' + count + ' 道取自课程的小题，大约 10 分钟。某个阶段的题全部答对就算已掌握，你从第一个没全对的阶段开始学。' }),
        h('ul', { className: 'placement-facts' }, [
          h('li', { text: count + ' 道题' }),
          h('li', { text: '约 10 分钟' }),
          h('li', { text: '答案只留在这个浏览器里，不会上传。' })
        ]),
        savedBlock,
        note ? h('p', { className: 'placement-notice', role: 'alert', text: note }) : null,
        h('div', { className: 'placement-actions' }, [
          h('button', { type: 'button', className: 'placement-btn placement-btn--primary', 'data-action': 'start', onclick: begin, text: saved ? '重新测试' : '开始测试' })
        ])
      ]);
    }

    function renderLoading() {
      screen('loading', [
        h('div', { className: 'placement-head' }, [
          h('span', { className: 'placement-label', text: '水平测试' }),
          h('p', { className: 'placement-loading', role: 'status', text: '正在加载题目…' })
        ])
      ]);
    }

    function renderFailed() {
      screen('failed', [
        h('div', { className: 'placement-head' }, [
          h('span', { className: 'placement-label', text: '水平测试' }),
          h('h2', { className: 'placement-title', tabindex: '-1', text: '题目没能加载' })
        ]),
        h('p', { className: 'placement-lede', role: 'alert', text: '请检查网络后重试。这次没有保存任何结果。' }),
        h('div', { className: 'placement-actions' }, [
          h('button', { type: 'button', className: 'placement-btn placement-btn--primary', 'data-action': 'retry', onclick: begin, text: '重试' })
        ])
      ]);
      focusFirst('[data-action="retry"]');
    }

    function begin() {
      if (state.loading) return;
      state.loading = true;
      renderLoading();
      loadQueue().then(function (queue) {
        state.loading = false;
        if (!queue.items.length) {
          renderFailed();
          return;
        }
        state.queue = queue;
        state.index = 0;
        state.answers = {};
        renderQuestion();
        focusFirst('.placement-option');
      }, function () {
        state.loading = false;
        renderFailed();
      });
    }

    function renderQuestion() {
      var items = state.queue.items;
      var item = items[state.index];
      var q = item.question;
      var total = plannedTotal(items, state.answers);
      var qid = uid + '-q' + state.index;
      var options = q.options.map(function (text, i) {
        return h('button', {
          type: 'button',
          className: 'placement-option',
          role: 'radio',
          'aria-checked': 'false',
          tabindex: i === 0 ? '0' : '-1',
          'data-index': String(i),
          onclick: function () { choose(i); }
        }, [
          h('span', { className: 'placement-option-key', 'aria-hidden': 'true', text: LETTERS[i] }),
          h('span', { className: 'placement-option-text', text: text }),
          h('span', { className: 'placement-option-mark' })
        ]);
      });
      var group = h('div', { className: 'placement-options', role: 'radiogroup', 'aria-labelledby': qid, onkeydown: onArrow }, options);

      screen('question', [
        h('div', { className: 'placement-progress' }, [
          h('span', { className: 'placement-label', text: phaseLabel(item.phase) + ' / ' + item.name }),
          h('span', { className: 'placement-count', 'data-role': 'count', text: '第 ' + (state.index + 1) + ' / ' + total + ' 题' })
        ]),
        h('div', { className: 'placement-bar', 'aria-hidden': 'true' }, [
          h('span', { className: 'placement-bar-fill', 'data-role': 'bar', style: 'transform: scaleX(' + (state.index / total).toFixed(4) + ')' })
        ]),
        state.index === 0 ? droppedLine(state.queue.dropped) : null,
        h('p', { className: 'placement-question', id: qid, text: q.question }),
        group,
        h('div', { className: 'placement-feedback', 'data-role': 'feedback', role: 'status', 'aria-live': 'polite' }),
        h('div', { className: 'placement-actions placement-actions--question', 'data-role': 'actions' }, [
          h('button', { type: 'button', className: 'placement-btn placement-btn--ghost', 'data-action': 'skip', onclick: function () { choose(-1); }, text: '不知道' })
        ])
      ]);
    }

    function onArrow(event) {
      var keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      var buttons = Array.prototype.slice.call(el.querySelectorAll('.placement-option'));
      var current = buttons.indexOf(root.document.activeElement);
      if (current < 0 || buttons[current].disabled) return;
      var next = null;
      if (keys[event.key]) next = (current + keys[event.key] + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      if (next === null) return;
      event.preventDefault();
      buttons.forEach(function (button, i) { button.setAttribute('tabindex', i === next ? '0' : '-1'); });
      buttons[next].focus();
    }

    function choose(picked) {
      var items = state.queue.items;
      var item = items[state.index];
      var q = item.question;
      var buttons = Array.prototype.slice.call(el.querySelectorAll('.placement-option'));
      if (!buttons.length || buttons[0].disabled) return;
      var right = picked === q.correct;
      state.answers = recordAnswer(state.answers, item.phase, right);

      buttons.forEach(function (button, i) {
        button.disabled = true;
        button.setAttribute('aria-checked', i === picked ? 'true' : 'false');
        var mark = button.querySelector('.placement-option-mark');
        if (i === q.correct) {
          button.classList.add('is-correct');
          mark.textContent = '正确答案';
        }
        if (i === picked && !right) {
          button.classList.add('is-wrong');
          mark.textContent = '你的选择';
        }
        if (i === picked) button.classList.add('is-picked');
      });

      var finished = isFinished(items, state.answers, state.index);
      var total = plannedTotal(items, state.answers);
      var left = total - state.index - 1;
      el.querySelector('[data-role="count"]').textContent = '第 ' + (state.index + 1) + ' / ' + total + ' 题';
      el.querySelector('[data-role="bar"]').style.transform = 'scaleX(' + ((state.index + 1) / total).toFixed(4) + ')';

      var verdict = right ? '答对了。' : picked < 0 ? '已跳过，按答错计。' : '这题没答对。';
      var answerLine = right ? null : '正确答案是 ' + LETTERS[q.correct] + '：' + q.options[q.correct];
      var stopping = total < items.length;
      var after = finished
        ? '这是你需要回答的最后一题。'
        : (stopping ? '本阶段还剩 ' + left + ' 题，之后给出结果。' : '还剩 ' + left + ' 题。');
      var feedback = el.querySelector('[data-role="feedback"]');
      feedback.textContent = '';
      feedback.classList.add(right ? 'is-right' : 'is-miss');
      [
        h('p', { className: 'placement-verdict', text: verdict }),
        answerLine ? h('p', { className: 'placement-answer', text: answerLine }) : null,
        q.explanation ? h('p', { className: 'placement-explain', text: q.explanation }) : null,
        h('p', { className: 'placement-left', text: after })
      ].forEach(function (node) { if (node) feedback.appendChild(node); });

      var actions = el.querySelector('[data-role="actions"]');
      actions.textContent = '';
      var next = h('button', {
        type: 'button',
        className: 'placement-btn placement-btn--primary',
        'data-action': finished ? 'result' : 'next',
        onclick: function () {
          if (finished) finish();
          else {
            state.index += 1;
            renderQuestion();
            focusFirst('.placement-option');
          }
        },
        text: finished ? '查看起点' : '下一题'
      });
      actions.appendChild(next);
      el.setAttribute('data-screen', 'feedback');
      next.focus({ preventScroll: true });
      if (next.scrollIntoView && next.getBoundingClientRect) {
        var rect = next.getBoundingClientRect();
        if (rect.bottom > (root.innerHeight || rect.bottom)) next.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      }
    }

    function finish() {
      var result = Start.placementFrom(state.answers);
      if (Start.setPlacement) Start.setPlacement(result);
      if (Start.setLevel) Start.setLevel('builder');
      try {
        root.document.dispatchEvent(new root.CustomEvent('aifs:placement', { detail: result }));
      } catch (_) {}
      renderResult(result);
    }

    function renderResult(result) {
      var anchors = (Start && Start.PLACEMENT) || [];
      var known = result.known || [];
      var title = state.queue && state.queue.titles[result.start];
      var rows = anchors.map(function (anchor) {
        var status = 'ahead';
        var tag = '未检查';
        var got = state.answers[anchor.phase];
        if (known.indexOf(anchor.phase) >= 0 || (got && got.total && got.right === got.total)) { status = 'known'; tag = '已掌握'; }
        if (anchor.phase === result.phase && !result.done) { status = 'start'; tag = '从这里开始'; }
        return h('li', { className: 'placement-phase is-' + status }, [
          h('span', { className: 'placement-phase-num', text: phaseLabel(anchor.phase) }),
          h('a', { className: 'placement-phase-name', href: lessonHref(anchor.lesson), text: anchor.name }),
          h('span', { className: 'placement-phase-tag', text: tag })
        ]);
      });

      var summary = result.done
        ? '每道题都答对了。可以从' + result.name + '开始，也可以选一个目标直接做项目。'
        : known.length
          ? '你已掌握 ' + known.length + ' 个阶段。' + result.name + '是第一个有缺口的阶段。'
          : result.name + '是第一个有缺口的阶段，所以从头开始。';

      screen('result', [
        h('div', { className: 'placement-head' }, [
          h('span', { className: 'placement-label', text: '你的结果' }),
          h('h2', { className: 'placement-title', tabindex: '-1', text: '从' + result.name + '开始' })
        ]),
        h('p', { className: 'placement-lede', text: summary }),
        h('div', { className: 'placement-actions' }, [
          h('a', { className: 'placement-btn placement-btn--primary', 'data-action': 'open', href: lessonHref(result.start), text: '打开《' + (title || (anchorFor(result.phase) || {}).title || result.name) + '》' }),
          h('button', { type: 'button', className: 'placement-btn placement-btn--ghost', 'data-action': 'retake', onclick: begin, text: '重新测试' })
        ]),
        h('ol', { className: 'placement-phases', 'aria-label': '阶段' }, rows),
        h('p', { className: 'placement-note', text: '标为已掌握的阶段照样开放，随时可以回看。结果只保存在这个浏览器里。' })
      ]);
      focusFirst('.placement-title');
    }

    renderStart();
    var handle = { el: el, start: begin };
    el.__aifsPlacement = handle;
    return handle;
  }

  function autoMount() {
    var el = root.document.getElementById('placementCheck');
    if (el) mount(el);
  }

  if (root && root.document && root.document.getElementById) {
    if (root.document.readyState === 'complete') autoMount();
    else root.document.addEventListener('DOMContentLoaded', autoMount);
  }

  return {
    PER_ANCHOR: PER_ANCHOR,
    mount: mount,
    validQuestion: validQuestion,
    pickQuestions: pickQuestions,
    buildQueue: buildQueue,
    recordAnswer: recordAnswer,
    scoreAnswers: scoreAnswers,
    stopIndex: stopIndex,
    plannedTotal: plannedTotal,
    isFinished: isFinished,
    sourceUrls: sourceUrls
  };
}));
