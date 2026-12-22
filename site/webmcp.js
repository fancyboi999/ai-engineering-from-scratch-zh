(function (root) {
  'use strict';

  var ANNOTATIONS = { readOnlyHint: true };
  var KINDS = ['all', 'lesson', 'project'];

  function modelContext(win) {
    var candidates = [win.document && win.document.modelContext, win.navigator && win.navigator.modelContext];
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] && typeof candidates[i].registerTool === 'function') return candidates[i];
    }
    return null;
  }

  function sameOrigin(win, target) {
    var url = new URL(target, win.location.origin);
    if (url.origin !== win.location.origin) throw new Error('Only pages on ' + win.location.origin + ' can be opened.');
    return url;
  }

  function getJson(win, target, params, options) {
    var url = sameOrigin(win, target);
    Object.keys(params).forEach(function (key) {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') url.searchParams.set(key, String(params[key]));
    });
    var init = { headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (options && options.signal) init.signal = options.signal;
    return win.fetch(url.href, init).then(function (response) {
      return response.json().catch(function () { return null; }).then(function (body) {
        if (!response.ok) throw new Error((body && (body.detail || body.title)) || '请求失败，状态码 ' + response.status + '.');
        return body;
      });
    });
  }

  function lessonPath(url) {
    var match = /\/tree\/main\/(phases\/[^/]+\/[^/]+)\/?$/.exec(String(url || ''));
    return match ? match[1] : null;
  }

  function phaseList(win) {
    var phases = win.PHASES;
    if (Array.isArray(phases)) return phases;
    return typeof PHASES !== 'undefined' && Array.isArray(PHASES) ? PHASES : null;
  }

  function tools(win) {
    var list = [
      {
        name: 'search_course',
        title: '搜索课程',
        description: '搜索 AI Engineering from Scratch 中文版的课程、术语、手册、编程练习与面试题。返回按相关性排序的 Markdown 段落，每段附页面 URL。',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', minLength: 1, maxLength: 300, description: '关键词或自然语言问题。' },
            limit: { type: 'integer', minimum: 1, maximum: 20, default: 8, description: '最多返回的段落数。' }
          },
          required: ['query'],
          additionalProperties: false
        },
        annotations: ANNOTATIONS,
        execute: function (input, options) {
          return getJson(win, '/.well-known/search', { q: input.query, limit: input.limit }, options);
        }
      },
      {
        name: 'list_course_catalog',
        title: '列出课程与项目',
        description: '列出已发布的课程与项目，附资源路径、页面 URL 与源链接。query 中每个词都必须匹配标题、简介或路径。中文整句原样匹配不到时，去掉疑问词后按主题词再匹配。用 offset 分页。',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', maxLength: 200, default: '', description: '要匹配的词；留空列出全部。' },
            kind: { type: 'string', enum: KINDS, default: 'all', description: '要包含的资源类别。' },
            limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: '最多返回的结果数。' },
            offset: { type: 'integer', minimum: 0, maximum: 10000, default: 0, description: '从 0 开始的偏移量；用 nextOffset 继续翻页。' }
          },
          additionalProperties: false
        },
        annotations: ANNOTATIONS,
        execute: function (input, options) {
          var args = input || {};
          return getJson(win, '/api/v1/catalog', { q: args.query, kind: args.kind, limit: args.limit, offset: args.offset }, options);
        }
      },
      {
        name: 'read_lesson_markdown',
        title: '以 Markdown 读取课程',
        description: '按 list_course_catalog 或 list_phases 返回的精确路径读取课程或项目的中文 Markdown 原文，例如 phases/00-setup-and-tooling/01-dev-environment。',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string', minLength: 1, maxLength: 240, description: '精确的资源路径。' }
          },
          required: ['path'],
          additionalProperties: false
        },
        annotations: ANNOTATIONS,
        execute: function (input, options) {
          return getJson(win, '/api/v1/resource', { path: input.path }, options).then(function (resource) {
            return { path: resource.path, title: resource.title, url: resource.url, markdown: resource.markdown };
          });
        }
      },
      {
        name: 'open_course_page',
        title: '打开课程页面',
        description: '把当前标签页导航到本站页面，例如其他工具返回的课程 URL。只打开本站页面，外部链接不会被打开。',
        inputSchema: {
          type: 'object',
          properties: {
            url: { type: 'string', minLength: 1, maxLength: 2048, description: '路径（如 /lessons/00-setup-and-tooling/01-dev-environment/），或本站的完整 URL。' }
          },
          required: ['url'],
          additionalProperties: false
        },
        annotations: { readOnlyHint: false },
        execute: function (input) {
          var url = sameOrigin(win, input.url);
          win.location.assign(url.href);
          return Promise.resolve({ opened: url.href });
        }
      }
    ];
    if (phaseList(win)) {
      list.push({
        name: 'list_phases',
        title: '列出课程阶段',
        description: '列出课程各阶段及课数，或列出某个阶段的课程及 read_lesson_markdown 接受的路径。',
        inputSchema: {
          type: 'object',
          properties: {
            phase: { type: 'integer', minimum: 0, maximum: 99, description: '阶段编号；省略则列出全部阶段。' }
          },
          additionalProperties: false
        },
        annotations: ANNOTATIONS,
        execute: function (input) {
          var phases = phaseList(win) || [];
          var wanted = input && typeof input.phase === 'number' ? input.phase : null;
          if (wanted === null) {
            return Promise.resolve({ phases: phases.map(function (phase) {
              return { phase: phase.id, name: phase.name, description: phase.desc || '', lessons: (phase.lessons || []).length };
            }) });
          }
          var found = phases.filter(function (phase) { return phase.id === wanted; })[0];
          if (!found) return Promise.reject(new Error('No phase ' + wanted + '.'));
          return Promise.resolve({ phase: found.id, name: found.name, lessons: (found.lessons || []).map(function (lesson) {
            return { title: lesson.name, path: lessonPath(lesson.url), summary: lesson.summary || '' };
          }) });
        }
      });
    }
    return list;
  }

  function register(win) {
    var context = modelContext(win);
    if (!context) return [];
    return tools(win).filter(function (tool) {
      try {
        var pending = context.registerTool(tool);
        if (pending && typeof pending.then === 'function') pending.then(null, function () {});
        return true;
      } catch (error) {
        return false;
      }
    }).map(function (tool) { return tool.name; });
  }

  var api = { register: register, tools: tools, modelContext: modelContext };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root && root.document) register(root);
}(typeof window !== 'undefined' ? window : this));
