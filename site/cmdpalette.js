/**
 * Command palette — global search triggered by Cmd/Ctrl+K or the search button.
 *
 * Searches focused paths, lesson titles, summaries, phase names, languages,
 * types, and glossary terms entirely client-side from data already loaded.
 * Optionally loads the built Pagefind index for course bodies and interviews.
 *
 * API (attached to window.CmdPalette):
 *   CmdPalette.open()   — open the palette
 *   CmdPalette.close()  — close the palette
 *
 * Trigger buttons: any element with the [data-cmd-palette] attribute.
 */
(function () {
  'use strict';

  // ── Constants ────────────────────────────────────────────────────────
  var PALETTE_ID  = 'cmdPalette';
  var MAX_RESULTS = 12;
  var BODY_ATTR   = 'data-palette-open';
  var scriptVersion = typeof document !== 'undefined' && document.currentScript
    ? String(document.currentScript.src || '').match(/[?&]v=([^&#]+)/) : null;
  // Keep the module cache key in step with the palette that imports it.
  var PAGEFIND_URL = '/pagefind/pagefind.js' + (scriptVersion ? '?v=' + scriptVersion[1] : '');
  var PAGE_RESULTS = 6;

  // 疑问词与中文说法对照和搜索接口共用 search-terms.js；脚本缺失时退回按空格拆词。
  var searchTerms = typeof AIFSSearchTerms !== 'undefined' ? AIFSSearchTerms
    : typeof module !== 'undefined' && module.exports && typeof require === 'function' ? require('./search-terms.js') : null;

  // ── Module state ─────────────────────────────────────────────────────
  var _index      = null;   // lazy-built flat array of searchable items
  var _activeIdx  = -1;
  var _isOpen     = false;
  var _prevFocus  = null;
  var _pagefind   = null;
  var _pageRequest = null;

  function learningPathEntryPath(entry) {
    return typeof entry === 'string' ? entry : entry && entry.path ? entry.path : '';
  }

  function learningPathDestination(lessonPath, learningPathId) {
    if (!lessonPath || !learningPathId) return '';
    return '/lessons/' + lessonPath.replace(/^phases\//, '').replace(/\/+$/, '') +
      '/?learningPath=' + encodeURIComponent(learningPathId);
  }

  function resultIndexForEnter(activeIndex, resultCount) {
    if (activeIndex >= 0 && activeIndex < resultCount) return activeIndex;
    return resultCount > 0 ? 0 : -1;
  }

  function navigationDestination(href, routeLinks) {
    var routes = routeLinks || (typeof window !== 'undefined' ? window.AIFSRouteLinks : null);
    return routes && typeof routes.adaptHref === 'function' ? routes.adaptHref(href) : href;
  }

  // ── Search index ─────────────────────────────────────────────────────
  function certificationData() {
    var data = null;
    if (typeof CLAUDE_CERTIFICATION_DATA !== 'undefined' && CLAUDE_CERTIFICATION_DATA) {
      data = CLAUDE_CERTIFICATION_DATA;
    } else if (typeof CERTIFICATIONS !== 'undefined' && CERTIFICATIONS) {
      data = CERTIFICATIONS;
    }

    var tracks = null;
    if (typeof CERTIFICATION_TRACKS !== 'undefined' && CERTIFICATION_TRACKS) {
      tracks = Array.isArray(CERTIFICATION_TRACKS)
        ? CERTIFICATION_TRACKS
        : CERTIFICATION_TRACKS.tracks;
    }

    if (!data && tracks) data = { tracks: tracks };
    else if (data && !Array.isArray(data.tracks) && tracks) {
      data = Object.assign({}, data, { tracks: tracks });
    }
    return data;
  }

  /**
   * Build the flat search index once from window.PHASES and window.GLOSSARY.
   * Idempotent: subsequent calls return the cached array.
   */
  function buildIndex() {
    if (_index !== null) return _index;
    _index = [
      { kind: 'page', id: 'page:how-to-learn', name: '学习方法', summary: '如何理解课程、运行实验、交付产物并完成练习', url: '/how-to-learn.html' },
      { kind: 'page', id: 'page:skills', name: 'Agent 技能', summary: '课程导师、水平诊断和图表制作技能', url: '/skills.html' },
      { kind: 'page', id: 'page:inside-an-ai-agent', name: 'Agent 内部机制', summary: '交互探索上下文、工具调用和控制循环', url: '/inside-an-ai-agent.html' },
      { kind: 'page', id: 'page:free-credits', name: '免费额度', summary: '创业团队、开源维护者与研究者可申请的云服务、GPU 算力与 AI 工具免费额度', url: '/free-credits' },
      { kind: 'page', id: 'page:cheatsheets', name: '主题速查表', summary: '查看、复制和打印 AI 工程常用公式、命令与排错方法', url: '/cheatsheets' },
      { kind: 'page', id: 'page:landscape', name: 'AI 工程工具全景', summary: '按用途分类的开源与闭源 AI 工程工具图谱，关联对应课程', url: '/landscape.html' }
    ];

    if (typeof LEARNING_PATHS !== 'undefined' && Array.isArray(LEARNING_PATHS)) {
      for (var lp = 0; lp < LEARNING_PATHS.length; lp++) {
        var learningPath = LEARNING_PATHS[lp] || {};
        var route = Array.isArray(learningPath.lessons) ? learningPath.lessons : [];
        var firstLessonPath = route.length ? learningPathEntryPath(route[0]) : '';
        var learningPathId = learningPath.id || String(lp);
        if (!firstLessonPath) continue;
        var checkpointKeywords = Array.isArray(learningPath.checkpoints)
          ? learningPath.checkpoints.map(function (checkpoint) {
              return typeof checkpoint === 'string'
                ? checkpoint
                : checkpoint && (checkpoint.title || checkpoint.name || checkpoint.goal) || '';
            }).join(' ')
          : '';
        _index.push({
          kind:        'learning-path',
          id:          'lp:' + learningPathId,
          name:        learningPath.title || learningPathId,
          summary:     learningPath.summary || '',
          keywords:    [learningPath.keywords || '', checkpointKeywords, 'focused course route'].filter(Boolean).join(' '),
          lessonCount: route.length,
          minutes:     Number(learningPath.estimatedMinutes || 0),
          url:         learningPathDestination(firstLessonPath, learningPathId),
        });
      }
    }

    if (typeof PHASES !== 'undefined' && Array.isArray(PHASES)) {
      for (var i = 0; i < PHASES.length; i++) {
        var phase = PHASES[i];
        for (var j = 0; j < phase.lessons.length; j++) {
          var lesson = phase.lessons[j];

          // Extract the phases/…/… path used for lesson?path=
          var lessonPath = '';
          if (lesson.url) {
            var m = lesson.url.match(/(phases\/[^/?#]+\/[^/?#]+)/);
            if (m) lessonPath = m[1];
          }

          _index.push({
            kind:       'lesson',
            id:         'l:' + i + ':' + j,
            phaseId:    phase.id,
            phaseName:  phase.name,
            name:       lesson.name     || '',
            summary:    lesson.summary  || '',
            keywords:   lesson.keywords || '',
            type:       lesson.type     || '',
            lang:       lesson.lang     || '',
            status:     lesson.status   || '',
            lessonPath: lessonPath,
            url:        lesson.url      || '',
          });
        }
      }
    }

    if (typeof GLOSSARY !== 'undefined' && Array.isArray(GLOSSARY)) {
      for (var k = 0; k < GLOSSARY.length; k++) {
        var g = GLOSSARY[k];
        _index.push({
          kind:    'glossary',
          id:      'g:' + k,
          name:    g.term  || '',
          summary: g.means || '',
          says:    g.says  || '',
          slug:    g.slug  || '',
          keywords: [
            g.category,
            g.whyItMatters,
            g.example,
            g.confusion,
            g.whyCalled,
            Array.isArray(g.aliases) ? g.aliases.join(' ') : '',
            Array.isArray(g.related) ? g.related.join(' ') : '',
          ].filter(Boolean).join(' '),
        });
      }
    }

    if (typeof ARTIFACTS !== 'undefined' && Array.isArray(ARTIFACTS)) {
      for (var a = 0; a < ARTIFACTS.length; a++) {
        var art = ARTIFACTS[a];
        _index.push({
          kind:       'artifact',
          id:         'a:' + a,
          artKind:    art.kind || 'artifact',
          name:       art.name || '',
          summary:    art.description || '',
          keywords:   Array.isArray(art.tags) ? art.tags.join(' ') : '',
          phaseId:    art.phase,
          lesson:     art.lesson,
          lessonPath: art.lessonPath || '',
          file:       art.file || '',
        });
      }
    }

    // Certification data is optional. Index it only on pages that already
    // loaded one of the supported globals; never fetch the large data bundle
    // solely for search.
    var certs = certificationData();
    if (certs) {
      var tracks = Array.isArray(certs.tracks) ? certs.tracks : [];
      for (var t = 0; t < tracks.length; t++) {
        var track = tracks[t] || {};
        var trackId = track.id || track.slug || track.examCode || String(t);
        var domainNames = Array.isArray(track.domains)
          ? track.domains.map(function (domain) { return domain.name || domain.id || ''; }).join(' ')
          : '';
        _index.push({
          kind:     'certification-track',
          id:       'ct:' + trackId,
          name:     track.credential || track.name || track.shortName || track.examCode || '认证路线',
          summary:  track.summary || track.audience || '',
          keywords: [track.shortName, track.examCode, track.level, track.audience, domainNames].filter(Boolean).join(' '),
          examCode: track.examCode || '',
          level:    track.level || '',
          url:      '/certification?id=' + encodeURIComponent(trackId),
        });
      }

      var lessonMap = certs.lessonsByPath || {};
      var lessonList = Array.isArray(certs.lessons) ? certs.lessons : [];
      var certLessons = Object.keys(lessonMap).map(function (path) {
        var lesson = lessonMap[path] || {};
        return Object.assign({ path: path }, lesson);
      }).concat(lessonList);
      var seenCertLessons = {};

      for (var c = 0; c < certLessons.length; c++) {
        var certLesson = certLessons[c] || {};
        var certPath = certLesson.path || certLesson.lessonPath || '';
        if (!certPath || seenCertLessons[certPath]) continue;
        seenCertLessons[certPath] = true;
        _index.push({
          kind:       'certification-lesson',
          id:         'cl:' + certPath,
          name:       certLesson.name || certLesson.title || certLesson.slug || '认证课程',
          summary:    certLesson.summary || '',
          keywords:   certLesson.keywords || '',
          type:       certLesson.type || '',
          lang:       certLesson.languages || certLesson.lang || '',
          lessonPath: certPath,
        });
      }
    }

    return _index;
  }

  function rebuildIndex() {
    _index = null;
    return buildIndex();
  }

  function refreshOpenPalette() {
    if (!_isOpen) return;
    var input = _inputEl();
    var query = input ? input.value.trim() : '';
    renderResults(query ? search(query) : [], true);
    searchPages(query);
  }

  // ── Scoring ──────────────────────────────────────────────────────────
  // 同一次查询会用几种写法比较，小写文本每个条目只算一次。
  function lowerFields(item) {
    if (!item.lower) {
      item.lower = {
        name:     item.name.toLowerCase(),
        summary:  (item.summary   || '').toLowerCase(),
        keywords: (item.keywords  || '').toLowerCase(),
        phase:    (item.phaseName || '').toLowerCase(),
        lang:     (item.lang      || '').toLowerCase(),
        type:     (item.type      || '').toLowerCase(),
        says:     (item.says      || '').toLowerCase()
      };
    }
    return item.lower;
  }

  // q 是一种写法；groups 是查询的各个主题词，每个主题词带可互换的写法和权重。
  function scoreItem(item, q, groups) {
    // q is already lowercased + trimmed by the caller
    var text     = lowerFields(item);
    var name     = text.name;
    var summary  = text.summary;
    var keywords = text.keywords;
    var phase    = text.phase;
    var lang     = text.lang;
    var type     = text.type;
    var says     = text.says;

    var s = 0;

    // Exact full-name match — highest priority
    // 括号里的全称或缩写不影响判断：「LoRA」就是「LoRA (Low-Rank Adaptation)」。
    if (name === q || name.replace(/\s*[（(].*$/, '') === q) return 200;

    // Substring matches in name (most important signal)
    if (name.startsWith(q))          s += 100;
    else if (name.indexOf(q) !== -1) s +=  70;
    if (item.kind === 'learning-path' && name.startsWith(q)) s += 100;

    // Multi-word query: every word must appear somewhere in name
    if (groups.length > 1) {
      var inName = share(groups, name);
      if (inName === 1) {
        s += (s === 0 ? 65 : 20);
      } else {
        // Weaker: words spread across name + summary + keywords + phase.
        // 罕见的主题词权重高：标题命中它，胜过只在正文里凑齐所有词。
        var inBlob = share(groups, name + ' ' + summary + ' ' + keywords + ' ' + phase);
        if (inBlob === 1) s += 30 + 40 * inName;
        else if (inName >= 0.5) s += 15 * inBlob + 40 * inName;
      }
    }

    // Supporting fields — ordered by expected relevance
    if (summary.indexOf(q)  !== -1) s += 25;
    if (keywords.indexOf(q) !== -1) s += 22; // H3 headings: dense vocabulary
    if (says.indexOf(q)     !== -1) s += 22; // glossary "what people say"
    if (phase.indexOf(q)    !== -1) s += 18;
    if (lang.indexOf(q)     !== -1) s += 14;
    if (type.indexOf(q)     !== -1) s += 10;

    // Single-word fallback: word-boundary prefix match on name tokens
    if (s === 0 && groups.length === 1) {
      var nameParts = name.split(/[\s\-–—:,]+/).filter(Boolean);
      for (var i = 0; i < nameParts.length; i++) {
        if (nameParts[i].startsWith(q)) { s += 30; break; }
      }
      // Last resort: single word anywhere in keywords or summary
      if (s === 0 && keywords.indexOf(q) !== -1) s += 18;
      if (s === 0 && summary.indexOf(q)  !== -1) s += 12;
    }

    return s;
  }

  function includesAny(text, spellings) {
    return spellings.some(function (word) { return text.indexOf(word) !== -1; });
  }

  // 文本命中了哪些主题词，按权重折算成 0 到 1。
  function share(groups, text) {
    var hit = 0;
    var total = 0;
    groups.forEach(function (group) {
      total += group.weight;
      if (includesAny(text, group.spellings)) hit += group.weight;
    });
    return hit === total ? 1 : hit / total;
  }

  // 主题词在越少的标题里出现，权重越高。
  function subjects(query, items) {
    var found = searchTerms ? searchTerms.topics(query) : [];
    if (!found.length) found = query.split(/\s+/).map(function (word) { return [word]; });
    return found.map(function (spellings) {
      var count = found.length > 1 ? items.filter(function (item) { return includesAny(lowerFields(item).name, spellings); }).length : 0;
      return { spellings: spellings, weight: Math.log(1 + items.length / (1 + count)) };
    });
  }

  function search(query) {
    var q = query.trim().toLowerCase();
    if (!q) return [];

    var items   = buildIndex();
    var results = [];
    var groups  = subjects(q, items);
    // 单个主题词逐一试它的写法；多个主题词合在一起比较。原查询始终参与，精确标题不会丢。
    var variants = groups.length === 1 ? groups[0].spellings.slice()
      : [groups.map(function (group) { return group.spellings[0]; }).join(' ')];
    if (variants.indexOf(q) === -1) variants.push(q);

    for (var i = 0; i < items.length; i++) {
      var s = 0;
      for (var v = 0; v < variants.length; v++) s = Math.max(s, scoreItem(items[i], variants[v], groups));
      if (s > 0) results.push({ item: items[i], s: s });
    }

    results.sort(function (a, b) { return b.s - a.s; });
    return results.slice(0, MAX_RESULTS).map(function (r) { return r.item; });
  }

  // ── Utilities ────────────────────────────────────────────────────────
  function escHtml(str) {
    var d = document.createElement('div');
    d.textContent = (str == null) ? '' : String(str);
    return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Display-only label maps (data values stay English elsewhere).
  function typeLabel(t) {
    return { 'Build': '构建', 'Learn': '学习', 'Capstone': '顶点项目' }[t] || t;
  }

  function artifactKindLabel(k) {
    var map = { prompt: '提示词', skill: '技能', tool: '工具', artifact: '产出', output: '产出' };
    return map[k] || (k.charAt(0).toUpperCase() + k.slice(1));
  }

  /**
   * Highlight the first occurrence of `query` (or its first matching word)
   * inside `text`. Returns an HTML-safe string with a <mark> around the match.
   */
  function highlight(text, query) {
    if (!text) return '';
    if (!query) return escHtml(text);

    var lower = text.toLowerCase();
    var q     = query.trim().toLowerCase();
    var idx   = lower.indexOf(q);
    var matchLen = q.length;

    if (idx === -1) {
      // Try each word individually
      var words = q.split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) {
        idx = lower.indexOf(words[i]);
        if (idx !== -1) { matchLen = words[i].length; break; }
      }
    }

    if (idx === -1) return escHtml(text);

    return (
      escHtml(text.slice(0, idx)) +
      '<mark>' + escHtml(text.slice(idx, idx + matchLen)) + '</mark>' +
      escHtml(text.slice(idx + matchLen))
    );
  }

  function truncate(str, max) {
    if (!str || str.length <= max) return str || '';
    var cut = str.slice(0, max).replace(/\s+\S*$/, '');
    return (cut.length > max * 0.6 ? cut : str.slice(0, max)) + '…';
  }

  // ── Palette DOM (created lazily on first open) ────────────────────────
  function createPaletteDOM() {
    if (document.getElementById(PALETTE_ID)) return;

    // Detect platform for the footer shortcut hint
    var isMac = /Mac|iPhone|iPod|iPad/.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform || ''
    );
    var shortcutLabel = isMac ? '⌘K' : 'Ctrl+K';

    var el = document.createElement('div');
    el.id = PALETTE_ID;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '搜索课程、认证与术语表');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;

    el.innerHTML =
      '<div class="cp-backdrop" id="cpBackdrop"></div>' +
      '<div class="cp-panel">' +
        '<div class="cp-search-row">' +
          '<svg class="cp-search-icon" width="16" height="16" viewBox="0 0 24 24"' +
          ' fill="none" stroke="currentColor" stroke-width="2.5"' +
          ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="11" cy="11" r="8"/>' +
            '<line x1="21" y1="21" x2="16.65" y2="16.65"/>' +
          '</svg>' +
          '<input class="cp-input" id="cpInput" type="search"' +
          ' placeholder="搜索课程与术语表…"' +
          ' autocomplete="off" autocorrect="off"' +
          ' autocapitalize="off" spellcheck="false"' +
          ' role="combobox" aria-label="搜索" aria-autocomplete="list"' +
          ' aria-haspopup="listbox" aria-expanded="false"' +
          ' aria-controls="cpResults">' +
          '<button class="cp-kbd-esc" id="cpClose" type="button"' +
          ' aria-label="关闭搜索">Esc</button>' +
        '</div>' +
        '<ul class="cp-results" id="cpResults"' +
        ' role="listbox" aria-label="搜索结果"></ul>' +
        '<div class="cp-status" id="cpStatus" role="status"></div>' +
        '<div class="cp-footer">' +
          '<span class="cp-footer-group">' +
            '<kbd>↑</kbd><kbd>↓</kbd>' +
            '<span class="cp-footer-label">选择</span>' +
          '</span>' +
          '<span class="cp-footer-group">' +
            '<kbd>↵</kbd>' +
            '<span class="cp-footer-label">打开</span>' +
          '</span>' +
          '<span class="cp-footer-group">' +
            '<kbd>Esc</kbd>' +
            '<span class="cp-footer-label">关闭</span>' +
          '</span>' +
          '<span class="cp-footer-shortcut">' + shortcutLabel + '</span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(el);

    // Wire up internal interactions
    document.getElementById('cpBackdrop').addEventListener('click', close);
    document.getElementById('cpClose').addEventListener('click', close);
    el.addEventListener('keydown', _onDialogKeyDown);

    var inp = document.getElementById('cpInput');
    inp.addEventListener('input', _onInput);
    inp.addEventListener('focus', loadPagefind);
    inp.addEventListener('keydown', _onKeyDown);
  }

  function _palEl()   { return document.getElementById(PALETTE_ID); }
  function _inputEl() { return document.getElementById('cpInput'); }
  function _listEl()  { return document.getElementById('cpResults'); }

  // 结果数量和「没有结果」只在画面上可见；搜索稳定后写进 status 区供读屏播报。
  function _announceResults() {
    var status = document.getElementById('cpStatus');
    if (!status) return;
    var count = _listEl().querySelectorAll('.cp-item').length;
    status.textContent = count ? '找到 ' + count + ' 条结果' : '没有找到匹配的结果';
  }

  function _clearActiveDescendant() {
    var input = _inputEl();
    if (input) input.removeAttribute('aria-activedescendant');
  }

  // ── Open / close ─────────────────────────────────────────────────────
  function open() {
    if (_isOpen) {
      // Already open — make sure the input is focused
      var inp = _inputEl();
      if (inp) inp.focus();
      return;
    }

    _prevFocus = document.activeElement || null;
    _isOpen    = true;
    _activeIdx = -1;

    createPaletteDOM();
    document.body.setAttribute(BODY_ATTR, '');
    try { document.dispatchEvent(new CustomEvent('aifs:overlayopen', { detail: { source: 'palette' } })); } catch (_) {}

    var pal = _palEl();
    if (pal) {
      pal.inert = false;
      pal.setAttribute('aria-hidden', 'false');
      pal.classList.add('cp-open');
    }

    var input = _inputEl();
    if (input) {
      input.setAttribute('aria-expanded', 'true');
      _clearActiveDescendant();
      input.focus();
      var q = input.value.trim();
      renderResults(q ? search(q) : []);
      searchPages(q);
    }
  }

  function _focusable(el) {
    return !!(el && typeof el.focus === 'function' && el.isConnected && el.getClientRects && el.getClientRects().length);
  }

  function _visibleTrigger() {
    var candidates = document.querySelectorAll('[data-cmd-palette], .header-menu-toggle');
    for (var i = 0; i < candidates.length; i++) {
      if (_focusable(candidates[i])) return candidates[i];
    }
    return null;
  }

  function close() {
    if (!_isOpen) return;
    _isOpen    = false;
    _activeIdx = -1;

    var pal = _palEl();
    if (pal) {
      pal.classList.remove('cp-open');
      pal.setAttribute('aria-hidden', 'true');
      pal.inert = true;
    }
    var input = _inputEl();
    if (input) input.setAttribute('aria-expanded', 'false');
    _clearActiveDescendant();
    document.body.removeAttribute(BODY_ATTR);

    // Return focus to wherever the user was before
    try {
      var target = _focusable(_prevFocus) ? _prevFocus : _visibleTrigger();
      if (target) target.focus();
    } catch (_) { /* element may have been removed from DOM */ }
    _prevFocus = null;
  }

  // ── Render results ───────────────────────────────────────────────────
  function renderResults(results, keepActive, finished) {
    var list = _listEl();
    if (!list) return;
    var previous = keepActive && _activeIdx >= 0 ? list.querySelectorAll('.cp-item')[_activeIdx] : null;
    var previousHref = previous ? previous.getAttribute('data-href') : '';

    var query = (_inputEl() ? _inputEl().value : '').trim();

    if (!query) {
      results = [
        { name: '浏览课程目录', url: '/catalog.html', pageType: '课程' },
        { name: '选择学习路径', url: '/learning-paths.html', pageType: '路径' },
        { name: '练一道 Python 题', url: '/practice', pageType: 'Practice' },
        { name: '动手做项目', url: '/projects.html', pageType: '项目' },
        { name: '准备面试', url: '/interviews', pageType: '面试' },
        { name: '查询术语', url: '/glossary.html', pageType: '参考' },
        { name: '打开我的高亮', url: '/highlights.html', pageType: '收藏' }
      ].map(function (item) { return Object.assign({ kind: 'page' }, item); });
    }

    if (results.length === 0) {
      list.innerHTML =
        '<li class="cp-empty" role="option" aria-disabled="true">' +
        (finished ? '没有找到与 <em>' + escHtml(query) + '</em> 匹配的结果' : '正在搜索课程…') +
        '</li>';
      _activeIdx = -1;
      _clearActiveDescendant();
      return;
    }

    var html = '';
    for (var i = 0; i < results.length; i++) {
      var r    = results[i];
      var dest = '';
      var chip = '';
      var chipClass = 'cp-item-chip';

      if (r.kind === 'page') {
        dest = r.url;
        chip = ({Interview:'面试题库',Lesson:'课程',Practice:'编程练习','Cheat sheet':'速查表',Phase:'阶段',Glossary:'术语',Comparison:'对比','How-to guide':'实操指南',Manual:'技术手册',Page:'页面'})[r.pageType] || r.pageType || '页面';
        chipClass += ' cp-item-chip--alt';
      } else if (r.kind === 'learning-path') {
        dest = r.url;
        chip = '学习路径';
        chipClass += ' cp-item-chip--alt';
      } else if (r.kind === 'lesson') {
        // Prefer the in-site reader; fall back to GitHub URL
        dest = r.lessonPath
          ? '/lessons/' + r.lessonPath.replace(/^phases\//, '') + '/'
          : r.url;
        chip = lessonChip(r);
      } else if (r.kind === 'certification-lesson') {
        // 用根路径：命令面板也挂在 /lessons/<phase>/<lesson>/ 等子目录页上，相对地址会解析成 404。
        dest = '/lesson?path=' + encodeURIComponent(r.lessonPath);
        chip = '认证课程';
        chipClass += ' cp-item-chip--alt';
      } else if (r.kind === 'certification-track') {
        dest = r.url;
        chip = r.examCode || '认证';
        chipClass += ' cp-item-chip--alt';
      } else if (r.kind === 'artifact') {
        // Jump to the lesson that produced this artifact
        dest = r.lessonPath
          ? '/lessons/' + r.lessonPath.replace(/^phases\//, '') + '/'
          : ('https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/' + r.file);
        var ak = (r.artKind || 'artifact');
        chip = artifactKindLabel(ak);
        chipClass += ' cp-item-chip--alt';
      } else {
        // 优先使用术语的规范锚点；旧数据回退到精确名称查询。
        dest      = r.slug
          ? '/glossary.html#' + encodeURIComponent(r.slug)
          : '/glossary.html?q=' + encodeURIComponent(r.name);
        chip      = '术语表';
        chipClass += ' cp-item-chip--alt';
      }

      var snippet = r.summary ? truncate(r.summary, 110) : '';
      var metaParts = [];
      if (r.kind === 'lesson' || r.kind === 'certification-lesson') {
        if (r.type && r.type !== '—') metaParts.push(r.kind === 'lesson' ? typeLabel(r.type) : r.type);
        if (r.lang && r.lang !== '—') metaParts.push(r.lang);
      } else if (r.kind === 'certification-track') {
        if (r.level) metaParts.push(r.level);
      } else if (r.kind === 'artifact') {
        if (r.phaseId !== undefined && r.phaseId !== null) {
          metaParts.push('阶段 ' + String(r.phaseId).padStart(2, '0'));
        }
      }
      var meta = metaParts.join(' · '); // ·

      html +=
        '<li class="cp-item" id="cpOption-' + i + '" role="option" aria-selected="false"' +
        ' data-idx="' + i + '"' +
        ' data-href="' + escHtml(dest) + '">' +
          '<div class="cp-item-body">' +
            '<span class="' + chipClass + '">' + escHtml(chip) + '</span>' +
            '<span class="cp-item-name">'    + highlight(r.name,    query) + '</span>' +
            (snippet ? '<span class="cp-item-summary">' + highlight(snippet, query) + '</span>' : '') +
            (meta    ? '<span class="cp-item-meta">'    + escHtml(meta)             + '</span>' : '') +
          '</div>' +
          '<svg class="cp-item-arrow" width="12" height="12" viewBox="0 0 24 24"' +
          ' fill="none" stroke="currentColor" stroke-width="2"' +
          ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polyline points="9 18 15 12 9 6"/>' +
          '</svg>' +
        '</li>';
    }

    list.innerHTML = html;
    _activeIdx = -1;
    _clearActiveDescendant();

    // Attach interaction handlers
    var items = list.querySelectorAll('.cp-item');
    for (var j = 0; j < items.length; j++) {
      items[j].addEventListener('click',     _onItemClick);
      items[j].addEventListener('mousemove', _onItemMouseMove);
    }
    if (!previousHref) return;
    for (var k = 0; k < items.length; k++) {
      if (items[k].getAttribute('data-href') === previousHref) {
        _activeIdx = k;
        _updateActive(items);
        return;
      }
    }
  }

  function loadPagefind() {
    if (!_pagefind) {
      _pagefind = import(PAGEFIND_URL).then(function (pagefind) {
        return Promise.resolve(pagefind.options({ excerptLength: 18 })).then(function () {
          pagefind.init();
          return pagefind;
        });
      }).catch(function () {
        _pagefind = null;
        return null;
      });
    }
    return _pagefind;
  }

  function excerptText(html) {
    if (typeof DOMParser === 'undefined') return String(html || '').replace(/<[^>]*>/g, '');
    return new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent;
  }

  function hasPhaseId(r) {
    return r.phaseId !== undefined && r.phaseId !== null;
  }

  function lessonChip(r) {
    return hasPhaseId(r) ? '阶段 ' + String(r.phaseId).padStart(2, '0') : '课程';
  }

  function lessonMeta(r) {
    var parts = [];
    if (r.type && r.type !== '—') parts.push(r.type);
    if (r.lang && r.lang !== '—') parts.push(r.lang);
    if (!hasPhaseId(r) && r.phaseName) parts.push(r.phaseName);
    return parts;
  }

  function lessonPathFromUrl(url) {
    var match = /^\/?lesson(?:\.html)?\?(?:[^#]*&)?path=([^&#]+)/.exec(String(url || ''));
    if (!match) return '';
    try {
      var value = decodeURIComponent(match[1]);
      return /^phases\/[^/?#]+\/[^/?#]+$/.test(value) ? value : '';
    } catch (_) {
      return '';
    }
  }

  function pageItem(data) {
    var filters = data.filters || {};
    var pageType = filters.type && filters.type[0] ? filters.type[0] : 'Page';
    var item = {
      kind: 'page',
      name: (data.meta && data.meta.title) || data.url,
      summary: excerptText(data.excerpt),
      url: data.url,
      pageType: pageType
    };
    var lessonPath = pageType === 'Lesson' ? lessonPathFromUrl(data.url) : '';
    if (lessonPath) {
      item.kind = 'lesson';
      item.lessonPath = lessonPath;
      item.phaseName = filters.phase && filters.phase[0] ? filters.phase[0] : '';
    }
    return item;
  }

  function mergePages(local, pages, limit) {
    var seen = {};
    function mark(item) {
      if (item.kind === 'lesson' && item.lessonPath) seen['path:' + item.lessonPath] = true;
      else seen['name:' + String(item.name).toLowerCase()] = true;
      if (item.url) seen['url:' + item.url] = true;
    }
    function isSeen(item) {
      if (item.kind === 'lesson' && item.lessonPath) return !!seen['path:' + item.lessonPath];
      return !!(seen['url:' + item.url] || seen['name:' + String(item.name).toLowerCase()]);
    }
    local.forEach(mark);
    var extra = [];
    pages.map(pageItem).forEach(function (item) {
      if (isSeen(item) || (limit !== undefined && extra.length >= limit)) return;
      mark(item);
      extra.push(item);
    });
    return local.concat(extra);
  }

  function loadPageBatches(results, local, limit, isCurrent) {
    var pages = [];
    function next(start) {
      if (start >= results.length || !isCurrent()) return Promise.resolve(pages);
      var batch = results.slice(start, start + limit);
      return Promise.all(batch.map(function (result) { return result.data(); })).then(function (data) {
        pages = pages.concat(data);
        if (mergePages(local, pages, limit).length - local.length >= limit) return pages;
        return next(start + batch.length);
      });
    }
    return next(0);
  }

  function searchPages(query) {
    var request = _pageRequest = {};
    var status = document.getElementById('cpStatus');
    if (status && !query.trim()) status.textContent = '';
    if (!query.trim()) return;
    // 同一个词会因补空格等输入重复触发，按请求而不是按词判断是否过期，避免重复播报。
    function isCurrent() { return _pageRequest === request && _isOpen; }
    function finishEmptySearch() {
      if (!isCurrent()) return;
      if (!_listEl().querySelector('.cp-item')) renderResults([], false, true);
      _announceResults();
    }
    loadPagefind().then(function (pagefind) {
      if (!pagefind || !isCurrent()) return null;
      return pagefind.debouncedSearch(query, {}, 160);
    }).then(function (found) {
      if (!found || !isCurrent()) return null;
      var local = search(query);
      return loadPageBatches(found.results, local, PAGE_RESULTS, isCurrent).then(function (pages) {
        return { local: local, pages: pages };
      });
    }).then(function (merged) {
      if (!isCurrent()) return;
      if (!merged || !merged.pages.length) return finishEmptySearch();
      renderResults(mergePages(merged.local, merged.pages, PAGE_RESULTS), true);
      _announceResults();
    }).catch(finishEmptySearch);
  }

  // ── Event handlers ───────────────────────────────────────────────────
  function _onInput(e) {
    var query = e.target.value;
    renderResults(search(query));
    _activeIdx = -1;
    searchPages(query.trim());
  }

  function _onKeyDown(e) {
    // 组字时的回车和上下键属于输入法。Safari 先发 compositionend 再发 keydown，只能靠 229 识别。
    if (e.isComposing || e.keyCode === 229) return;
    var list  = _listEl();
    var items = list ? list.querySelectorAll('.cp-item') : [];
    var count = items.length;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!count) return;
        _activeIdx = (_activeIdx + 1) % count;
        _updateActive(items);
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (!count) return;
        _activeIdx = _activeIdx < 0 ? count - 1 : (_activeIdx - 1 + count) % count;
        _updateActive(items);
        break;

      case 'Enter': {
        e.preventDefault();
        var targetIndex = resultIndexForEnter(_activeIdx, count);
        var target = targetIndex >= 0 ? items[targetIndex] : null;
        if (target) _navigate(target);
        break;
      }

    }
  }

  function _onDialogKeyDown(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }

    if (e.key !== 'Tab') return;
    var input = _inputEl();
    var closeButton = document.getElementById('cpClose');
    if (!input || !closeButton) return;

    if (e.shiftKey && document.activeElement === input) {
      e.preventDefault();
      closeButton.focus();
    } else if (!e.shiftKey && document.activeElement === closeButton) {
      e.preventDefault();
      input.focus();
    }
  }

  function _updateActive(items) {
    var input = _inputEl();
    var activeId = '';
    for (var i = 0; i < items.length; i++) {
      var active = (i === _activeIdx);
      items[i].classList.toggle('cp-item--active', active);
      items[i].setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        activeId = items[i].id;
        items[i].scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    }
    if (input && activeId) input.setAttribute('aria-activedescendant', activeId);
    else _clearActiveDescendant();
  }

  function _onItemClick(e) {
    _navigate(e.currentTarget);
  }

  function _onItemMouseMove(e) {
    var list = _listEl();
    if (!list) return;
    var idx = parseInt(e.currentTarget.getAttribute('data-idx'), 10);
    if (idx !== _activeIdx) {
      _activeIdx = idx;
      _updateActive(list.querySelectorAll('.cp-item'));
    }
  }

  function _navigate(item) {
    var href = item.getAttribute('data-href');
    if (!href) return;
    close();
    window.location.href = navigationDestination(href);
  }

  // ── Global keyboard shortcut (Cmd/Ctrl+K) ────────────────────────────
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', function (e) {
      if (!_isOpen || e.key !== 'Escape' || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }, true);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (_isOpen) {
          // Palette is already open — just refocus the input
          var inp = _inputEl();
          if (inp) inp.focus();
        } else {
          open();
        }
      }
    });
  }

  // ── Init: wire trigger buttons + eagerly build index ─────────────────
  function _init() {
    // Any element with [data-cmd-palette] opens the palette on click
    var triggers = document.querySelectorAll('[data-cmd-palette]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        e.preventDefault();
        open();
      });
    }

    // Build the core index now so the first keystroke is instant. On lesson
    // pages, certification-data.js is loaded on demand and may still be in
    // flight. Rebuild after it settles so an early core-only cache cannot
    // permanently hide certification tracks and lessons.
    buildIndex();

    var certificationReady = window.__AIFS_CERTIFICATION_DATA_READY;
    if (certificationReady && typeof certificationReady.then === 'function') {
      certificationReady.then(function () {
        rebuildIndex();
        refreshOpenPalette();
      }).catch(function () {
        // Keep the already-built core index available when the optional
        // certification bundle cannot be loaded.
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', _init);
    } else {
      _init();
    }
  }

  // ── Public API ────────────────────────────────────────────────────────
  if (typeof window !== 'undefined') {
    window.CmdPalette = { open: open, close: close };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      rebuildIndex: rebuildIndex,
      search: search,
      learningPathDestination: learningPathDestination,
      navigationDestination: navigationDestination,
      resultIndexForEnter: resultIndexForEnter,
      mergePages: mergePages,
      pageItem: pageItem,
      lessonPathFromUrl: lessonPathFromUrl,
      lessonChip: lessonChip,
      lessonMeta: lessonMeta,
      loadPageBatches: loadPageBatches,
    };
  }

}());
