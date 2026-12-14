(function (root) {
  'use strict';

  var LEVEL_KEY = 'aifs:start-level';
  var PLACEMENT_KEY = 'aifs:placement';
  var LEVELS = ['new', 'builder', 'advanced'];

  var DOORS = [
    {
      id: 'new',
      label: '刚接触 AI',
      question: '我是 AI 或机器学习新手。',
      promise: '两分钟内跑通第一段代码，什么都不用装。'
    },
    {
      id: 'builder',
      label: '我会写代码',
      question: '我写软件，想用 AI 做东西。',
      promise: '跳过已经会的，这周就交付一个能用的项目。'
    },
    {
      id: 'advanced',
      label: '我在做 AI',
      question: '我已经在和模型打交道，想学得更深。',
      promise: '几秒内找到需要的那节课、那本手册或那个 API。'
    }
  ];

  var BEGINNER = [
    { path: 'phases/02-ml-fundamentals/01-what-is-machine-learning', title: '什么是机器学习', minutes: 45, why: '一节课看清整个领域，代码直接在页面里运行。' },
    { path: 'phases/01-math-foundations/01-linear-algebra-intuition', title: '线性代数直觉', minutes: 60, why: '先把向量和矩阵看成图，再看公式。' },
    { path: 'phases/01-math-foundations/02-vectors-matrices-operations', title: '向量、矩阵与运算', minutes: 60, why: '所有模型都由这些运算搭起来。' },
    { path: 'phases/01-math-foundations/04-calculus-for-ml', title: '机器学习中的微积分', minutes: 60, why: '模型靠它知道该往哪个方向改进。' },
    { path: 'phases/02-ml-fundamentals/02-linear-regression', title: '线性回归', minutes: 90, why: '你的第一个模型，用你自己写的代码训练。' },
    { path: 'phases/03-deep-learning-core/01-the-perceptron', title: '感知机', minutes: 60, why: '所有神经网络都从这个神经元开始。' }
  ];

  var PYTHON_PREP = { path: 'phases/00-setup-and-tooling/13-python-for-ai-engineering', title: 'AI 工程的 Python 基础', minutes: 120, why: '只在你没学过 Python 时需要，同样能在页面里运行。' };
  var SETUP = { path: 'phases/00-setup-and-tooling/01-dev-environment', title: '开发环境', minutes: 45, why: '等某节课第一次用到时，再配置你的电脑。' };

  var GOALS = [
    {
      id: 'rag',
      title: '交付一个 RAG 应用',
      outcome: '一个基于你自己文档回答问题的聊天机器人，并为回答写好测试。',
      lessons: [
        'phases/11-llm-engineering/01-prompt-engineering',
        'phases/11-llm-engineering/04-embeddings',
        'phases/11-llm-engineering/06-rag',
        'phases/11-llm-engineering/07-advanced-rag',
        'phases/11-llm-engineering/10-evaluation',
        'phases/11-llm-engineering/13-production-app'
      ],
      project: 'phases/19-capstone-projects/08-production-rag-chatbot'
    },
    {
      id: 'agent',
      title: '构建一个 agent',
      outcome: '一个会用工具的 agent，带记忆、检查和停止条件。',
      lessons: [
        'phases/13-tools-and-protocols/01-the-tool-interface',
        'phases/11-llm-engineering/09-function-calling',
        'phases/14-agent-engineering/01-the-agent-loop',
        'phases/14-agent-engineering/06-tool-use-and-function-calling',
        'phases/14-agent-engineering/07-memory-virtual-context-memgpt',
        'phases/14-agent-engineering/30-eval-driven-agent-development'
      ],
      project: 'phases/14-agent-engineering/42-agent-workbench-capstone'
    },
    {
      id: 'llm',
      title: '弄懂 LLM 的原理',
      outcome: '一个由你亲手构建、训练和评估的小型 GPT。',
      lessons: [
        'phases/07-transformers-deep-dive/01-why-transformers',
        'phases/07-transformers-deep-dive/02-self-attention-from-scratch',
        'phases/10-llms-from-scratch/01-tokenizers',
        'phases/10-llms-from-scratch/04-pre-training-mini-gpt',
        'phases/10-llms-from-scratch/10-evaluation'
      ],
      project: 'phases/19-capstone-projects/35-gpt-model-assembly'
    },
    {
      id: 'production',
      title: '在生产环境运行 AI',
      outcome: '一个已上线的模型服务，带评估、护栏、追踪和值班预案。',
      lessons: [
        'phases/11-llm-engineering/10-evaluation',
        'phases/11-llm-engineering/12-guardrails',
        'phases/17-infrastructure-and-production/04-vllm-serving-internals',
        'phases/17-infrastructure-and-production/13-llm-observability',
        'phases/17-infrastructure-and-production/23-sre-for-ai'
      ],
      project: 'phases/19-capstone-projects/11-llm-observability-dashboard'
    },
    {
      id: 'tools-mcp',
      title: '用 MCP 接入工具',
      outcome: '经过校验的工具调用，以及一套能接进你应用的 MCP client 和 server。',
      lessons: [
        'phases/13-tools-and-protocols/02-function-calling-deep-dive',
        'phases/13-tools-and-protocols/05-tool-schema-design',
        'phases/13-tools-and-protocols/06-mcp-fundamentals',
        'phases/13-tools-and-protocols/07-building-an-mcp-server',
        'phases/13-tools-and-protocols/08-building-an-mcp-client',
        'phases/13-tools-and-protocols/09-mcp-transports',
        'phases/13-tools-and-protocols/15-mcp-security-tool-poisoning',
        'phases/13-tools-and-protocols/16-mcp-security-oauth-2-1'
      ],
      project: 'phases/19-capstone-projects/21-tool-registry-schema-validation'
    }
  ];

  var PLACEMENT = [
    { phase: 0, name: 'Python 基础', lesson: 'phases/00-setup-and-tooling/13-python-for-ai-engineering', title: 'AI 工程的 Python 基础' },
    { phase: 1, name: '数学基础', lesson: 'phases/01-math-foundations/02-vectors-matrices-operations', title: '向量、矩阵与运算' },
    { phase: 2, name: '机器学习基础', lesson: 'phases/02-ml-fundamentals/02-linear-regression', title: '线性回归' },
    { phase: 3, name: '深度学习核心', lesson: 'phases/03-deep-learning-core/03-backpropagation', title: '从零实现反向传播' },
    { phase: 7, name: 'Transformer', lesson: 'phases/07-transformers-deep-dive/02-self-attention-from-scratch', title: '从零实现 Self-Attention' },
    { phase: 10, name: '从零实现 LLM', lesson: 'phases/10-llms-from-scratch/01-tokenizers', title: '分词器' },
    { phase: 11, name: 'LLM 工程', lesson: 'phases/11-llm-engineering/06-rag', title: 'RAG' },
    { phase: 13, name: '工具与协议', lesson: 'phases/13-tools-and-protocols/06-mcp-fundamentals', title: 'MCP 基础' },
    { phase: 14, name: 'Agent 工程', lesson: 'phases/14-agent-engineering/01-the-agent-loop', title: 'Agent 循环' },
    { phase: 17, name: '基础设施与生产', lesson: 'phases/17-infrastructure-and-production/04-vllm-serving-internals', title: '推理服务引擎内部机制' }
  ];

  var ADVANCED = [
    { href: 'catalog.html', title: '全部课程，可筛选', detail: '按阶段、语言以及能否在浏览器里运行来筛选。' },
    { href: 'manuals.html', title: '技术手册', detail: 'vLLM、SGLang、LangChain、A2A、Agent Substrate、Docker Sandboxes 等。' },
    { href: 'inside-an-llm-serving-gpu.html', title: 'LLM 推理 GPU 内部', detail: '跟踪一个请求穿过调度器、KV cache 和 kernel 的全过程。' },
    { href: 'phases/19-capstone-projects', title: '综合项目', detail: '综合多个阶段的端到端构建。', repo: true },
    { href: '/interviews', title: '面试练习', detail: '对照课程评分的面试题和故障场景。' },
    { href: 'developer.html', title: 'API 与 MCP 服务', detail: '从你自己的工具和 agent 里查询课程。' },
    { href: 'skills.html', title: '给编程 agent 的技能', detail: '让你的 agent 在你的仓库里讲课并测试课程。' }
  ];

  function storage() {
    try {
      return root.localStorage || null;
    } catch (_) {
      return null;
    }
  }

  function readJson(key) {
    var store = storage();
    if (!store) return null;
    try {
      return JSON.parse(store.getItem(key) || 'null');
    } catch (_) {
      return null;
    }
  }

  function writeJson(key, value) {
    var store = storage();
    if (!store) return false;
    try {
      if (value === null) store.removeItem(key);
      else store.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getLevel() {
    var saved = readJson(LEVEL_KEY);
    return saved && LEVELS.indexOf(saved.level) >= 0 ? saved.level : null;
  }

  function setLevel(level) {
    if (level !== null && LEVELS.indexOf(level) < 0) return false;
    if (level === null) return writeJson(LEVEL_KEY, null);
    var saved = readJson(LEVEL_KEY);
    if (saved && saved.level === level) return true;
    var record = { level: level, at: Date.now() };
    if (saved && saved.goal) record.goal = saved.goal;
    return writeJson(LEVEL_KEY, record);
  }

  function getGoal() {
    var saved = readJson(LEVEL_KEY);
    return saved && saved.goal && goalById(saved.goal) ? saved.goal : null;
  }

  function setGoal(id) {
    var saved = readJson(LEVEL_KEY) || { level: 'builder', at: Date.now() };
    if (id !== null && !goalById(id)) return false;
    saved.goal = id;
    if (id !== null && saved.level !== 'builder') {
      saved.level = 'builder';
      saved.at = Date.now();
    }
    return writeJson(LEVEL_KEY, saved);
  }

  function goalById(id) {
    for (var i = 0; i < GOALS.length; i++) if (GOALS[i].id === id) return GOALS[i];
    return null;
  }

  function getPlacement() {
    var saved = readJson(PLACEMENT_KEY);
    return saved && typeof saved.start === 'string' ? saved : null;
  }

  function setPlacement(result) {
    return writeJson(PLACEMENT_KEY, result === null ? null : { start: result.start, phase: result.phase, known: result.known || [], at: Date.now() });
  }

  function placementFrom(answers) {
    var known = [];
    for (var i = 0; i < PLACEMENT.length; i++) {
      var step = PLACEMENT[i];
      var got = answers[step.phase] || { right: 0, total: 0 };
      if (!got.total || got.right < got.total) return { start: step.lesson, phase: step.phase, name: step.name, known: known };
      known.push(step.phase);
    }
    var last = PLACEMENT[PLACEMENT.length - 1];
    return { start: last.lesson, phase: last.phase, name: last.name, known: known, done: true };
  }

  function lessonUrl(path, params) {
    var value = String(path || '').replace(/\/+$/, '');
    var url = /^phases\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value)
      ? '/lessons/' + value.slice('phases/'.length) + '/'
      : '/lesson?path=' + encodeURIComponent(value);
    if (params) {
      var query = Object.keys(params).map(function (key) {
        return encodeURIComponent(key) + '=' + encodeURIComponent(params[key]);
      }).join('&');
      if (query) url += (url.indexOf('?') < 0 ? '?' : '&') + query;
    }
    return url;
  }

  function nextStep(progress) {
    var level = getLevel();
    var done = function (path) {
      return Boolean(progress && progress.isLessonComplete && progress.isLessonComplete(path));
    };
    var firstOpen = function (paths) {
      for (var i = 0; i < paths.length; i++) if (!done(paths[i])) return paths[i];
      return null;
    };
    if (level === 'new') {
      var open = null;
      for (var b = 0; b < BEGINNER.length; b++) if (!done(BEGINNER[b].path)) { open = BEGINNER[b]; break; }
      if (open) return { level: level, path: open.path, title: open.title, minutes: open.minutes, reason: open.why };
      return { level: level, path: 'phases/03-deep-learning-core/02-multi-layer-networks', title: '多层网络与前向传播', minutes: 90, reason: '第一周学完了，继续往下学深度学习。' };
    }
    if (level === 'builder') {
      var goal = goalById(getGoal());
      if (goal) {
        var path = firstOpen(goal.lessons.concat(goal.project));
        if (path) return { level: level, path: path, goal: goal.id, reason: goal.title };
      }
      var placement = getPlacement();
      if (placement) return { level: level, path: placement.start, reason: '水平测试给你定的起点。' };
      return { level: level, path: null, reason: '选一个目标，或者做 10 分钟的水平测试。' };
    }
    if (level === 'advanced') {
      var recent = progress && progress.lastVisited ? progress.lastVisited('phases/') : null;
      if (recent) return { level: level, path: recent, reason: '上次学到这里。' };
      return { level: level, path: null, href: '/catalog.html', reason: '搜索全部课程。' };
    }
    return null;
  }

  var api = {
    LEVEL_KEY: LEVEL_KEY,
    PLACEMENT_KEY: PLACEMENT_KEY,
    LEVELS: LEVELS,
    DOORS: DOORS,
    BEGINNER: BEGINNER,
    PYTHON_PREP: PYTHON_PREP,
    SETUP: SETUP,
    GOALS: GOALS,
    PLACEMENT: PLACEMENT,
    ADVANCED: ADVANCED,
    getLevel: getLevel,
    setLevel: setLevel,
    getGoal: getGoal,
    setGoal: setGoal,
    goalById: goalById,
    getPlacement: getPlacement,
    setPlacement: setPlacement,
    placementFrom: placementFrom,
    lessonUrl: lessonUrl,
    nextStep: nextStep
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AIFSStart = api;
}(typeof window !== 'undefined' ? window : this));
