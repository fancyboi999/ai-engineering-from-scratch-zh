(function () {
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var Start = window.AIFSStart || null;
  var DOMAINS = ['building-and-deploying', 'software-fundamentals', 'coding-agents', 'shaping-the-build'];
  var REPO_TREE = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/';
  var TITLES = {
    'phases/11-llm-engineering/01-prompt-engineering': 'Prompt Engineering',
    'phases/11-llm-engineering/04-embeddings': '嵌入（embedding）与向量表示',
    'phases/11-llm-engineering/06-rag': 'RAG（检索增强生成）',
    'phases/11-llm-engineering/07-advanced-rag': '进阶 RAG',
    'phases/11-llm-engineering/10-evaluation': '评估与测试 LLM 应用',
    'phases/11-llm-engineering/13-production-app': '构建一个生产级 LLM 应用',
    'phases/19-capstone-projects/08-production-rag-chatbot': '受监管垂直领域的生产级 RAG 聊天机器人',
    'phases/13-tools-and-protocols/01-the-tool-interface': '工具接口',
    'phases/11-llm-engineering/09-function-calling': 'Function Calling 与 Tool Use',
    'phases/14-agent-engineering/01-the-agent-loop': 'Agent 循环',
    'phases/14-agent-engineering/06-tool-use-and-function-calling': '工具使用与函数调用',
    'phases/14-agent-engineering/07-memory-virtual-context-memgpt': 'Agent 记忆',
    'phases/14-agent-engineering/30-eval-driven-agent-development': '评估驱动的 Agent 开发',
    'phases/14-agent-engineering/42-agent-workbench-capstone': '交付一个可复用的 Agent 工作台包',
    'phases/07-transformers-deep-dive/01-why-transformers': '为什么需要 transformer',
    'phases/07-transformers-deep-dive/02-self-attention-from-scratch': '从零实现 Self-Attention',
    'phases/10-llms-from-scratch/01-tokenizers': '分词器',
    'phases/10-llms-from-scratch/04-pre-training-mini-gpt': '预训练一个 Mini GPT',
    'phases/10-llms-from-scratch/10-evaluation': '评估：基准、eval、LM Harness',
    'phases/19-capstone-projects/35-gpt-model-assembly': 'GPT 模型组装',
    'phases/11-llm-engineering/12-guardrails': '护栏、安全与内容过滤',
    'phases/17-infrastructure-and-production/04-vllm-serving-internals': '推理服务引擎内部机制',
    'phases/17-infrastructure-and-production/13-llm-observability': 'LLM 可观测性栈选型',
    'phases/17-infrastructure-and-production/23-sre-for-ai': '面向 AI 的 SRE',
    'phases/19-capstone-projects/11-llm-observability-dashboard': 'LLM 可观测性与评测看板',
    'phases/13-tools-and-protocols/02-function-calling-deep-dive': 'Function Calling 深入剖析——OpenAI、Anthropic、Gemini',
    'phases/13-tools-and-protocols/05-tool-schema-design': '工具 Schema 设计——命名、描述、参数约束',
    'phases/13-tools-and-protocols/06-mcp-fundamentals': 'MCP 基础：无状态请求与 JSON-RPC',
    'phases/13-tools-and-protocols/07-building-an-mcp-server': '构建 MCP Server：无状态 Python 与 TypeScript',
    'phases/13-tools-and-protocols/08-building-an-mcp-client': '构建 MCP Client：发现、路由与双时代回退',
    'phases/13-tools-and-protocols/09-mcp-transports': 'MCP Transports：stdio 与无状态 Streamable HTTP',
    'phases/13-tools-and-protocols/15-mcp-security-tool-poisoning': 'MCP 安全：投毒元数据、路由与 MRTR 状态',
    'phases/13-tools-and-protocols/16-mcp-security-oauth-2-1': 'MCP 授权：CIMD、签发方绑定、PKCE 与权限升级',
    'phases/19-capstone-projects/21-tool-registry-schema-validation': '带 Schema 校验的 Tool Registry'
  };

  function savedTheme() {
    try {
      var value = localStorage.getItem('theme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function updateThemeIcon() {
    var icon = document.getElementById('themeIcon');
    var button = document.getElementById('themeToggle');
    var theme = root.getAttribute('data-theme');
    if (icon) icon.textContent = theme === 'light' ? 'N' : 'D';
    if (button) button.setAttribute('aria-label', theme === 'light' ? '切换为深色主题' : '切换为浅色主题');
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    updateThemeIcon();
  }

  function storeTheme(theme) {
    try {
      localStorage.setItem('theme', theme);
    } catch (error) {}
  }

  function reducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function careerScrollBehavior() {
    return reducedMotion() ? 'auto' : 'smooth';
  }

  function hashId(hash) {
    if (!hash || hash.charAt(0) !== '#') return '';
    try {
      return decodeURIComponent(hash.slice(1));
    } catch (error) {
      return '';
    }
  }

  function doorFromHash(hash) {
    var id = hashId(hash);
    if (id.indexOf('career-') === 0 || id === 'placementCheck') return 'builder';
    var match = /^door-(new|builder|advanced)$/.exec(id);
    return match ? match[1] : null;
  }

  function domainFromHash(hash) {
    var id = hashId(hash);
    return DOMAINS.indexOf(id) >= 0 ? id : null;
  }

  function savedLevel() {
    try {
      return Start ? Start.getLevel() : null;
    } catch (error) {
      return null;
    }
  }

  function setAttr(name, value) {
    if (value) root.setAttribute(name, value);
    else root.removeAttribute(name);
  }

  function replaceHash(hash) {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    var url = window.location.pathname + window.location.search + hash;
    window.history.replaceState(window.history.state, '', url);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    var key;
    for (key in attrs || {}) {
      if (key === 'text') node.textContent = attrs[key];
      else if (key === 'className') node.className = attrs[key];
      else node.setAttribute(key, attrs[key]);
    }
    (children || []).forEach(function (child) {
      if (child) node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function lessonHref(path) {
    return Start ? Start.lessonUrl(path) : '/lessons/' + path.replace(/^phases\//, '') + '/';
  }

  function lessonTitle(path) {
    if (TITLES[path]) return TITLES[path];
    var slug = path.split('/').pop().replace(/^\d+-/, '');
    return slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
  }

  function careerGuideFromHash(hash) {
    if (!hash || hash.indexOf('#career-route-') !== 0) return null;
    var id = hashId(hash);
    if (!id) return null;
    var guide = document.getElementById(id);
    return guide && guide.matches('details.career-guide') ? guide : null;
  }

  function closeOtherCareerGuides(activeGuide) {
    document.querySelectorAll('details.career-guide').forEach(function (guide) {
      if (guide !== activeGuide) guide.open = false;
    });
  }

  function trackCareerGuide(guide) {
    guide.addEventListener('toggle', function () {
      var hash = '#' + guide.id;
      if (guide.open) {
        if (window.location.hash !== hash) replaceHash(hash);
      } else if (window.location.hash === hash) {
        replaceHash('');
      }
    });
  }

  function syncDoors() {
    var level = root.getAttribute('data-lp-door');
    document.querySelectorAll('[data-door]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-door') === level));
    });
  }

  function showDoor(level, persist) {
    setAttr('data-lp-door', level);
    syncDoors();
    if (!persist) return;
    if (Start) Start.setLevel(level);
    var door = doorFromHash(window.location.hash);
    if (door && door !== level && window.history && window.history.replaceState) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }

  function revealCareerGuide(hash, moveFocus) {
    var guide = careerGuideFromHash(hash);
    if (!guide) return false;
    showDoor('builder', false);
    closeOtherCareerGuides(guide);
    guide.open = true;
    window.requestAnimationFrame(function () {
      var summary = guide.querySelector('summary');
      if (moveFocus && summary) {
        try {
          summary.focus({ preventScroll: true });
        } catch (error) {
          summary.focus();
        }
      }
      guide.scrollIntoView({
        behavior: careerScrollBehavior(),
        block: 'start'
      });
    });
    return true;
  }

  function syncDomains() {
    var open = root.getAttribute('data-lp-domain');
    document.querySelectorAll('.learning-paths-domain-link').forEach(function (link) {
      link.setAttribute('aria-expanded', String(link.getAttribute('aria-controls') === open));
    });
  }

  function revealDomain(id, keyboard) {
    var section = document.getElementById(id);
    if (!section) return;
    window.requestAnimationFrame(function () {
      var rect = section.getBoundingClientRect();
      var hidden = rect.top < 0 || rect.top > (window.innerHeight || 0) * 0.6;
      if (hidden) section.scrollIntoView({ behavior: keyboard ? 'auto' : careerScrollBehavior(), block: 'start' });
      if (keyboard) {
        var heading = section.querySelector('h2');
        if (heading) {
          try {
            heading.focus({ preventScroll: true });
          } catch (error) {
            heading.focus();
          }
        }
      }
    });
  }

  function openDomain(id, keyboard) {
    setAttr('data-lp-domain', id);
    syncDomains();
    if (id) revealDomain(id, keyboard);
  }

  function enter(panel, keyboard) {
    if (!panel || keyboard || reducedMotion()) return;
    panel.classList.remove('lp-enter');
    void panel.offsetWidth;
    panel.classList.add('lp-enter');
  }

  function renderNew(body) {
    var first = Start.BEGINNER[0];
    var list = el('ol', { className: 'lp-week' }, Start.BEGINNER.map(function (lesson) {
      return el('li', {}, [
        el('a', { href: lessonHref(lesson.path) }, [
          el('span', { className: 'lp-week-title', text: lesson.title }),
          el('span', { className: 'lp-week-min', text: lesson.minutes + ' 分钟' })
        ]),
        el('p', { text: lesson.why })
      ]);
    }));
    body.appendChild(el('div', { className: 'lp-first' }, [
      el('a', { className: 'lp-primary', href: Start.lessonUrl(first.path, { playground: '1' }) }, [
        el('span', { className: 'lp-primary-label', text: '运行你的第一节课' }),
        el('strong', { text: first.title })
      ]),
      el('p', { className: 'lp-first-note', text: '代码直接在浏览器里运行。不用安装，也不用注册账号。' })
    ]));
    body.appendChild(el('h3', { text: '你的第一周' }));
    body.appendChild(list);
    body.appendChild(el('p', { className: 'lp-aside' }, [
      '没学过 Python？先学',
      el('a', { href: lessonHref(Start.PYTHON_PREP.path), text: Start.PYTHON_PREP.title }),
      '（' + Start.PYTHON_PREP.minutes + ' 分钟）。' + Start.PYTHON_PREP.why
    ]));
    body.appendChild(el('p', { className: 'lp-aside' }, [
      '配置电脑放到后面，等某节课用到时再做：',
      el('a', { href: lessonHref(Start.SETUP.path), text: Start.SETUP.title }),
      '。'
    ]));
  }

  function renderGoalPlan(plan, goal) {
    plan.textContent = '';
    if (!goal) {
      plan.hidden = true;
      return;
    }
    plan.hidden = false;
    var first = goal.lessons[0];
    plan.appendChild(el('a', { className: 'lp-primary', href: lessonHref(first) }, [
      el('span', { className: 'lp-primary-label', text: '从这里开始' }),
      el('strong', { text: lessonTitle(first) })
    ]));
    plan.appendChild(el('ol', { className: 'lp-goal-steps', 'aria-label': goal.title + '：按顺序学习的课程' }, goal.lessons.map(function (path) {
      return el('li', {}, [el('a', { href: lessonHref(path), text: lessonTitle(path) })]);
    })));
    plan.appendChild(el('p', { className: 'lp-aside' }, [
      '然后做项目：',
      el('a', { href: lessonHref(goal.project), text: lessonTitle(goal.project) }),
      '。'
    ]));
  }

  function renderBuilder(body) {
    var plan = el('div', { className: 'lp-goal-plan', id: 'goalPlan', 'aria-live': 'polite' });
    var selected = Start.getGoal();
    var cards = Start.GOALS.map(function (goal) {
      var card = el('button', {
        className: 'lp-goal',
        type: 'button',
        'data-goal': goal.id,
        'aria-controls': 'goalPlan',
        'aria-expanded': String(goal.id === selected)
      }, [
        el('strong', { text: goal.title }),
        el('span', { className: 'lp-goal-outcome', text: goal.outcome }),
        el('span', { className: 'lp-goal-meta', text: goal.lessons.length + ' 节课，再做一个项目' })
      ]);
      card.addEventListener('click', function () {
        Start.setGoal(goal.id);
        cards.forEach(function (other) {
          other.setAttribute('aria-expanded', String(other === card));
        });
        renderGoalPlan(plan, goal);
      });
      return card;
    });
    body.appendChild(el('div', { className: 'lp-goals' }, cards));
    body.appendChild(plan);
    renderGoalPlan(plan, Start.goalById(selected));
  }

  function renderAdvanced(body) {
    body.appendChild(el('div', { className: 'lp-links' }, Start.ADVANCED.map(function (item) {
      var href = item.repo ? REPO_TREE + item.href : item.href;
      var attrs = { className: 'lp-link', href: href };
      if (item.repo) {
        attrs.target = '_blank';
        attrs.rel = 'noopener';
      }
      return el('a', attrs, [el('strong', { text: item.title }), el('span', { text: item.detail })]);
    })));
    body.appendChild(el('p', { className: 'lp-aside' }, [
      '更习惯用自己的编辑器？克隆',
      el('a', { href: 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh', target: '_blank', rel: 'noopener', text: '中文仓库' }),
      '，在任意一课的 code 目录里运行它的测试，例如 ',
      el('code', { text: 'python3 -m unittest discover tests' }),
      '。'
    ]));
  }

  function renderDoors() {
    if (!Start) return;
    Start.DOORS.forEach(function (door) {
      var button = document.querySelector('[data-door="' + door.id + '"]');
      if (!button) return;
      button.querySelector('.lp-door-label').textContent = door.label;
      button.querySelector('.lp-door-question').textContent = door.question;
      button.querySelector('.lp-door-promise').textContent = door.promise;
    });
    var renderers = { new: renderNew, builder: renderBuilder, advanced: renderAdvanced };
    document.querySelectorAll('[data-door-render]').forEach(function (body) {
      var render = renderers[body.getAttribute('data-door-render')];
      if (render && !body.firstChild) render(body);
    });
  }

  function bindDoors() {
    document.querySelectorAll('[data-door]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        var level = button.getAttribute('data-door');
        var keyboard = event.detail === 0;
        var changed = root.getAttribute('data-lp-door') !== level;
        showDoor(level, true);
        var panel = document.getElementById('door-' + level);
        if (!panel || !changed) return;
        enter(panel, keyboard);
        window.requestAnimationFrame(function () {
          var rect = panel.getBoundingClientRect();
          if (rect.top > (window.innerHeight || 0) - 160) {
            panel.scrollIntoView({ behavior: keyboard ? 'auto' : careerScrollBehavior(), block: 'start' });
          }
        });
      });
    });
    document.querySelectorAll('[data-door-change]').forEach(function (button) {
      button.addEventListener('click', function () {
        var previous = root.getAttribute('data-lp-door');
        showDoor(null, true);
        var door = document.querySelector('[data-door="' + previous + '"]') || document.querySelector('[data-door]');
        if (door) {
          try {
            door.focus({ preventScroll: true });
          } catch (error) {
            door.focus();
          }
          door.scrollIntoView({ behavior: 'auto', block: 'center' });
        }
      });
    });
  }

  function bindDomains() {
    document.querySelectorAll('.learning-paths-domain-link').forEach(function (link) {
      link.addEventListener('click', function (event) {
        var id = link.getAttribute('aria-controls');
        if (DOMAINS.indexOf(id) < 0) return;
        event.preventDefault();
        var keyboard = event.detail === 0;
        if (root.getAttribute('data-lp-domain') === id) {
          openDomain(null, keyboard);
          if (window.location.hash === '#' + id) replaceHash('');
          return;
        }
        replaceHash('#' + id);
        openDomain(id, keyboard);
      });
    });
  }

  function revealPlacement() {
    // The deferred quiz mounts on DOMContentLoaded, after the doors render.
    window.requestAnimationFrame(function () {
      if (hashId(window.location.hash) !== 'placementCheck') return;
      var panel = document.getElementById('placementCheck');
      if (!panel) return;
      var heading = panel.querySelector('.placement-title');
      if (heading) heading.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  function routeHash(moveFocus) {
    var hash = window.location.hash;
    if (revealCareerGuide(hash, moveFocus)) return;
    var door = doorFromHash(hash);
    if (door) showDoor(door, false);
    if (hashId(hash) === 'placementCheck') revealPlacement();
    var domain = domainFromHash(hash);
    if (domain) openDomain(domain, moveFocus);
  }

  applyTheme(savedTheme() || systemTheme());
  root.setAttribute('data-lp-js', '');
  setAttr('data-lp-door', doorFromHash(window.location.hash) || savedLevel());
  setAttr('data-lp-domain', domainFromHash(window.location.hash));

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('themeToggle');
    if (button) {
      updateThemeIcon();
      button.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(next);
        storeTheme(next);
      });
    }

    renderDoors();
    syncDoors();
    syncDomains();
    bindDoors();
    bindDomains();
    document.querySelectorAll('details.career-guide').forEach(trackCareerGuide);
    revealCareerGuide(window.location.hash, false);
    if (hashId(window.location.hash) === 'placementCheck') revealPlacement();
    document.querySelectorAll('.lp-test-link').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
        // Repeating the same fragment does not fire hashchange.
        if (window.location.hash === link.hash) {
          event.preventDefault();
          routeHash(true);
        }
      });
    });
  });

  window.addEventListener('hashchange', function () {
    routeHash(true);
  });

  window.addEventListener('storage', function (event) {
    if (event.key === 'theme') applyTheme(savedTheme() || systemTheme());
  });

  if (media) {
    var syncSystemTheme = function () {
      if (!savedTheme()) applyTheme(systemTheme());
    };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', syncSystemTheme);
    else if (typeof media.addListener === 'function') media.addListener(syncSystemTheme);
  }
})();
