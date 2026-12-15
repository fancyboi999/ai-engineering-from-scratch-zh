/* figures-google-certifications.js: interactive mechanism labs for the Google
   Cloud certification curriculum. Loads after lesson-figures.js and topic
   figure modules, then registers through window.LF. Vanilla ES5, no deps. */
(function () {
  'use strict';

  var LF = window.LF;
  if (!LF) return;

  var el = LF.el;
  var svgEl = LF.svgEl;
  var slider = LF.slider;
  var clamp = LF.clamp;
  var INK = 'var(--ink,#1a1a1a)';
  var MUTE = 'var(--ink-mute,#777)';
  var BP = 'var(--blueprint,#3553ff)';
  var BG = 'var(--bg,#fafaf5)';
  var SURF = 'var(--bg-surface,#eee)';
  var RULE = 'var(--rule-soft,#ddd)';
  var WARN = 'var(--warn,#b8870f)';
  var STRONG = { 'text-anchor': 'middle', 'font-weight': 700 };
  var SMALL = { 'font-size': 10 };
  var VALUE = { 'text-anchor': 'end', 'font-weight': 700 };

  function ensureStyles() {
    if (document.getElementById('cert-figure-styles')) return;
    var style = document.createElement('style');
    style.id = 'cert-figure-styles';
    style.textContent = [
      '.cf-status{font-family:var(--font-display,monospace);font-size:clamp(2rem,7vw,3.4rem);line-height:1;color:var(--blueprint,#3553ff)}',
      '.cf-status small{display:block;margin-top:8px;font-family:var(--font-mono,monospace);font-size:.68rem;line-height:1.45;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft,#555)}',
      '.cf-lanes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}',
      '.cf-lane{padding:10px;border:1px solid var(--rule-soft,#ddd);font-family:var(--font-mono,monospace);font-size:.68rem;text-align:center;color:var(--ink-mute,#777)}',
      '.cf-lane.is-active{border-color:var(--blueprint,#3553ff);background:var(--blueprint-tint,rgba(53,83,255,.08));color:var(--blueprint,#3553ff)}',
      '.lesson-figure .lf-out svg.cf-strip{max-width:460px;margin:0 auto 14px}',
      '@media(max-width:640px){.cf .lf-head{flex-direction:column;align-items:flex-start;gap:4px}.cf-lanes{grid-template-columns:1fr}.lesson-figure .lf-out svg.cf-strip{width:calc(100% + 24px);max-width:none;margin:0 -12px 14px}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function shell(host, config, controls, output) {
    ensureStyles();
    host.setAttribute('data-static-time', '3.2');
    host.appendChild(el('div', { class: 'lf cf' }, [
      el('div', { class: 'lf-head' }, [
        el('span', { class: 'lf-label' }, [config.title]),
        el('span', {}, [config.hint])
      ]),
      el('div', { class: 'lf-body' }, [controls, output]),
      el('div', { class: 'lf-cap' }, [config.caption])
    ]));
  }

  function anim(attr, values, dur, extra) {
    var attrs = { attributeName: attr, values: values, dur: dur + 's', repeatCount: 'indefinite' };
    for (var key in extra) attrs[key] = extra[key];
    return svgEl(extra && extra.type ? 'animateTransform' : 'animate', attrs);
  }

  function add(svg, tag, attrs) {
    return svg.appendChild(svgEl(tag, attrs));
  }

  function txt(svg, x, y, s, fill, extra) {
    var attrs = { x: x, y: y, fill: fill || MUTE };
    for (var key in extra) attrs[key] = extra[key];
    return svg.appendChild(svgEl('text', attrs, [document.createTextNode(s)]));
  }

  function packet(svg, d, a, b, dur) {
    var t = '0;' + a + ';' + b + ';1';
    var dot = add(svg, 'circle', { r: 4, fill: BP, stroke: BG, 'stroke-width': 1.5, opacity: '0' });
    dot.appendChild(anim('opacity', '0;1;0;0', dur, { calcMode: 'discrete', keyTimes: t }));
    dot.appendChild(svgEl('animateMotion', { path: d, dur: dur + 's', repeatCount: 'indefinite', calcMode: 'linear', keyPoints: '0;0;1;1', keyTimes: t }));
  }

  function link(svg, d, a, b) {
    add(svg, 'path', { d: d, fill: 'none', stroke: RULE, 'stroke-width': 1.4 });
    packet(svg, d, a, b, 4);
  }

  function flowIn(svg, values, cy) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    values.forEach(function (value, i) {
      var y = cy + (i - (values.length - 1) / 2) * 24;
      add(svg, 'rect', { x: 2, y: y - 10, width: 70, height: 20, rx: 10, fill: SURF, stroke: RULE });
      txt(svg, 37, y + 4, String(value), INK, STRONG);
      link(svg, 'M72 ' + y + 'C96 ' + y + ' 94 ' + cy + ' 118 ' + cy, (0.06 + i * 0.06).toFixed(2), (0.26 + i * 0.06).toFixed(2));
    });
    add(svg, 'circle', { cx: 132, cy: cy, r: 14, fill: BG, stroke: BP, 'stroke-width': 1.6 });
    txt(svg, 132, cy + 4, 'f', BP, STRONG);
  }

  function fill(svg, y, w, h, color, a) {
    add(svg, 'path', { d: 'M160 ' + (y + h / 2) + 'h' + w, stroke: color, 'stroke-width': h, 'stroke-dasharray': w + ' 999' })
      .appendChild(anim('stroke-dashoffset', w + ';' + w + ';0;0;' + w, 4, {
        calcMode: 'spline', keyTimes: '0;' + a + ';' + (a + 0.2).toFixed(2) + ';0.94;1',
        keySplines: '0 0 1 1;0.23 1 0.32 1;0 0 1 1;0.4 0 1 1'
      }));
  }

  function gauge(svg, name, percent, color, marks, zones) {
    var value = clamp(Math.round(percent), 0, 100);
    link(svg, 'M146 36H160', 0.34, 0.4);
    txt(svg, 160, 20, name, MUTE, SMALL);
    txt(svg, 318, 40, value + '%', color, VALUE);
    add(svg, 'rect', { x: 160, y: 28, width: 126, height: 16, fill: RULE, 'fill-opacity': 0.6 });
    (zones || []).forEach(function (zone) {
      add(svg, 'rect', { x: 160 + zone[0] * 1.26, y: 28, width: (zone[1] - zone[0]) * 1.26, height: 16, fill: zone[2], 'fill-opacity': 0.3 });
    });
    fill(svg, 32, value * 1.26, 8, color, 0.42);
    marks.forEach(function (mark) {
      add(svg, 'path', { d: 'M' + (160 + mark * 1.26) + ' 24V48', stroke: INK });
      txt(svg, 160 + mark * 1.26, 62, String(mark), MUTE, { 'text-anchor': 'middle' });
    });
  }

  // SVG 宽度有限；英文术语保留在图下的当前结果和无障碍描述里。
  function stripLabel(name) {
    return name.replace(/（[A-Za-z][^（）]*）$/, '');
  }

  function stageRail(svg, steps, step) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var gap = 272 / (steps.length - 1);
    var end = 24 + step * gap;
    add(svg, 'path', { d: 'M24 30H296', stroke: RULE, 'stroke-width': 2 });
    add(svg, 'path', { d: 'M24 30H' + end, stroke: BP, 'stroke-width': 2 });
    steps.forEach(function (item, i) {
      var x = 24 + i * gap;
      var edge = i === 0 ? 'start' : i === steps.length - 1 ? 'end' : 'middle';
      add(svg, 'circle', { cx: x, cy: 30, r: 9, fill: i <= step ? BP : SURF, stroke: i <= step ? BP : RULE });
      txt(svg, x, 34, String(i + 1), i <= step ? BG : MUTE, STRONG);
      txt(svg, edge === 'start' ? 6 : edge === 'end' ? 314 : x, i % 2 ? 58 : 12, stripLabel(item.name), i === step ? BP : MUTE, { 'text-anchor': edge, 'font-weight': i === step ? 700 : 400 });
    });
    var ring = svgEl('circle', { r: 11, fill: 'none', stroke: BP, 'stroke-width': 2 });
    ring.appendChild(anim('transform', '1;1.9', 1.8, { type: 'scale' }));
    ring.appendChild(anim('opacity', '0.8;0', 1.8));
    svg.appendChild(svgEl('g', { transform: 'translate(' + end + ' 30)' }, [ring]));
    if (step) packet(svg, 'M24 30H' + end, 0.05, 0.55, 2.4);
  }

  function lab(host, config, state, controls, parts, render, height) {
    var svg = svgEl('svg', { class: 'cf-strip', viewBox: '0 0 320 ' + height, 'font-family': 'var(--font-mono,monospace)', 'font-size': 11 });
    var status = el('div', { class: 'cf-status', 'aria-live': 'polite' });
    var out = {
      meta: el('div', { class: 'lf-meta' }),
      formula: el('div', { class: 'lf-formula' }),
      say: function (main, detail) { status.innerHTML = main + '<small>' + detail + '</small>'; }
    };
    state._render = function () { render(svg, out); };
    shell(host, config,
      el('div', { class: controls.length > 1 ? 'lf-grid' : '' }, controls.map(function (c) { return slider(state, c[0], c[1], c[2], c[3], c[4]); })),
      el('div', { class: 'lf-out' }, [svg, status].concat(parts, [out.meta, out.formula])));
    state._render();
  }

  function makeDecision(config) {
    return function (host) {
      var state = { a: config.a.defaultValue, b: config.b.defaultValue };
      lab(host, config, state, [['a', config.a.label, 0, 100, 1], ['b', config.b.label, 0, 100, 1]], [], function (svg, out) {
        var scores = config.choices.map(function (choice) {
          return clamp(choice.base + choice.a * ((state.a - 50) / 50) + choice.b * ((state.b - 50) / 50), 0, 100);
        });
        var best = scores.indexOf(Math.max.apply(null, scores));
        flowIn(svg, [state.a, state.b], 42);
        link(svg, 'M146 42C154 42 152 ' + (21 + best * 26) + ' 160 ' + (21 + best * 26), 0.34, 0.42);
        config.choices.forEach(function (choice, i) {
          var value = Math.round(scores[i]);
          var color = i === best ? BP : MUTE;
          txt(svg, 160, 13 + i * 26, stripLabel(choice.name), MUTE, SMALL);
          txt(svg, 310, 13 + i * 26, value + '%', color, { 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700 });
          add(svg, 'rect', { x: 160, y: 18 + i * 26, width: 150, height: 6, fill: RULE, 'fill-opacity': 0.6 });
          fill(svg, 18 + i * 26, value * 1.5, 6, color, 0.42 + i * 0.05);
        });
        out.say(config.choices[best].name, config.choices[best].why);
        out.meta.textContent = config.a.label + ' ' + state.a + '  ·  ' + config.b.label + ' ' + state.b + '  ·  匹配度 ' + Math.round(scores[best]) + '%';
        out.formula.textContent = config.formula;
      }, 84);
    };
  }

  function makeThreshold(config) {
    return function (host) {
      var state = { signal: config.signal.defaultValue, impact: config.impact.defaultValue, cut: config.cut };
      var lanes = config.decisions.map(function (name) { return el('div', { class: 'cf-lane' }, [name]); });
      lab(host, config, state, [
        ['signal', config.signal.label, 0, 100, 1],
        ['impact', config.impact.label, 0, 100, 1],
        ['cut', config.thresholdLabel, 20, 80, 1]
      ], [el('div', { class: 'cf-lanes' }, lanes)], function (svg, out) {
        var value = Math.round(state.signal * config.signalWeight + state.impact * (1 - config.signalWeight) + 1e-9);
        var band = state.cut + config.escalationBand;
        var top = Math.min(100, band);
        var index = value < state.cut ? 0 : value < top ? 1 : 2;
        lanes.forEach(function (lane, laneIndex) { lane.classList.toggle('is-active', laneIndex === index); });
        flowIn(svg, [state.signal, state.impact], 36);
        gauge(svg, config.scoreLabel, value, index === 2 ? WARN : BP, [state.cut, top], [[0, state.cut, RULE], [state.cut, top, BP], [top, 100, WARN]]);
        out.say(config.decisions[index], config.reasons[index]);
        out.meta.textContent = config.signal.label + ' ' + state.signal + '  ·  ' + config.impact.label + ' ' + state.impact + '  ·  分数 ' + value + '  ·  阈值 ' + state.cut;
        out.formula.textContent = config.formula;
      }, 68);
    };
  }

  function makePipeline(config) {
    return function (host) {
      var state = { step: 0 };
      var id = LF.uid('cf-stages');
      lab(host, config, state, [['step', config.controlLabel, 0, config.steps.length - 1, 1]], [], function (svg, out) {
        stageRail(svg, config.steps, state.step);
        add(svg, 'desc', { id: id }).appendChild(document.createTextNode(config.steps.map(function (item, i) {
          return (i + 1) + '. ' + item.name + (i < state.step ? '（已验证）' : i === state.step ? '（当前）' : '');
        }).join(', ')));
        out.say(config.steps[state.step].name, config.steps[state.step].detail);
        out.meta.textContent = '阶段 ' + (state.step + 1) + ' / ' + config.steps.length + '  ·  ' + config.formula;
      }, 64);
    };
  }

  function makeArchitectureReview(topic, metric, limit, budget, options) {
    return function (host) {
      var state = { limit: limit, budget: budget };
      var highestCost = Math.max.apply(null, options.map(function (option) { return option[2]; }));
      var highestValue = Math.max.apply(null, options.map(function (option) { return option[1]; }));
      var lanes = options.map(function () { return el('div', { class: 'cf-lane' }); });
      lab(host, {
        title: topic,
        hint: '调整两项硬性上限',
        caption: '观测值和估算值均为模拟数据，不创建云资源。'
      }, state, [
        ['limit', '上限：' + metric, 0, highestValue, 1],
        ['budget', '每月预算（美元）', 0, highestCost, 100]
      ], [el('div', { class: 'cf-lanes' }, lanes)], function (svg, out) {
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        var choice = -1;
        var scale = 204 / highestCost;
        var marker = 35 + state.budget * scale;
        options.forEach(function (option, i) {
          var overLimit = option[1] > state.limit;
          var overBudget = option[2] > state.budget;
          var eligible = !overLimit && !overBudget;
          var reason = eligible ? '达标' : overLimit && overBudget ? '两项均未通过' :
            overLimit ? '超出技术上限' : '超出预算';
          if (eligible && (choice === -1 || option[2] < options[choice][2])) choice = i;
          lanes[i].textContent = option[0] + ': ' + option[1] + ' / $' + option[2] + ' — ' + reason;
          var y = 12 + 19 * i;
          txt(svg, 8, y + 8, String(i + 1), MUTE);
          add(svg, 'rect', { x: 35, y: y, width: option[2] * scale, height: 8, fill: eligible ? BP : WARN });
          txt(svg, 310, y + 8, '$' + option[2], MUTE, VALUE);
        });
        add(svg, 'path', { d: 'M' + marker + ' 5V65', stroke: INK, 'stroke-dasharray': '3 2' });
        lanes.forEach(function (lane, i) { lane.classList.toggle('is-active', i === choice); });
        out.say(choice === -1 ? '没有合格方案' : options[choice][0],
          choice === -1 ? '批准方案前，请重新审核需求和证据。' : '所有合格方案中月费最低。');
        out.meta.textContent = '预算标记：$' + state.budget + ' · ' + metric + '上限：' + state.limit;
        out.formula.textContent = '达标条件：实测值 ≤ 上限，且月费 ≤ 预算';
      }, 70);
    };
  }

  var decisions = {
    'google-20-agent-patterns': {
      title: '编排拓扑', hint: '调整耦合程度和并行度',
      a: { label: '步骤耦合度', defaultValue: 55 }, b: { label: '并行任务独立性', defaultValue: 60 },
      choices: [
        { name: '单 agent', base: 72, a: 24, b: -30, why: '步骤紧密依赖时，保留一个有明确边界的 ADK 上下文。' },
        { name: '顺序或图编排', base: 75, a: 10, b: -6, why: '在工作流代码中强制执行固定的阶段顺序和确定性关卡。' },
        { name: '并行后汇总', base: 56, a: -26, b: 38, why: '只有定义了类型化合并规则与部分状态处理方式，才并行分派独立任务。' }
      ],
      formula: '选择拓扑时要权衡依赖耦合与安全并行度',
      caption: '从单 agent 或确定性序列开始，任务确实独立时再增加并行的专业 agent。'
    },
    'google-22-enterprise-data': {
      title: '回答依据的来源选型', hint: '调整时效性和查询结构',
      a: { label: '自定义 RAG 调优', defaultValue: 45 }, b: { label: '事务或 SQL 需求', defaultValue: 50 },
      choices: [
        { name: 'agent 搜索（Agent Search）', base: 76, a: -24, b: -20, why: '文档索引和访问控制列表（ACL）满足要求时，使用托管企业搜索。' },
        { name: 'agent 检索（Agent Retrieval）', base: 68, a: 34, b: -8, why: '需要自定义嵌入和重排序时，使用 Vector Search 或 Agent Retrieval。' },
        { name: '参数化 MCP', base: 60, a: -10, b: 36, why: '用类型明确、有边界的 MCP 工具封装 BigQuery、Cloud SQL 或 Firestore。' }
      ],
      formula: '根据数据形态、ACL 过滤和查询确定性选取依据来源',
      caption: '企业文档选托管搜索，定制 RAG 选 Agent Retrieval，SQL 选参数化工具。'
    },
    'google-25-mcp-contract': {
      title: 'MCP 工具发现范围', hint: '调整工具数量和歧义度',
      a: { label: '开放的工具数', defaultValue: 45 }, b: { label: '请求歧义度', defaultValue: 50 },
      choices: [
        { name: '全部开放', base: 68, a: -38, b: -12, why: '只适用于意图明确、规模很小的只读服务器。' },
        { name: '渐进式发现', base: 80, a: 22, b: 16, why: '通过 Agent Registry 开放 5 至 15 个按角色限定的工具。' },
        { name: '固定工作流', base: 62, a: -6, b: 26, why: '当歧义很大且顺序固定时，采用确定性步骤。' }
      ],
      formula: '无关工具模式越多、歧义越大，选择质量越低',
      caption: '按角色限定 MCP 目录并渐进式发现工具，兼顾选择准确性和最小权限。'
    },
    'google-27-session-memory': {
      title: '状态存储分层', hint: '调整持久性和时延敏感度',
      a: { label: '跨会话回忆', defaultValue: 55 }, b: { label: '低时延缓存需求', defaultValue: 45 },
      choices: [
        { name: '会话与 Firestore', base: 72, a: -12, b: -18, why: '用托管 Sessions 处理当前对话，用 Firestore 保存可审计的检查点。' },
        { name: '记忆库（Memory Bank）', base: 68, a: 34, b: -14, why: '用 Memory Bank 跨会话提取和检索长期有效的用户信息。' },
        { name: '托管 Redis（Memorystore）', base: 60, a: -22, b: 36, why: '用 Redis 保存要求亚毫秒访问的幂等键和短期 TTL 锁。' }
      ],
      formula: '按记忆跨度、一致性和时延预算选择状态存储层',
      caption: '将临时对话状态、跨会话的 Memory Bank 信息和高速 TTL 缓存分开，并验证租户键。'
    },
    'google-30-runtime-choice': {
      title: 'Google Cloud 运行时选型', hint: '调整自定义容器和 GPU 需求',
      a: { label: '自定义容器或 MCP', defaultValue: 45 }, b: { label: 'GPU 或沙箱控制', defaultValue: 35 },
      choices: [
        { name: 'agent 运行时（Agent Runtime）', base: 78, a: -22, b: -28, why: 'ADK agent 需要托管伸缩、Sessions、Memory Bank 及链路追踪时的默认选择。' },
        { name: '容器托管（Cloud Run）', base: 68, a: 32, b: -16, why: '适合独立 MCP 服务器、多语言容器和金丝雀流量拆分。' },
        { name: '托管集群（GKE）', base: 56, a: 12, b: 40, why: '需要 GPU 运行开源模型或用 gVisor 隔离编程沙箱时选 GKE。' }
      ],
      formula: '在 agent 托管功能和容器、GPU 控制权之间权衡',
      caption: '托管 ADK 选 Agent Runtime，MCP 网关选 Cloud Run，GPU 或定制沙箱选 GKE。'
    },
    'google-32-eval-rubric': {
      title: '评估层选型', hint: '调整硬性规则与细微差别的权重',
      a: { label: '硬性不变量要求', defaultValue: 65 }, b: { label: '开放文本的细微差别', defaultValue: 50 },
      choices: [
        { name: '轨迹断言', base: 76, a: 26, b: -20, why: '对规定的工具顺序、模式和安全边界要求 100% 通过。' },
        { name: '校准自动评分器', base: 68, a: -14, b: 32, why: '用与人工评分对齐的 Gen AI Evaluation Service 评分细则评估文章质量。' },
        { name: '留出与对抗测试', base: 70, a: 12, b: 14, why: '用未见过的样本和对抗样本把关，避免 prompt 过拟合。' }
      ],
      formula: '发布信心来自确定性的轨迹检查和经过校准的评分细则',
      caption: '不能只看 agent 最终输出的文字，既要评估工具调用轨迹，也要用校准过的标准评价回答。'
    }
  };

  var thresholds = {
    'google-23-coding-sandbox': ['编程沙箱风险', '接触不可信代码的程度', '凭据敏感性', ['Antigravity 沙箱', '云工作站（Cloud Workstations）', 'GKE 隔离 Pod'], ['用本地工作区沙箱执行有限的编辑，不接触生产机密。', '用 VPC 隔离的 Cloud Workstations 运行企业交互会话。', '在禁止出站访问的临时 GKE 沙箱中执行无界面的构建和补丁任务。']],
    'google-34-cost-rollout': ['成本与发布风险', 'token 消耗激增', '金丝雀错误率差值', ['扩大发布', '维持 10% 并启用缓存', '自动回滚'], ['先确认时延、错误率和开销达标，再逐步增加流量。', '启用上下文缓存，维持金丝雀流量并观察预算消耗速率。', '若已触发回滚条件，立即启动回滚并监控各版本流量。']],
    'google-35-identity-pab': ['身份影响范围', '角色权限广度', '跨项目访问范围', ['复核最小权限', '限制可访问的资源', '阻断并启用 VPC-SC'], ['使用专用 Agent Identity，缩小数据集角色权限，并与调用方权限取交集。', '增加主体访问边界（PAB），限定最多可访问哪些项目。', '发现过宽角色或数据外泄路径，强制使用 PAB 和 VPC Service Controls。']],
    'google-36-model-armor': ['注入和个人信息风险', '不可信检索输入', '个人信息或机密暴露', ['标准模板', '模型防护与数据防泄漏（Model Armor + DLP）', '阻断并交由人工审批'], ['不可信输入较少，仍在入口执行基础 Model Armor 筛查。', '用 Model Armor 和 Cloud DLP 筛查用户 prompt 与检索片段。', '注入或个人信息暴露风险高，阻止写操作并要求确定性回调与人工审核。']]
  };

  var pipelines = {
    'google-21-low-code-workflow': ['低代码状态图', '工作流阶段', ['问候', '验证', '政策', '执行', '后备'], ['匹配意图，初始化会话参数。', '离开当前页面前，收集验证所需的全部槽位。', '根据工具输出判断确定性的状态转移路径。', '验证通过后才执行范围受限的操作。', '匹配失败或工具出错时，将需要重试的问题升级给人工处理。']],
    'google-24-skills-precedence': ['定制指令优先级', '权限层级', ['钩子', '任务', '仓库规则', '技能', '默认值'], ['工具调用前后的阻断式钩子强制执行硬性规则。', '获授权的明确任务指令限定本次工作范围。', '始终生效的简短仓库规则定义项目不变量。', '按需从 Skill Registry 加载版本化技能中的操作流程。', '仅当更高层级没有覆盖时，才使用全局用户偏好。']],
    'google-26-adk-lifecycle': ['ADK 回调流程', '生命周期钩子', ['before_model', '模型 agent（LlmAgent）', 'before_tool', '工具或 MCP', 'after_tool'], ['检查 prompt 上下文，对个人信息脱敏，执行输入政策。', '运行路由选出的模型层级：SLM 或 Flash 用于分诊，LLM 用于规划。', '以确定的逻辑执行支出上限、OAuth 范围和审批关卡。', '按严格模式调用限定范围的后端工具或 MCP 服务器。', '验证工具响应模式，清理字段后再放入模型上下文。']],
    'google-28-multimodal-pipeline': ['多模态输入流程', '流水线阶段', ['云存储地址（GCS URI）', '预算检查', 'Gemini 模型', '模式检查', '来源'], ['传入 Cloud Storage 的 gs:// URI，不内嵌 base64 数据。', '限制 MIME 类型、文件大小、视频帧率和 PDF 分页块大小。', '严格按 response_schema 用 Gemini 提取多模态内容。', '用代码校验语义不变量，限制修复重试次数。', '交给下游前附上 page_number 或 timestamp_range_sec。']],
    'google-29-a2a-handoff': ['A2A 任务生命周期', '委派阶段', ['注册表', '能力卡（Agent Card）', '处理中（working）', '等待输入（input-required）', '已完成（completed）'], ['通过 Agent Registry 发现获批的其他 agent。', '核实 HTTPS 端点、声明的技能和 OAuth 2.0 范围。', '用 Agent Identity 提交任务，限定委派深度。', '远端 agent 要求补充上下文或审批时，安全暂停。', '接收带类型的产物，或处理带类型的失败，不让任务一直挂起。']],
    'google-33-trace-debug': ['从追踪到回归测试', '调试阶段', ['追踪 ID', '区段树', '定位', '匿名化', 'CI 关卡'], ['在 ADK、Agent Search、MCP 和 A2A 间传递 W3C traceparent。', '查看 Cloud Trace 区段，导出前先对个人信息脱敏。', '区分检索、模型、工具和基础设施故障。', '把事件转成最小化的匿名回归用例。', '在 Cloud Build 中将单元测试和轨迹评估设为阻断式检查。']],
    'google-37-governance-audit': ['治理与人工审批流程', '控制阶段', ['分类', '载荷哈希', '人工签字', '审计锁', '紧急停用'], ['按只读、可逆和不可逆评估操作影响范围。', '审批请求绑定确切的工具载荷哈希，并设置较短的有效期。', '执行高影响变更前，要求身份经过验证的审批人签字。', '将管理员活动和数据访问轨迹写入保留期已锁定的存储。', '准备好通过 Agent Registry 或 IAM 拒绝政策在 60 秒内紧急停用。']],
    'google-38-capstone-adk-mcp': ['综合项目上线关卡', '考点关卡', ['数据与 ACL', '技能与 CI', '开发工具包 ADK 与 MCP 协议', '评估与运行', '安全与治理'], ['Agent Search 查询时 ACL、GCS URI 和 Agent Registry 条目。', '锁定 Skill Registry 版本、沙箱 CI 与阻断式钩子。', 'ADK 回调、分层模型、租户记忆、严格 MCP 契约和 A2A。', 'Agent Runtime、需认证的 Cloud Run MCP、Cloud Trace 与评估。', 'Agent Identity、PAB、VPC-SC、Model Armor、DLP、人工审批和紧急停用。']]
  };

  // 固定 100 个并发请求，按目标比例分配。此处只计算预热容量缺口。
  function cloudRunCapacity(host) {
    var config = {
      title: 'Cloud Run 灰度容量',
      hint: '假设有 100 个并发请求',
      caption: '练习假设新版恰有最小实例数所对应的预热实例。缺口表示需要额外容量，不等于失败数、冷启动次数或实测延迟。'
    };
    var state = { concurrency: 16, minInstances: 2, canary: 10 };
    lab(host, config, state, [
      ['concurrency', '单实例并发上限', 1, 40, 1],
      ['minInstances', '新版最小实例数', 0, 5, 1],
      ['canary', '新版流量比例（%）', 0, 100, 5]
    ], [], function (svg, out) {
      var warm = state.concurrency * state.minInstances;
      var demand = state.canary; // 本例中 100 × 百分比恰为新版请求数
      var gap = Math.max(0, demand - warm);
      flowIn(svg, ['新版 ' + demand, '预热 ' + warm], 36);
      gauge(svg, '缺口占全部请求', gap, gap ? WARN : BP, []);
      out.say('预热容量缺口：' + gap + ' 个请求',
        demand === 0 ? '新版未分配流量，不能据此判断上线后的表现。' :
        gap ? '检查扩容余量，再用压测验证冷启动和尾部延迟。' : '预热容量可覆盖这批请求，仍需验证实际延迟和错误率。');
      out.meta.textContent = '旧版 ' + (100 - demand) + ' 个 · 新版 ' + demand + ' 个 · 新版预热容量 ' + warm + ' 个';
      out.formula.textContent = '缺口 = max(0, ' + demand + ' − ' + state.concurrency + ' × ' + state.minInstances + ')';
    }, 68);
  }

  var figures = { 'google-31-cloud-run-scale': cloudRunCapacity };
  Object.keys(decisions).forEach(function (id) { figures[id] = makeDecision(decisions[id]); });
  Object.keys(thresholds).forEach(function (id) {
    var t = thresholds[id];
    figures[id] = makeThreshold({
      title: t[0], hint: '调整两项风险和分级阈值', scoreLabel: '风险分数',
      signal: { label: t[1], defaultValue: 55 }, impact: { label: t[2], defaultValue: 60 },
      thresholdLabel: '分级阈值', cut: 45, signalWeight: 0.5, escalationBand: 25,
      decisions: t[3], reasons: t[4], formula: '风险分数 = (' + t[1] + ' + ' + t[2] + ') ÷ 2，四舍五入',
      caption: '练习用 0–100 分表示风险。达到阈值进入第二档，再高 25 分（最高 100 分）进入第三档。分数仅供比较，不替代实际检查。'
    });
  });
  Object.keys(pipelines).forEach(function (id) {
    var p = pipelines[id];
    figures[id] = makePipeline({
      title: p[0], hint: '逐步查看生命周期', controlLabel: p[1],
      steps: p[2].map(function (name, i) { return { name: name, detail: p[3][i] }; }),
      formula: '用确定性步骤保障不变量，不依赖模型记忆',
      caption: '依次检查每个阶段，找出继续前进的必要条件。'
    });
  });

  LF.register(figures);
  LF.register({
    'google-60-architecture-requirements-and-tradeoffs': makeArchitectureReview('设计与规划', '恢复时间（分钟）', 45, 6500, [
      ['从备份恢复', 90, 3200], ['温备', 35, 4800], ['双活', 10, 9300]
    ]),
    'google-61-hybrid-infrastructure-and-ai-workloads': makeArchitectureReview('配置基础设施', '清空积压耗时（分钟）', 50, 5100, [
      ['全部使用 Spot 节点', 95, 2300], ['基础容量加弹性池', 42, 3900], ['全部预留', 23, 6800]
    ]),
    'google-62-cloud-trust-boundaries-and-compliance': makeArchitectureReview('安全与合规', '未获批的访问路径数', 0, 5000, [
      ['共用宽泛角色', 4, 2700], ['限定身份范围并设置服务边界', 0, 4100], ['专用隔离技术栈', 0, 6400]
    ]),
    'google-63-process-optimization-and-cost': makeArchitectureReview('优化流程', '每千次成功作业的成本（美元）', 38, 5500, [
      ['每项作业都由人工审核', 52, 7800], ['按风险分级审核', 34, 5100], ['为整个工作流更换平台', 26, 3900]
    ]),
    'google-64-migration-and-implementation-gates': makeArchitectureReview('实施', '未对平的记录数', 0, 4800, [
      ['立即切换写入', 42, 1900], ['复制并对账', 0, 3900], ['新旧系统并行数月', 0, 6900]
    ]),
    'google-65-reliability-and-operations': makeArchitectureReview('卓越运营', '每万次请求的失败数', 10, 5200, [
      ['一次性全球发布', 34, 2600], ['限量金丝雀发布与回滚', 8, 4300], ['并行运行两套完整的生产系统', 3, 6200]
    ]),
    'google-66-cloud-architecture-packet-capstone': makeArchitectureReview('架构评审', '实测服务恢复耗时（分钟）', 60, 7500, [
      ['仅靠备份恢复', 110, 3500], ['区域温备恢复', 44, 5700], ['双活拓扑', 20, 9900]
    ])
  });
  LF.register({
    'google-00-gen-ai-limits': makeThreshold({
      title: 'FIG_G00 · 应对模型局限',
      hint: '根据时效性和后果选择控制措施',
      caption: '时效性要求越高、决策后果越重大，就越不能只靠基础模型，越需要引入外部依据和强制人工审核。',
      signal: { label: '时效性需求', defaultValue: 65 },
      impact: { label: '后果严重度', defaultValue: 55 },
      signalWeight: 0.5,
      cut: 35,
      escalationBand: 30,
      thresholdLabel: '引入依据的阈值',
      scoreLabel: '模型局限风险',
      decisions: ['仅用 prompt', '外部依据与 RAG', 'RAG 加人工审批'],
      reasons: [
        '时效性要求低且后果轻微时，直接用 prompt 并做常规检查。',
        '动态或私有事实超出训练知识范围，需通过检索引入依据。',
        '后果重大的决策需要可靠证据和人工在环审批。'
      ],
      formula: '风险 = 0.5 × 时效性需求 + 0.5 × 后果严重度'
    }),
    'google-01-gemini-model-fit': makeDecision({
      title: 'FIG_G01 · Google 基础模型选型',
      hint: '匹配模态和开放权重控制需求',
      caption: '根据任务模态和托管控制权选择模型系列，不要每项任务都默认用同一个模型。',
      a: { label: '视觉与媒体需求', defaultValue: 30 },
      b: { label: '开放权重控制', defaultValue: 35 },
      choices: [
        { name: 'Gemini 模型', base: 72, a: -25, b: -30, why: '对文本、代码、文档、音频和视频进行多模态推理。' },
        { name: 'Gemma 模型', base: 52, a: -20, b: 42, why: '轻量级开放权重，适合定制、边缘或隔离部署。' },
        { name: '图像与视频（Imagen / Veo）', base: 46, a: 46, b: -45, why: '分别专注于生成高保真图像（Imagen）和视频（Veo）。' }
      ],
      formula: '模型系列 = argmax(模态匹配度, 托管控制权)'
    }),
    'google-02-prompt-sampling': makeDecision({
      title: 'FIG_G02 · prompt 模式与采样选型',
      hint: '根据确定性和推理深度调整参数',
      caption: '确定性要求高时用少样本示例和低温度；多步逻辑可用提示链、思维链或 ReAct。',
      a: { label: '确定性需求', defaultValue: 70 },
      b: { label: '多步推理深度', defaultValue: 45 },
      choices: [
        { name: '少样本（T≤0.2）', base: 64, a: 30, b: -15, why: '示例配合低温度，有助于保持格式和标签一致。' },
        { name: '提示链、CoT 或 ReAct', base: 58, a: 10, b: 36, why: '拆分复杂逻辑，或让推理与工具调用交替进行。' },
        { name: '角色（T=0.7～0.9）', base: 52, a: -35, b: -15, why: '较高温度和角色设定拓宽创作空间。' }
      ],
      formula: '模式 = f(确定性, 多步推理深度)'
    }),
    'google-03-grounding-rag': makeDecision({
      title: 'FIG_G03 · Google Cloud 依据来源选型',
      hint: '按数据层级和定制需求选择产品',
      caption: '企业私有数据用 Agent Search 或 RAG API，实时公开信息可通过 Google 搜索提供依据。',
      a: { label: '企业私有数据', defaultValue: 75 },
      b: { label: '定制流水线需求', defaultValue: 35 },
      choices: [
        { name: '用 Agent Search 做 RAG', base: 64, a: 28, b: -28, why: '开箱即用的托管企业 RAG，内置索引和 ACL。' },
        { name: 'RAG 接口', base: 54, a: 24, b: 38, why: '自定义分块、嵌入和检索编排。' },
        { name: 'Google 搜索', base: 56, a: -42, b: -12, why: '用附带可核实网页引用的实时信息支撑答案。' }
      ],
      formula: '产品 = argmax(数据层级, 流水线定制程度)'
    }),
    'google-04-eval-hitl-gate': makeThreshold({
      title: 'FIG_G04 · 评估与人工升级关卡',
      hint: '随漂移和后果严重程度加强人工监督',
      caption: '漂移小、影响低时可附引用直接交付。漂移加剧或影响较大时，触发抽查或强制人工审核。',
      signal: { label: '漂移或不确定性', defaultValue: 45 },
      impact: { label: '决策影响', defaultValue: 65 },
      signalWeight: 0.3,
      cut: 30,
      escalationBand: 30,
      thresholdLabel: '审计阈值',
      scoreLabel: '监督分数',
      decisions: ['自动批准', '抽样审计', '强制人工审核'],
      reasons: [
        '漂移小且影响可逆时，允许附来源引用自动交付。',
        '中等风险需要领域专家每周抽检，并配合自动评估。',
        '后果重大或质量发生漂移时，必须由人工签字。'
      ],
      formula: '监督分数 = 0.30 × 漂移 + 0.70 × 影响'
    }),
    'google-05-saif-governance': makeThreshold({
      title: 'FIG_G05 · SAIF 与隐私治理关卡',
      hint: '根据个人信息暴露程度和风险决定强制措施',
      caption: '记录敏感或业务影响较大时，从基础 IAM 升级到假名化、公平性审计和完整的 SAIF 监控。',
      signal: { label: '个人信息敏感性', defaultValue: 60 },
      impact: { label: '监管影响', defaultValue: 65 },
      signalWeight: 0.5,
      cut: 30,
      escalationBand: 30,
      thresholdLabel: '隐私阈值',
      scoreLabel: '治理负担',
      decisions: ['基础 IAM', '掩码和审计', '完整 SAIF 关卡'],
      reasons: [
        '公开的低风险数据仍需最小权限 IAM 和日志记录。',
        '敏感数据需要匿名化或假名化，并进行公平性检查。',
        '受监管工作负载需要完整 SAIF 控制、SCC 监控和明确的负责人。'
      ],
      formula: '治理负担 = 0.5 × 个人信息敏感性 + 0.5 × 监管影响'
    }),
    'google-30-product-selection': makeDecision({
      title: 'FIG_G30 · Google Cloud 生成式 AI 产品层级',
      hint: '匹配定制需求与工程能力',
      caption: '成品 SaaS 够用时就选带 Gemini 的 Workspace 或 Gemini Enterprise，需要定制 API 或流水线时再用 Agent Platform。',
      a: { label: '定制需求', defaultValue: 40 },
      b: { label: '工程能力', defaultValue: 45 },
      choices: [
        { name: '协作工具（Workspace / NotebookLM）', base: 74, a: -42, b: -26, why: '无需自写代码即可完成日常办公和有来源依据的调研。' },
        { name: '企业搜索或 API', base: 62, a: 8, b: 6, why: 'Gemini Enterprise 或预训练 API 只需少量工程投入，适合企业搜索、无代码 agent 或直接调用模型。' },
        { name: 'agent 平台（Agent Platform）', base: 44, a: 44, b: 36, why: '适合定制多模态应用、专用 RAG API 和受治理的生产端点。' }
      ],
      formula: '层级 = argmax(定制匹配度, 工程能力)'
    }),
    'google-31-use-case-priority': makeDecision({
      title: 'FIG_G31 · 用例组合分类',
      hint: '由影响和数据准备度决定上线顺序',
      caption: '先交付影响大、数据就绪的工作流。投入复杂的战略项目之前，先解决数据质量问题。',
      a: { label: '业务影响', defaultValue: 75 },
      b: { label: '数据准备度', defaultValue: 70 },
      choices: [
        { name: '快速见效', base: 54, a: 28, b: 34, why: '业务价值高，数据干净且已纳入治理，可首批上线。' },
        { name: '先整治数据', base: 56, a: 20, b: -44, why: '价值高，但数据过时或无人负责，上线前先清理。' },
        { name: '推迟或不用生成式 AI', base: 52, a: -38, b: -10, why: '影响较小或能用确定性规则处理的任务，交给常规软件或后续批次。' }
      ],
      formula: '分类 = f(业务影响, 数据准备度)'
    }),
    'google-32-adoption-change': makeThreshold({
      title: 'FIG_G32 · 采用与变革准备度',
      hint: '管理层支持和人员培训决定推广条件',
      caption: '政策或培训薄弱会让试点停滞，诱发未经批准的 AI 使用。管理层有力支持、按角色培训有助于大规模推广。',
      signal: { label: '培训与推广骨干', defaultValue: 65 },
      impact: { label: '政策和管理层支持', defaultValue: 70 },
      signalWeight: 0.45,
      cut: 35,
      escalationBand: 30,
      thresholdLabel: '试点就绪度',
      scoreLabel: '采用准备度',
      decisions: ['暂缓，防范未授权使用', '仅试点人群', '全组织推广'],
      reasons: [
        '缺少可接受使用规则或培训，会带来未授权 AI 和试点停滞风险。',
        '已有核心支持，可与试点用户和推广骨干一起验证 prompt 库。',
        '政策、获批工具、分角色培训和反馈闭环支持全面推广。'
      ],
      formula: '准备度 = 0.45 × 培训支持 + 0.55 × 管理层支持'
    }),
    'google-33-business-value': makeThreshold({
      title: 'FIG_G33 · 业务价值与 FinOps 可行性',
      hint: '采纳率和成本管理决定净投资回报',
      caption: '只有一线采纳率高、按模型层级控制总拥有成本时，技术质量才能转化成净投资回报。',
      signal: { label: '草稿采纳率', defaultValue: 72 },
      impact: { label: 'FinOps 效率', defaultValue: 68 },
      signalWeight: 0.5,
      cut: 35,
      escalationBand: 30,
      thresholdLabel: '可行性阈值',
      scoreLabel: '投资回报分数',
      decisions: ['负回报，返工多', '收支平衡，待优化', '净回报为正'],
      reasons: [
        '采纳率低或 token 开支未经优化，导致无法收回运营成本。',
        '流程有潜力，将常规调用路由至 Flash，并精简上下文以达到回本目标。',
        '一线人员广泛采用且 FinOps 约束有效，每月产生明确的净收益。'
      ],
      formula: '投资回报 = 0.50 × 采纳率 + 0.50 × FinOps 效率'
    }),
    'google-34-leader-capstone': makeThreshold({
      title: 'FIG_G34 · 管理层推广审批关卡',
      hint: '治理成熟度和价值证据决定能否获得资金',
      caption: '董事会审批既需要经过验证的 SAIF 和人工审核治理，也需要分批可衡量的业务价值。',
      signal: { label: 'SAIF 和人工审核成熟度', defaultValue: 75 },
      impact: { label: '价值与 KPI 证据', defaultValue: 72 },
      signalWeight: 0.5,
      cut: 35,
      escalationBand: 30,
      thresholdLabel: '董事会关卡',
      scoreLabel: '准备度分数',
      decisions: ['补齐缺口', '有条件批准首批试点', '可提交董事会推广'],
      reasons: [
        'SAIF、隐私或 KPI 基线仍有缺口，管理层无法批准。',
        '批准有限的首批试点，同时完成安全和回报方面的退出条件。',
        '产品匹配、评估、SAIF 治理和投资回报四方面均通过董事会审核。'
      ],
      formula: '董事会评分 = 0.50 × 治理 + 0.50 × 价值证据'
    }),
    'google-40-project-setup': makePipeline({
      title: 'FIG_G40 · 设置项目、结算与配额',
      hint: '逐阶段核查证据',
      caption: '让新项目具备部署条件。预算提醒能通知你费用超标，却不能保证开销不超预算。',
      controlLabel: '审核阶段',
      formula: '范围 → 结算 → 就绪',
      steps: [
        { name: '范围', detail: '把项目放到实验文件夹，核实继承的组织政策。' },
        { name: '结算', detail: '关联获批的付款账号，分别配置提醒和账单导出。' },
        { name: '就绪', detail: '核查 API 是否启用、区域是否支持、配额是否足够。' }
      ]
    }),
    'google-41-compute-fit': makePipeline({
      title: 'FIG_G41 · 选择并部署 Google Cloud 计算资源',
      hint: '逐阶段核查证据',
      caption: '找出工作负载的硬性要求，再选能满足这些要求的最简单的平台。',
      controlLabel: '审核阶段',
      formula: '接口 → 平台 → 发布',
      steps: [
        { name: '接口', detail: '确定需要的接口：虚拟机、Kubernetes API、HTTP、事件处理函数或托管 agent。' },
        { name: '平台', detail: '选择能满足要求的精简基础设施。' },
        { name: '发布', detail: '检查待部署产物、事件处理方式和发布目标。' }
      ]
    }),
    'google-42-data-placement': makePipeline({
      title: 'FIG_G42 · 规划并部署存储与数据服务',
      hint: '逐阶段核查证据',
      caption: '根据访问模式选择数据服务，并证明数据能按计划落地和恢复。',
      controlLabel: '审核阶段',
      formula: '模式 → 放置 → 恢复',
      steps: [
        { name: '模式', detail: '明确访问方式、时延、事务语义和保留期限。' },
        { name: '放置', detail: '选择产品及相互兼容的源位置和目标位置。' },
        { name: '恢复', detail: '验证能否从保留的副本还原数据集。' }
      ]
    }),
    'google-43-network-plan': makePipeline({
      title: 'FIG_G43 · 配置网络并审核基础设施即代码',
      hint: '逐阶段核查证据',
      caption: '应用网络方案前，先沿着路由查清信任边界。',
      controlLabel: '审核阶段',
      formula: '地址 → 政策 → 计划',
      steps: [
        { name: '地址', detail: '在工作负载占用地址前，预留互不重叠的区域子网。' },
        { name: '政策', detail: '检查路由、入站目标和预期客户端。' },
        { name: '计划', detail: '应用到正确的项目前先审核变更差异。' }
      ]
    }),
    'google-44-operations': makePipeline({
      title: 'FIG_G44 · 运维 Google Cloud 服务并排查故障',
      hint: '逐阶段核查证据',
      caption: '从症状出发，决定怎样安全地回滚、恢复或升级处理。',
      controlLabel: '审核阶段',
      formula: '观察 → 定位 → 处置',
      steps: [
        { name: '观察', detail: '比较修订版本与基线的指标、资源事件和服务健康状况。' },
        { name: '定位', detail: '判断是单项工作负载故障、共享问题还是监控缺口。' },
        { name: '处置', detail: '选择回滚、升级处理或继续调查，保留证据并验证恢复情况。' }
      ]
    }),
    'google-45-iam': makePipeline({
      title: 'FIG_G45 · 管理 IAM 与无密钥工作负载身份',
      hint: '逐阶段核查证据',
      caption: '每个身份只授予必要的操作权限，且只在必要的范围内生效。',
      controlLabel: '审核阶段',
      formula: '主体 → 资源 → 凭据',
      steps: [
        { name: '主体', detail: '分离部署者、受信调用方和运行时服务账号。' },
        { name: '资源', detail: '只在每项具体资源上授予必要角色。' },
        { name: '凭据', detail: '使用短期 token，并检查继承的绑定。' }
      ]
    }),
    'google-100-org-policy': makePipeline({
      title: 'FIG_G100 · 环境边界',
      hint: '逐阶段核查证据',
      caption: '执行前审核破坏性变更与恢复证据。',
      controlLabel: '审核阶段',
      formula: '层级 → 身份 → 计划',
      steps: [
        { name: '层级', detail: '在服务项目中部署推理和检索，写明继承的数据驻留政策。' },
        { name: '身份', detail: '分离预发布与生产环境的部署权限。' },
        { name: '计划', detail: '执行前审核破坏性变更与恢复证据。' }
      ]
    }),
    'google-101-supply-chain': makePipeline({
      title: 'FIG_G101 · 产物晋级',
      hint: '逐阶段核查证据',
      caption: '要求针对具体目标的审批，并执行准入政策。',
      controlLabel: '审核阶段',
      formula: '构建 → 证明 → 晋级',
      steps: [
        { name: '构建', detail: '测试包含模型权重的服务镜像，记录镜像摘要。' },
        { name: '证明', detail: '将证据关联至同一摘要，不暴露运行时机密。' },
        { name: '晋级', detail: '要求针对具体目标的审批，并执行准入政策。' }
      ]
    }),
    'google-102-progressive-release': makePipeline({
      title: 'FIG_G102 · 渐进式发布',
      hint: '逐阶段核查证据',
      caption: '继续推进、暂停，或恢复到先前的兼容版本。',
      controlLabel: '审核阶段',
      formula: '验收 → 开放 → 决策',
      steps: [
        { name: '验收', detail: '将检索排序器的验收结果与应用、基础设施证据配套审核。' },
        { name: '开放', detail: '设定金丝雀用户组、最低样本量、检索召回率和时延边界。' },
        { name: '决策', detail: '继续推进、暂停，或恢复到先前的兼容版本。' }
      ]
    }),
    'google-103-error-budget': makePipeline({
      title: 'FIG_G103 · 可靠性决策',
      hint: '逐阶段核查证据',
      caption: '在限定范围内采取应对措施，再核对同一个用户体验指标。',
      controlLabel: '审核阶段',
      formula: '测量 → 预算 → 缓解',
      steps: [
        { name: '测量', detail: '统计符合条件且按时返回有依据回答的 RAG 请求。' },
        { name: '预算', detail: '将实际失败事件数与允许的错误预算比较。' },
        { name: '缓解', detail: '在限定范围内采取应对措施，再核对同一个用户体验指标。' }
      ]
    }),
    'google-104-correlated-telemetry': makePipeline({
      title: 'FIG_G104 · 关联遥测数据',
      hint: '逐阶段核查证据',
      caption: '检验不同解释，向合适的人发送有用的告警。',
      controlLabel: '审核阶段',
      formula: '范围 → 关联 → 验证',
      steps: [
        { name: '范围', detail: '根据指标定位修订版本、路由和时间窗口。' },
        { name: '关联', detail: '按追踪 ID 将推理网关日志与检索、生成链路的区段关联起来。' },
        { name: '验证', detail: '检验不同解释，向合适的人发送有用的告警。' }
      ]
    }),
    'google-105-unit-economics': makePipeline({
      title: 'FIG_G105 · 单位成本',
      hint: '逐阶段核查证据',
      caption: '根据明确、可测的退出条件决定回退还是继续。',
      controlLabel: '审核阶段',
      formula: '归一化 → 把关 → 决策',
      steps: [
        { name: '归一化', detail: '按每条有依据且获采纳的回答比较服务和加速器成本。' },
        { name: '把关', detail: '接受降本方案前，检查回答时延、依据是否充分和中断容忍度。' },
        { name: '决策', detail: '根据明确、可测的退出条件决定回退还是继续。' }
      ]
    }),
    'google-119-release-capstone': makePipeline({
      title: 'FIG_G119 · 发布评审',
      hint: '逐阶段核查证据',
      caption: '演练指定的回滚方案，记录恢复证据。',
      controlLabel: '审核阶段',
      formula: '验收 → 金丝雀 → 恢复',
      steps: [
        { name: '验收', detail: '确认预发布环境的摘要、审批和运行时边界。' },
        { name: '金丝雀', detail: '在有限流量下验证回答依据、检索质量、时延和单位成本。' },
        { name: '恢复', detail: '演练指定的回滚方案，记录恢复证据。' }
      ]
    }),
    'google-46-mcp-release': makePipeline({
      title: 'FIG_G46 · 在 Cloud Run 上发布需要身份验证的 MCP 服务',
      hint: '逐阶段核查证据',
      caption: '从项目配置一直演练到资源清理完毕，给发布划定明确的范围。',
      controlLabel: '审核阶段',
      formula: '部署 → 验证 → 清理',
      steps: [
        { name: '部署', detail: '锁定镜像，关联受限的运行时身份，限制伸缩规模和费用风险。' },
        { name: '验证', detail: '验证匿名请求被拒、认证后能发现并调用工具，同时检查告警路径。' },
        { name: '清理', detail: '演练回滚，再核对最终清单，确认实验资源全部清除。' }
      ]
    }),
    'google-120-data-system-design': makePipeline({
      title: 'FIG_G120 · 设计契约',
      hint: '逐阶段核查证据',
      caption: '还原到隔离目标，对照两项上限测量实际恢复情况。',
      controlLabel: '审核阶段',
      formula: '边界 → 身份 → 恢复',
      steps: [
        { name: '边界', detail: '为反欺诈训练数据设定允许存放的地域和恢复要求。' },
        { name: '身份', detail: '只允许处理身份读取源端、写入目标端。' },
        { name: '恢复', detail: '还原到隔离目标，对照两项上限测量实际恢复情况。' }
      ]
    }),
    'google-121-data-migration-validation': makePipeline({
      title: 'FIG_G121 · 迁移关卡',
      hint: '逐阶段核查证据',
      caption: '延迟和对账均达标后才暂停写入，并保留回滚目标。',
      controlLabel: '审核阶段',
      formula: '快照 → 追平 → 切换',
      steps: [
        { name: '快照', detail: '记录源快照及对应的变更日志位置。' },
        { name: '追平', detail: '从快照边界开始重放变更，按稳定键对账。' },
        { name: '切换', detail: '延迟和对账均达标后才暂停写入，并保留回滚目标。' }
      ]
    }),
    'google-122-batch-data-pipelines': makePipeline({
      title: 'FIG_G122 · 批处理提交',
      hint: '逐阶段核查证据',
      caption: '替换指定的输出分区，让重复运行也能保持幂等。',
      controlLabel: '审核阶段',
      formula: '暂存 → 验证 → 发布',
      steps: [
        { name: '暂存', detail: '转换任何数据行之前，先用清单记录输入版本。' },
        { name: '验证', detail: '隔离未通过检查的样本，训练前核对行数和 token 数。' },
        { name: '发布', detail: '替换指定的输出分区，让重复运行也能保持幂等。' }
      ]
    }),
    'google-123-streaming-data-pipelines': makePipeline({
      title: 'FIG_G123 · 流处理决策',
      hint: '逐阶段核查证据',
      caption: '将超出时间范围的迟到事件送到单独的纠正流程。',
      controlLabel: '审核阶段',
      formula: '窗口 → 去重 → 纠正',
      steps: [
        { name: '窗口', detail: '构建推荐特征时，依据交互发生时间而非工作节点的系统时间。' },
        { name: '去重', detail: '在设定的保留期内，用稳定的事件 ID 去重。' },
        { name: '纠正', detail: '将超出时间范围的迟到事件送到单独的纠正流程。' }
      ]
    }),
    'google-124-data-storage-selection': makePipeline({
      title: 'FIG_G124 · 存储选型',
      hint: '逐阶段核查证据',
      caption: '先按能力筛选，再比较读取、写入、计算和保留费用。',
      controlLabel: '审核阶段',
      formula: '访问 → 约束 → 成本',
      steps: [
        { name: '访问', detail: '区分按键读取特征、扫描推理日志和读取模型产物。' },
        { name: '约束', detail: '排除无法满足数据位置、事务或时延要求的服务。' },
        { name: '成本', detail: '先按能力筛选，再比较读取、写入、计算和保留费用。' }
      ]
    }),
    'google-125-warehouse-and-lake-design': makePipeline({
      title: 'FIG_G125 · 数据分层',
      hint: '逐阶段核查证据',
      caption: '为每个发布的数据集登记负责人、分类、血缘和访问权限。',
      controlLabel: '审核阶段',
      formula: '落地 → 整理 → 发现',
      steps: [
        { name: '落地', detail: '保存不可变对象，保留源版本以供重放。' },
        { name: '整理', detail: '关联推理请求和模型版本，避免重复计算 token 总数。' },
        { name: '发现', detail: '为每个发布的数据集登记负责人、分类、血缘和访问权限。' }
      ]
    }),
    'google-126-analytics-and-data-sharing': makePipeline({
      title: 'FIG_G126 · 服务关卡',
      hint: '逐阶段核查证据',
      caption: '发布经过治理的数据集，不授予原始数据的访问权限。',
      controlLabel: '审核阶段',
      formula: '测量 → 授权 → 共享',
      steps: [
        { name: '测量', detail: '比较选择性查询和大范围查询的字节数与耗时。' },
        { name: '授权', detail: '按消费方契约实施掩码和授权视图。' },
        { name: '共享', detail: '向合作伙伴发布评估计数，不开放原始 prompt。' }
      ]
    }),
    'google-127-data-for-ml-and-rag': makePipeline({
      title: 'FIG_G127 · 机器学习与 RAG 数据血缘',
      hint: '逐阶段核查证据',
      caption: '统一管理数据集、划分定义和文档索引的版本。',
      controlLabel: '审核阶段',
      formula: '快照 → 筛选 → 发布',
      steps: [
        { name: '快照', detail: '只选取预测时已经可见的特征记录。' },
        { name: '筛选', detail: '为每个检索单元保留文档来源与访问规则。' },
        { name: '发布', detail: '统一管理数据集、划分定义和文档索引的版本。' }
      ]
    }),
    'google-128-data-workload-operations': makePipeline({
      title: 'FIG_G128 · 事件处置决策',
      hint: '逐阶段核查证据',
      caption: '恢复已知版本，重放受影响的分区，核实下游数据时效性。',
      controlLabel: '审核阶段',
      formula: '观察 → 诊断 → 恢复',
      steps: [
        { name: '观察', detail: '对照指定的数据产品指标查看时效性和数据量。' },
        { name: '诊断', detail: '区分仓库排队、GPU 延迟和输入分片缺失。' },
        { name: '恢复', detail: '恢复已知版本，重放受影响的分区，核实下游数据时效性。' }
      ]
    }),
    'google-139-data-platform-capstone': makePipeline({
      title: 'FIG_G139 · 发布关卡',
      hint: '逐阶段核查证据',
      caption: '所有证据检查通过才发布，否则保留旧版本。',
      controlLabel: '审核阶段',
      formula: '重放 → 恢复 → 发布',
      steps: [
        { name: '重放', detail: '对照预期结果检查重复批次和去重后的数据流。' },
        { name: '恢复', detail: '证明隔离恢复成功，核对数量并验证消费方权限。' },
        { name: '发布', detail: '切换前在候选索引上检查 RAG 允许访问和已撤销的片段。' }
      ]
    })
  });
  LF.register({
    'google-80-lifecycle': makePipeline({
      title: "规划生产级机器学习项目",
      hint: '逐阶段核查证据',
      caption: "把业务决策转化成可测量的发布标准。",
      controlLabel: '审核阶段',
      formula: '决策 → 基线 → 关卡 → 负责人',
      steps: [
        { name: "决策", detail: "说明分数影响哪项行动，最迟何时必须得出结果。" },
        { name: "基线", detail: "在同一留出集上与当前规则比较。" },
        { name: "关卡", detail: "独立检查模型改进、子群质量和服务时延。" },
        { name: "负责人", detail: "上线前安排好审批、监控和安全的后备方案。" }
      ]
    }),
    'google-81-low-code': makePipeline({
      title: "选择低代码模型和 AI API",
      hint: '逐阶段核查证据',
      caption: "从能完成任务的最简单托管方案开始。",
      controlLabel: '审核阶段',
      formula: '任务 → 数据 → 匹配 → 测量',
      steps: [
        { name: "任务", detail: "区分预测、抽取和生成。" },
        { name: "数据", detail: "找到带标签的数据，确定能在哪里处理它。" },
        { name: "匹配", detail: "选择恰好能满足要求的托管产品。" },
        { name: "测量", detail: "用代表性样本评估输出质量、时延和成本。" }
      ]
    }),
    'google-82-data-lineage': makePipeline({
      title: "准备机器学习数据并跟踪实验",
      hint: '逐阶段核查证据',
      caption: "让训练快照与模型对比可复现。",
      controlLabel: '审核阶段',
      formula: '采集 → 关联 → 比较 → 记录',
      steps: [
        { name: "采集", detail: "登记输入、权限和有效的事件时间。" },
        { name: "关联", detail: "只关联每次预测时已可用的值。" },
        { name: "比较", detail: "在相同的数据划分和指标下比较候选模型。" },
        { name: "记录", detail: "记录数据集、代码、参数和模型血缘。" }
      ]
    }),
    'google-83-training': makePipeline({
      title: "扩展训练规模并调优模型",
      hint: '逐阶段核查证据',
      caption: "根据实测瓶颈选择模型复杂度和硬件。",
      controlLabel: '审核阶段',
      formula: '基线 → 剖析 → 扩展 → 调优',
      steps: [
        { name: "基线", detail: "通过小规模、可重复的运行建立质量和成本基线。" },
        { name: "剖析", detail: "测量内存、加速器利用率和读取吞吐量。" },
        { name: "扩展", detail: "针对瓶颈调整输入吞吐量、精度或并行度。" },
        { name: "调优", detail: "根据验证指标调优，保留最终测试集。" }
      ]
    }),
    'google-84-serving': makePipeline({
      title: "提供模型服务、扩容与回滚",
      hint: '逐阶段核查证据',
      caption: "切换流量前测试推理容量与发布安全性。",
      controlLabel: '审核阶段',
      formula: '打包 → 压测 → 金丝雀 → 回滚',
      steps: [
        { name: "打包", detail: "统一管理模型、依赖和特征契约的版本。" },
        { name: "压测", detail: "测量满足时延目标时单个副本的持续吞吐量。" },
        { name: "金丝雀", detail: "先用少量随机流量观察候选版本，再扩大范围。" },
        { name: "回滚", detail: "突破限制时将流量切回已知健康的版本。" }
      ]
    }),
    'google-85-pipeline': makePipeline({
      title: "编排机器学习流水线和重训练",
      hint: '逐阶段核查证据',
      caption: "自动生成候选模型，不要让问题版本也自动上线。",
      controlLabel: '审核阶段',
      formula: '验证 → 训练 → 评估 → 晋级',
      steps: [
        { name: "验证", detail: "发现无效的数据模式或不完整的数据时立即停止。" },
        { name: "训练", detail: "根据不可变输入生成有版本的候选模型。" },
        { name: "评估", detail: "在约定的留出集和切片上与基线对比。" },
        { name: "晋级", detail: "证据和回滚路径通过审批后才能晋级。" }
      ]
    }),
    'google-86-monitoring': makePipeline({
      title: "监控与保护 AI 解决方案",
      hint: '逐阶段核查证据',
      caption: "先诊断生产环境的变化，再决定重训练或回滚。",
      controlLabel: '审核阶段',
      formula: '发现 → 比较 → 标签 → 响应',
      steps: [
        { name: "发现", detail: "核查流量、版本、时延和错误预算。" },
        { name: "比较", detail: "诊断漂移前，比较同一窗口内的训练和推理预处理。" },
        { name: "标签", detail: "用近期标签和切片指标评估结果变化。" },
        { name: "响应", detail: "隔离不安全行为，回滚问题版本，重训练前先验证。" }
      ]
    }),
    'google-87-release': makePipeline({
      title: "综合项目：发布带监控的机器学习模型",
      hint: '逐阶段核查证据',
      caption: "汇集证据，确保模型晋级后也能撤回。",
      controlLabel: '审核阶段',
      formula: '记录 → 验证 → 金丝雀 → 决策',
      steps: [
        { name: "记录", detail: "记录基线、候选模型、数据版本和负责人。" },
        { name: "验证", detail: "上线前审核质量与访问权限证据。" },
        { name: "金丝雀", detail: "测试接近真实的流量，演练回滚到已知健康的版本。" },
        { name: "决策", detail: "根据记录的信号决定晋级、暂停或回滚。" }
      ]
    })
  });
})();
