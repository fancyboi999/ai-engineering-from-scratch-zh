(function (root) {
  'use strict';

  // 卡片也挂在 /lessons/<phase>/<lesson>/ 预渲染页上，相对地址会解析到课程目录下，所以用站点根地址。
  var START_PAGE = '/learning-paths.html';
  var LESSON_PATH = /(phases\/[^/?#]+\/[^/?#]+)\/?$/;

  function phaseList(phases) {
    if (phases !== undefined) return Array.isArray(phases) ? phases : [];
    return typeof PHASES !== 'undefined' && Array.isArray(PHASES) ? PHASES : [];
  }

  function lessonIndex(phases) {
    var list = [];
    var source = phaseList(phases);
    for (var i = 0; i < source.length; i++) {
      var lessons = source[i].lessons || [];
      for (var j = 0; j < lessons.length; j++) {
        var match = String(lessons[j].url || '').match(LESSON_PATH);
        if (match) list.push({ path: match[1], name: lessons[j].name || '' });
      }
    }
    return list;
  }

  function titleFromSlug(path) {
    var slug = String(path || '').split('/').pop().replace(/^\d+-/, '').replace(/-/g, ' ');
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  function knownLessons(start) {
    var known = (start.BEGINNER || []).slice();
    if (start.SETUP) known.push(start.SETUP);
    if (start.PYTHON_PREP) known.push(start.PYTHON_PREP);
    return known;
  }

  function lessonTitle(path, start, phases) {
    var known = knownLessons(start);
    for (var k = 0; k < known.length; k++) if (known[k].path === path) return known[k].title;
    var index = lessonIndex(phases);
    for (var i = 0; i < index.length; i++) if (index[i].path === path && index[i].name) return index[i].name;
    return titleFromSlug(path);
  }

  function lessonMinutes(path, start) {
    var known = knownLessons(start);
    for (var k = 0; k < known.length; k++) if (known[k].path === path) return known[k].minutes || null;
    return null;
  }

  function pageHref(href) {
    if (!href) return '';
    if (/[.?#]/.test(href) || /^[a-z]+:/i.test(href)) return href;
    return href + '.html';
  }

  function isDone(progress, path) {
    return Boolean(path && progress && progress.isLessonComplete && progress.isLessonComplete(path));
  }

  function nextOpenAfter(path, progress, phases) {
    var index = lessonIndex(phases);
    var at = -1;
    for (var i = 0; i < index.length; i++) if (index[i].path === path) { at = i; break; }
    if (at < 0) return null;
    for (var n = at + 1; n < index.length; n++) if (!isDone(progress, index[n].path)) return index[n].path;
    return null;
  }

  function resolve(start, progress, phases) {
    if (!start || !start.nextStep) return null;
    var step = start.nextStep(progress);
    if (!step) return null;
    var result = { level: step.level, path: step.path || null, title: step.title || '', minutes: step.minutes || null, reason: step.reason || '', href: '' };
    if (step.goal && step.reason) result.reason = '你的目标「' + step.reason + '」的下一步。';
    if (result.path && isDone(progress, result.path)) {
      var after = nextOpenAfter(result.path, progress, phases);
      result.title = '';
      result.minutes = null;
      if (after) {
        result.path = after;
        result.reason = '你学完那节课之后的下一节。';
      } else {
        result.path = null;
        result.href = step.level === 'advanced' ? '/catalog.html' : START_PAGE;
        result.reason = step.level === 'advanced' ? '搜索全部课程。' : '选一选接下来学什么。';
      }
    }
    if (result.path) {
      if (!result.title) result.title = lessonTitle(result.path, start, phases);
      if (!result.minutes) result.minutes = lessonMinutes(result.path, start);
      result.href = start.lessonUrl ? start.lessonUrl(result.path) : '/lessons/' + result.path.replace(/^phases\//, '') + '/';
    } else {
      if (!result.href) result.href = step.href || START_PAGE;
      result.href = pageHref(result.href);
      if (!result.title) result.title = result.href === '/catalog.html' ? '打开课程表' : '选一个目标';
    }
    return result;
  }

  function node(doc, tag, className, text) {
    var el = doc.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function startApi() {
    return root.AIFSStart || null;
  }

  function step(opts) {
    return resolve(startApi(), root.AIFSProgress || null, opts && opts.phases);
  }

  function placementLink(doc) {
    var link = node(doc, 'a', 'next-step-new next-step-placement', '做水平测试（约 10 分钟）');
    link.href = START_PAGE + '#placementCheck';
    link.appendChild(node(doc, 'span', 'next-step-arrow', '→')).setAttribute('aria-hidden', 'true');
    return link;
  }

  function draw(el, opts) {
    var doc = el.ownerDocument;
    var start = startApi();
    var current = opts.current || '';
    var level = start && start.getLevel ? start.getLevel() : null;
    el.textContent = '';
    el.classList.remove('next-step--new');
    if (!start) {
      el.hidden = true;
      return null;
    }
    if (!level) {
      el.hidden = false;
      el.classList.add('next-step--new');
      var newLink = node(doc, 'a', 'next-step-new');
      newLink.href = START_PAGE;
      newLink.appendChild(node(doc, 'span', '', '第一次来？先选从哪里开始'));
      newLink.appendChild(node(doc, 'span', 'next-step-arrow', '→')).setAttribute('aria-hidden', 'true');
      el.appendChild(newLink);
      el.appendChild(placementLink(doc));
      return null;
    }
    var result = step(opts);
    if (!result || (current && result.path === current)) {
      el.hidden = true;
      return result;
    }
    el.hidden = false;
    el.setAttribute('data-level', result.level);
    el.appendChild(node(doc, 'p', 'next-step-label', '你的下一步'));
    var main = node(doc, 'a', 'next-step-main');
    main.href = result.href;
    var head = node(doc, 'span', 'next-step-head');
    head.appendChild(node(doc, 'span', 'next-step-title', result.title));
    if (result.minutes) head.appendChild(node(doc, 'span', 'next-step-time', result.minutes + ' 分钟'));
    main.appendChild(head);
    if (result.reason) main.appendChild(node(doc, 'span', 'next-step-reason', result.reason));
    var go = node(doc, 'span', 'next-step-go', result.path ? '打开课程 ' : '打开 ');
    go.appendChild(node(doc, 'span', '', '→')).setAttribute('aria-hidden', 'true');
    main.appendChild(go);
    el.appendChild(main);
    if (result.level === 'builder' && !result.path) el.appendChild(placementLink(doc));
    var change = node(doc, 'a', 'next-step-change', '更改起点');
    change.href = START_PAGE;
    el.appendChild(change);
    return result;
  }

  function render(el, opts) {
    if (!el) return null;
    opts = opts || {};
    el.classList.add('next-step');
    var result = draw(el, opts);
    if (!el._nextStepBound) {
      el._nextStepBound = true;
      var stopProgress = null;
      var onStorage = function (event) {
        var start = startApi();
        if (start && (event.key === start.LEVEL_KEY || event.key === start.PLACEMENT_KEY)) redraw();
      };
      var redraw = function () {
        if (el.isConnected === false) {
          if (stopProgress) stopProgress();
          if (root.removeEventListener) root.removeEventListener('storage', onStorage);
          el._nextStepBound = false;
          return;
        }
        draw(el, opts);
        if (opts.onRender) opts.onRender();
      };
      if (root.AIFSProgress && root.AIFSProgress.onChange) stopProgress = root.AIFSProgress.onChange(redraw);
      if (root.addEventListener) root.addEventListener('storage', onStorage);
    }
    return result;
  }

  var api = {
    resolve: resolve,
    lessonTitle: lessonTitle,
    titleFromSlug: titleFromSlug,
    nextOpenAfter: nextOpenAfter,
    step: step,
    render: render
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AIFSNextStep = api;
}(typeof window !== 'undefined' ? window : this));
