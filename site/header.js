/**
 * Shared header behaviors: responsive navigation, current-page state, and the
 * live GitHub star counter.
 */
(function () {
  'use strict';

  var REPO = 'fancyboi999/ai-engineering-from-scratch-zh';
  var CACHE_KEY = 'gh:stars:' + REPO;
  var CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
  var NARROW_HEADER_QUERY = '(max-width: 820px)';
  var COMPACT_HEADER_QUERY = '(max-width: 1180px)';
  var COMPACT_PRIORITY_COUNT = 3;
  var FREE_CREDITS_TOTAL = '$4.8M';
  var TAB_ITEMS = [
    { href: 'catalog.html', label: '课程', icon: 'M3 4h7v16H3zM14 4h7v16h-7z' },
    { href: 'learning-paths.html', label: '路径', icon: 'M5 19V9M5 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 5v10M19 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 19h8a6 6 0 0 0 6-6' },
    { href: 'practice', label: '练习', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' },
    { href: 'projects.html', label: '项目', icon: 'M4 20l6-6M14 4l6 6-8 8-6-6z' },
    { href: 'roadmap.html', label: '进度', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' }
  ];
  var NARRATION_VERSION = '20261021a';
  var THEME_MENU_VERSION = '20261215a';
  var STAR_NUDGE_VERSION = '20261103a';
  var HEADER_BASE = document.currentScript && document.currentScript.src
    ? new URL('.', document.currentScript.src).href
    : '';
  var navId = 0;

  function isStaticPreview(locationValue) {
    var current = locationValue || window.location;
    var hostname = String(current && current.hostname || '').toLowerCase();
    return !!(current && current.protocol === 'file:') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '[::1]';
  }

  function adaptRouteHref(href, locationValue) {
    if (typeof href !== 'string' || !isStaticPreview(locationValue)) return href;
    if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.indexOf('//') === 0) {
      try {
        var resolved = new URL(href, (locationValue || window.location).href);
        // Blob URLs inherit their creator's origin, but are not document routes.
        if (!/^(https?|file):$/.test(resolved.protocol)) return href;
        if (resolved.origin !== (locationValue || window.location).origin) return href;
        href = resolved.pathname + resolved.search + resolved.hash;
      } catch (_) {
        return href;
      }
    }
    if (/^\/(lesson|certification|highlights|playground|landscape)(?=[?#]|$)/.test(href)) {
      return href.replace(/^\/(lesson|certification|highlights|playground|landscape)(?=[?#]|$)/, '$1.html');
    }
    if (/^\/phase\/([a-z0-9-]+)(?=[?#]|$)/.test(href)) {
      return href.replace(/^\/phase\/([a-z0-9-]+)/, 'hubs/phase/$1.html');
    }
    if (/^(?:\/|(?:\.\.?\/)*)cheatsheets(?:\/|$)/.test(href)) {
      return href.replace(/^((?:\/|(?:\.\.?\/)*)cheatsheets)(?=[?#]|$)/, '$1/index.html').replace(/^((?:\/|(?:\.\.?\/)*)cheatsheets\/[a-z0-9-]+)(?=[?#]|$)/, '$1.html');
    }
    if (/^(?:\/|(?:\.\.?\/)*)practice(?:\/|$)/.test(href)) {
      return href.replace(/^((?:\/|(?:\.\.?\/)*)practice)(?=[?#]|$)/, '$1/index.html').replace(/^((?:\/|(?:\.\.?\/)*)practice\/(?:tracks\/)?[a-z0-9-]+)(?=[?#]|$)/, '$1.html');
    }
    if (/^\/manual-[a-z0-9-]+\/[a-z0-9-]+(?=[?#]|$)/.test(href)) return href.replace(/^(\/manual-[a-z0-9-]+\/[a-z0-9-]+)/, '/manual$1.html');
    if (/^\/roadmap(?=[?#]|$)/.test(href)) return href.replace('/roadmap', '/prereqs.html');
    return href.replace(/(^|\/)(lesson|certification|highlights|playground|landscape)(?=[?#]|$)/, '$1$2.html');
  }

  function adaptRouteLink(link) {
    if (!link || typeof link.getAttribute !== 'function') return;
    var href = link.getAttribute('href');
    var adapted = adaptRouteHref(href);
    if (adapted !== href) link.setAttribute('href', adapted);
  }

  function adaptRouteTree(root) {
    if (!root) return;
    if (typeof root.matches === 'function' && root.matches('a[href]')) adaptRouteLink(root);
    if (typeof root.querySelectorAll !== 'function') return;
    var links = root.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) adaptRouteLink(links[i]);
  }

  function setupRouteLinks() {
    window.AIFSRouteLinks = {
      isStaticPreview: isStaticPreview,
      adaptHref: adaptRouteHref,
      adaptLink: adaptRouteLink,
      adaptTree: adaptRouteTree
    };
    if (!isStaticPreview()) return;

    adaptRouteTree(document);
    document.addEventListener('click', function (event) {
      var target = event.target;
      var link = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
      adaptRouteLink(link);
    }, true);

    if (typeof MutationObserver === 'function') {
      var observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          if (mutations[i].type === 'attributes') adaptRouteLink(mutations[i].target);
          var added = mutations[i].addedNodes || [];
          for (var j = 0; j < added.length; j++) adaptRouteTree(added[j]);
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['href'],
        childList: true,
        subtree: true
      });
    }
  }

  function format(n) {
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  function paint(n) {
    var els = document.querySelectorAll(
      '.header-github .star-count, #starCount, [data-gh-stars="' + REPO + '"]'
    );
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = format(n);
      els[i].removeAttribute('data-loading');
    }
    var links = document.querySelectorAll('.header-github');
    for (var j = 0; j < links.length; j++) {
      links[j].setAttribute('aria-label', '在 GitHub 查看 AI Engineering from Scratch 中文版，' + format(n) + ' 个 Star');
    }
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (Date.now() - parsed.t > CACHE_TTL_MS) return null;
      return parsed.n;
    } catch (e) {
      return null;
    }
  }

  function writeCache(n) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ n: n, t: Date.now() }));
    } catch (e) {
      // localStorage may be disabled
    }
  }

  function loadStars() {
    var cached = readCache();
    if (cached != null) {
      paint(cached);
      return;
    }
    fetch('https://api.github.com/repos/' + REPO, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then(function (r) {
        if (!r.ok) throw new Error('gh ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var n = data.stargazers_count;
        if (typeof n !== 'number') return;
        writeCache(n);
        paint(n);
      })
      .catch(function () {
        // Leave the placeholder; the link still works.
      });
  }

  /**
   * Narration is a site capability, not a page-template responsibility. Load
   * it once from the shared header so new pages cannot silently omit it.
   */
  function ensureNarration() {
    var current = pageFile(location.href);
    // 首页和课程表是密集导航界面，不挂载全页朗读；其他内容页（含认证）加载。
    var isHome = /^\/(?:index\.html)?$/.test(sitePath());
    if (isHome || current === 'catalog.html' || document.querySelector('.site-header[data-header-narration=\"off\"]') || !document.querySelector('.theme-toggle')) return;
    if (window.__AIFS_TTS_VERSION === NARRATION_VERSION || document.querySelector('script[data-aifs-tts="' + NARRATION_VERSION + '"]')) return;
    var script = document.createElement('script');
    script.src = HEADER_BASE + 'tts.js?v=' + NARRATION_VERSION;
    script.async = true;
    script.setAttribute('data-aifs-tts', NARRATION_VERSION);
    document.head.appendChild(script);
  }

  function ensureThemeMenu() {
    if (window.AIFSThemeMenu || document.querySelector('script[data-aifs-theme-menu]')) return;
    var script = document.createElement('script');
    script.src = HEADER_BASE + 'theme-menu.js?v=' + THEME_MENU_VERSION;
    script.async = true;
    script.setAttribute('data-aifs-theme-menu', THEME_MENU_VERSION);
    document.head.appendChild(script);
  }

  function ensureStarNudge() {
    if (window.AIFSStarNudge || document.querySelector('script[data-aifs-star-nudge]')) return;
    var script = document.createElement('script');
    script.src = HEADER_BASE + 'star-nudge.js?v=' + STAR_NUDGE_VERSION;
    script.async = true;
    script.setAttribute('data-aifs-star-nudge', STAR_NUDGE_VERSION);
    document.head.appendChild(script);
  }

  function pageFile(url) {
    try {
      var parsed = new URL(url, location.href);
      if (parsed.origin !== location.origin) return '';
      var file = parsed.pathname.replace(/\/+$/, '').split('/').pop() || 'index.html';
      if (file.indexOf('.') === -1) file += '.html';
      return file.toLowerCase();
    } catch (_) {
      return '';
    }
  }

  function sitePath() {
    var pathname = location.pathname || '/';
    if (HEADER_BASE) {
      try {
        var base = new URL(HEADER_BASE).pathname;
        if (pathname.indexOf(base) === 0) pathname = '/' + pathname.slice(base.length);
      } catch (_) {}
    }
    return pathname;
  }

  function syncCurrentPage(header) {
    var nav = header.querySelector('.header-nav');
    var logo = header.querySelector('.logo');
    if (!nav) return;

    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) links[i].removeAttribute('aria-current');
    if (logo) logo.removeAttribute('aria-current');

    var current = pageFile(location.href);
    var pathname = sitePath();
    if (/^\/(?:index\.html)?$/.test(pathname)) {
      if (logo) logo.setAttribute('aria-current', 'page');
      return;
    }

    var target = current;
    if (current === 'roadmap.html' || current === 'path.html') target = 'prereqs.html';
    if (current === 'project.html' || /^\/project\//.test(pathname)) target = 'projects.html';
    if (/^manual-/.test(current) || /^\/manual(?:-|\/)/.test(pathname)) target = 'manuals.html';
    if (/^\/practice(?:\/|$)/.test(pathname)) target = 'practice.html';
    if (/^\/interviews(?:\/|$)/.test(pathname)) target = 'interviews.html';
    if (/^\/(?:hubs\/)?glossary\//.test(pathname)) target = 'glossary.html';
    if (/^\/(?:hubs\/)?phase\//.test(pathname) || /^\/lessons\//.test(pathname)) target = 'catalog.html';
    if (/^\/cheatsheets(?:\/|$)/.test(pathname)) target = 'cheatsheets.html';
    if (current === 'certification.html' || current === 'assessment.html') {
      target = 'certifications.html';
    } else if (current === 'lesson.html' || /^\/lessons\//.test(pathname)) {
      target = 'catalog.html';
      try {
        var params = new URLSearchParams(location.search);
        var lessonPath = params.get('path') || '';
        if (params.has('learningPath')) target = 'learning-paths.html';
        if (params.has('track') || params.has('fromTrack') || lessonPath.indexOf('certifications/') === 0) {
          target = 'certifications.html';
        }
      } catch (_) {}
    }

    for (var j = 0; j < links.length; j++) {
      var page = links[j].getAttribute('data-header-page') || pageFile(links[j].href).replace(/\.html$/, '');
      if (page === target.replace(/\.html$/, '')) {
        links[j].setAttribute('aria-current', 'page');
        break;
      }
    }
  }

  function setupNavigation(header) {
    var inner = header.querySelector('.header-inner');
    var nav = header.querySelector('.header-nav');
    var logo = header.querySelector('.logo');
    if (!inner || !nav || !logo || header.classList.contains('header-enhanced')) return;
    // 本脚本就绪前用户可能已经打开菜单或把焦点移进页头，接管后保持原状。
    var wasOpen = header.classList.contains('header-nav-open');
    var focused = document.activeElement;

    syncCurrentPage(header);

    navId += 1;
    if (!nav.id) nav.id = 'siteNavigation' + navId;
    if (!nav.getAttribute('aria-label')) nav.setAttribute('aria-label', '主导航');

    var toggle = inner.querySelector('.header-menu-toggle');
    if (!toggle) {
      // 浏览器缓存的旧页面里还没有静态按钮。
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'header-menu-toggle';
      toggle.innerHTML = '<span class="header-menu-icon" aria-hidden="true">'
        + '<span></span><span></span><span></span></span>';
    }
    toggle.setAttribute('aria-controls', nav.id);

    var priorityNav = document.createElement('nav');
    priorityNav.className = 'header-priority-nav';
    priorityNav.setAttribute('aria-label', '快速链接');
    priorityNav.hidden = true;
    inner.insertBefore(priorityNav, nav);

    var priorityEntries = [];
    var routeLinks = Array.prototype.filter.call(nav.children, function (child) {
      return child.tagName === 'A';
    });
    var groups = [
      ['learn', '学习', 'how-to-learn catalog learning-paths index prereqs projects practice interviews certifications'],
      ['reference', '查阅', 'skills manuals cheatsheets inside-an-ai-agent glossary landscape free-credits'],
      ['yours', '我的学习', 'highlights'],
      ['more', '更多', 'about']
    ];
    var sections = groups.map(function (group) {
      var section = document.createElement('div');
      section.className = 'header-nav-' + group[0];
      section.setAttribute('role', 'group');
      section.setAttribute('aria-label', group[1]);
      var heading = document.createElement('span');
      heading.className = 'header-nav-group';
      heading.textContent = group[1];
      section.appendChild(heading);
      nav.appendChild(section);
      return section;
    });
    routeLinks.forEach(function (link) {
      if (link.classList.contains('header-github')) return;
      var key = link.getAttribute('data-header-page') || pageFile(link.href).replace(/\.html$/, '');
      var group = groups.findIndex(function (row) { return row[2].split(' ').includes(key); });
      sections[group < 0 ? 3 : group].appendChild(link);
      if (!link.hasAttribute('data-header-priority')) return;
      var target = pageFile(link.href);
      var marker = document.createComment('header-priority-' + target);
      link.parentNode.insertBefore(marker, link);
      priorityEntries.push({ link: link, marker: marker });
    });

    var github = inner.querySelector('.header-github');
    if (github) {
      github.setAttribute('data-header-persistent', 'true');
      inner.insertBefore(github, nav.nextSibling);
    }

    var tools = document.createElement('div');
    tools.className = 'header-mobile-tools';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', '站点工具');
    nav.appendChild(tools);

    var directChildren = Array.prototype.slice.call(inner.children);
    var search = directChildren.find(function (child) {
      return child.classList && child.classList.contains('search-toggle');
    });
    // Keep keyboard order aligned with the visible controls and open menu.
    inner.appendChild(toggle);
    inner.appendChild(nav);
    var narrow = window.matchMedia ? window.matchMedia(NARROW_HEADER_QUERY) : null;
    var compact = window.matchMedia ? window.matchMedia(COMPACT_HEADER_QUERY) : null;
    var open = false;

    function isMovableTool(child) {
      return child !== logo && child !== nav && child !== toggle && child !== priorityNav && child !== github && child !== search;
    }

    function appendTool(child) {
      var theme = tools.querySelector('.theme-toggle:not(.tts-toggle)');
      if (child.classList && child.classList.contains('tts-toggle') && theme) {
        tools.insertBefore(child, theme);
      } else {
        tools.appendChild(child);
      }
    }

    function moveToolsIntoMenu() {
      var children = Array.prototype.slice.call(inner.children);
      children.forEach(function (child) {
        if (isMovableTool(child)) appendTool(child);
      });
    }

    function movePriorityLinksOut() {
      var limit = compact && compact.matches ? COMPACT_PRIORITY_COUNT : priorityEntries.length;
      for (var i = 0; i < priorityEntries.length; i++) {
        var entry = priorityEntries[i];
        if (i < limit) priorityNav.appendChild(entry.link);
        else entry.marker.parentNode.insertBefore(entry.link, entry.marker.nextSibling);
      }
      priorityNav.hidden = priorityEntries.length === 0;
    }

    function restorePriorityLinks() {
      for (var i = 0; i < priorityEntries.length; i++) {
        var entry = priorityEntries[i];
        entry.marker.parentNode.insertBefore(entry.link, entry.marker.nextSibling);
      }
      priorityNav.hidden = true;
    }

    function setOpen(next, restoreFocus) {
      open = !!next;
      header.classList.toggle('header-nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
      nav.hidden = !open;
      if (open) nav.scrollTop = 0;
      if (restoreFocus && !open) toggle.focus();
    }

    function syncLayout() {
      if (window.AIFSThemeMenu && typeof window.AIFSThemeMenu.close === 'function') window.AIFSThemeMenu.close();
      var isNarrow = narrow ? narrow.matches : false;
      var menuHadFocus = nav.contains(document.activeElement);
      var priorityHadFocus = priorityNav.contains(document.activeElement);
      if (isNarrow) restorePriorityLinks();
      else movePriorityLinksOut();
      moveToolsIntoMenu();
      setOpen(false, menuHadFocus || (isNarrow && priorityHadFocus) || nav.contains(document.activeElement));
    }

    toggle.addEventListener('click', function () { setOpen(!open, false); });
    toggle.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      setOpen(true, false);
      var firstLink = nav.querySelector('a:not([hidden])');
      if (firstLink) firstLink.focus();
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false, false);
    });
    document.addEventListener('click', function (event) {
      if (open && !header.contains(event.target)) setOpen(false, false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && open && !event.defaultPrevented && !document.querySelector('.lang-panel:not([hidden]), #aifsThemeMenu:not([hidden])')) {
        event.preventDefault();
        setOpen(false, true);
      }
    });
    document.addEventListener('focusin', function (event) {
      if (open && !header.contains(event.target) && !event.target.closest('#aifsThemeMenu')) setOpen(false, false);
    });
    document.addEventListener('aifs:overlayopen', function (event) {
      if (open && event.detail && event.detail.source === 'palette') setOpen(false, false);
    });

    if (narrow) {
      if (typeof narrow.addEventListener === 'function') narrow.addEventListener('change', syncLayout);
      else if (typeof narrow.addListener === 'function') narrow.addListener(syncLayout);
    }
    if (compact) {
      if (typeof compact.addEventListener === 'function') compact.addEventListener('change', syncLayout);
      else if (typeof compact.addListener === 'function') compact.addListener(syncLayout);
    }

    if (typeof MutationObserver === 'function') {
      var observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var added = mutations[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            if (added[j].nodeType === 1 && isMovableTool(added[j])) appendTool(added[j]);
          }
        }
      });
      observer.observe(inner, { childList: true });
    }
    syncLayout();
    if (wasOpen) setOpen(true, false);
    header.classList.add('header-enhanced');
    if (focused !== document.activeElement && inner.contains(focused)) focused.focus();
  }

  // Existing page handlers retain ownership. Newly equipped utility pages use
  // this handler, so one click can never toggle the theme twice.
  function setupHeaderTheme(header) {
    if (header.getAttribute('data-header-theme-owner') !== 'header') return;
    var button = header.querySelector('#themeToggle');
    var root = document.documentElement;
    var stored = '';
    try { stored = localStorage.getItem('theme') || ''; } catch (_) {}
    root.setAttribute('data-theme', stored || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    function paintTheme() {
      var icon = button.querySelector('#themeIcon');
      if (icon) icon.textContent = root.getAttribute('data-theme') === 'light' ? 'N' : 'D';
    }
    paintTheme();
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (_) {}
      paintTheme();
    });
  }

  // Content-only pages load the shared course index on the first search.
  // Cache and retry the load; do not add 1 MB to every initial page visit.
  function setupHeaderSearch(header) {
    if (window.CmdPalette) return;
    var button = header.querySelector('[data-cmd-palette]');
    var pending = null;
    var searchTitle = button.title;
    function loadScript(name) {
      return new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = HEADER_BASE + name + '?v=20261222a';
        script.onload = resolve;
        script.onerror = function () { script.remove(); reject(new Error('search asset unavailable')); };
        document.head.appendChild(script);
      });
    }
    function openSearch() {
      if (window.CmdPalette) { window.CmdPalette.open(); return; }
      button.setAttribute('aria-busy', 'true');
      button.removeAttribute('data-search-error');
      if (!pending) pending = (typeof PHASES === 'undefined' ? loadScript('data.js') : Promise.resolve())
        .then(function () { return loadScript('search-terms.js').catch(function () {}); }) // 缺少说法对照时搜索仍可用
        .then(function () { return loadScript('cmdpalette.js'); });
      pending.then(function () {
        button.removeAttribute('aria-busy');
        button.title = searchTitle;
        window.CmdPalette.open();
      }).catch(function () {
        pending = null;
        button.removeAttribute('aria-busy');
        button.setAttribute('data-search-error', 'true');
        button.title = '搜索暂不可用，点击重试';
      });
    }
    button.addEventListener('click', function () { if (!window.CmdPalette) openSearch(); });
    document.addEventListener('keydown', function (event) {
      if (!window.CmdPalette && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
    });
  }

  var BANNER_KEY = 'aifs:banner:dismissed';
  var BANNER_ID = 'manuals-zh-20261121';
  var BANNER_HTML = '<div class="site-banner-inner">'
    + '<span class="site-banner-tag">新增</span>'
    + '<p class="site-banner-text">'
    + '<span class="site-banner-long">LangChain、Agent Substrate、vLLM、Miles、SGLang、A2A、Docker Sandboxes 与逆向工程中文手册。</span>'
    + '<span class="site-banner-short">深入理解一个主题。</span>'
    + '<a class="site-banner-link" href="' + (HEADER_BASE || '/') + 'manuals.html">阅读手册<span aria-hidden="true"> →</span></a>'
    + '</p>'
    + '<button type="button" class="site-banner-close" aria-label="关闭手册公告">'
    + '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">'
    + '<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" fill="none"/></svg>'
    + '</button></div>';

  function bannerDismissed() {
    try {
      return localStorage.getItem(BANNER_KEY) === BANNER_ID;
    } catch (_) {
      return false;
    }
  }

  function rememberBannerDismissed() {
    try {
      localStorage.setItem(BANNER_KEY, BANNER_ID);
    } catch (_) {}
  }

  function setupBanner() {
    var root = document.documentElement;
    root.classList.remove('site-banner-pending');
    var header = document.querySelector('.site-header');
    if (!header || !header.parentNode || root.hasAttribute('data-poster') || document.querySelector('.site-banner') || bannerDismissed()) {
      if (!root.classList.contains('has-site-banner')) {
        root.style.removeProperty('--site-banner-h');
        root.style.removeProperty('--site-banner-offset');
      }
      return;
    }

    var banner = document.createElement('aside');
    banner.className = 'site-banner';
    banner.setAttribute('aria-label', '手册公告');
    banner.innerHTML = BANNER_HTML;
    adaptRouteTree(banner);
    header.parentNode.insertBefore(banner, header);
    root.classList.add('has-site-banner');

    var height = 0;
    var frame = 0;

    function syncOffset() {
      frame = 0;
      var offset = Math.max(0, height - (window.pageYOffset || root.scrollTop || 0));
      root.style.setProperty('--site-banner-offset', offset + 'px');
    }

    function requestSync() {
      if (!frame) frame = window.requestAnimationFrame(syncOffset);
    }

    function measure() {
      height = banner.offsetHeight;
      root.style.setProperty('--site-banner-h', height + 'px');
      syncOffset();
    }

    var resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (resizeObserver) resizeObserver.observe(banner);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', requestSync, { passive: true });
    measure();

    banner.querySelector('.site-banner-close').addEventListener('click', function () {
      rememberBannerDismissed();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', requestSync);
      if (frame) window.cancelAnimationFrame(frame);
      var scrollY = window.pageYOffset || root.scrollTop || 0;
      banner.parentNode.removeChild(banner);
      root.classList.remove('has-site-banner');
      root.style.removeProperty('--site-banner-h');
      root.style.removeProperty('--site-banner-offset');
      if (scrollY > 0) window.scrollTo({ top: Math.max(0, scrollY - height), behavior: 'instant' });
      var logo = header.querySelector('.logo');
      if (logo) logo.focus();
    });
  }

  function tabItemHref(href, base) {
    return href.charAt(0) === '/' ? href : base + href;
  }

  function isTabItemActive(itemHref, current, pathname) {
    if (itemHref === 'practice') return /^\/practice(?:\/|$)/.test(pathname);
    if (itemHref === 'catalog.html') return current === 'catalog.html' || /^\/(?:hubs\/)?phase\//.test(pathname);
    if (itemHref === 'projects.html') return current === 'projects.html' || current === 'project.html' || /^\/project\//.test(pathname);
    if (itemHref === 'roadmap.html') return current === 'roadmap.html' || current === 'prereqs.html' || current === 'path.html';
    return pageFile(itemHref) === current && !/^\/(?:practice|interviews|cheatsheets|manual|project|hubs|glossary|phase|lessons)(?:-|\/|$)/.test(pathname);
  }

  function setupTabBar() {
    var header = document.querySelector('.site-header');
    if (document.querySelector('.site-tabbar') || !header) return;
    if (document.documentElement.hasAttribute('data-poster') || document.querySelector('.lesson-layout')) return;
    var logo = header.querySelector('.logo');
    var logoHref = logo && logo.getAttribute('href') || '';
    var base = logoHref.replace(/index\.html(?:[?#].*)?$/, '');
    var bar = document.createElement('nav');
    bar.className = 'site-tabbar';
    bar.setAttribute('aria-label', '栏目导航');
    var current = pageFile(location.href);
    var pathname = sitePath();
    var html = '';
    for (var i = 0; i < TAB_ITEMS.length; i++) {
      var item = TAB_ITEMS[i];
      var active = isTabItemActive(item.href, current, pathname);
      html += '<a href="' + tabItemHref(item.href, base) + '"' + (active ? ' aria-current="page"' : '') + '>'
        + '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="' + item.icon + '"/></svg>'
        + '<span>' + item.label + '</span></a>';
    }
    bar.innerHTML = html;
    adaptRouteTree(bar);
    document.body.appendChild(bar);
    document.body.classList.add('has-site-tabbar');
  }

  function load() {
    setupBanner();
    setupTabBar();
    var headers = document.querySelectorAll('.site-header');
    for (var i = 0; i < headers.length; i++) {
      setupHeaderTheme(headers[i]);
      setupHeaderSearch(headers[i]);
      setupNavigation(headers[i]);
    }
    loadStars();
    ensureThemeMenu();
    ensureNarration();
    ensureStarNudge();
  }

  setupRouteLinks();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
