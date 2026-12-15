'use strict';

// 把讲义里的示范输入送入实际注册的交互图，另用随课 Python 脚本核验。
// 这里只测教学约定；图形布局、滑块事件与浏览器兼容性由 DOM 审计覆盖。
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const read = file => fs.readFileSync(file, 'utf8');
const lesson = (provider, name) => path.join(__dirname, '..', 'certifications', provider, 'lessons', name);
const article = dir => read(path.join(dir, 'docs', 'zh.md'));
const python = (dir, ...args) => JSON.parse(execFileSync('python3', ['-B', ...args], {
  cwd: dir, encoding: 'utf8',
}));

function figure(dir, provider) {
  const doc = article(dir);
  const id = doc.match(/^```figure\n([^\n]+)\n```/m)[1];
  const factories = {};
  const controls = [];
  const nodes = [];
  function element(tag, attrs = {}) {
    const node = {
      tag, attrs, setAttribute() {}, appendChild: child => child,
      classList: { toggle() {} },
    };
    nodes.push(node);
    return node;
  }
  const LF = {
    register: entries => Object.assign(factories, entries),
    el: element, svgEl: element,
    clamp: (x, min, max) => Math.min(max, Math.max(min, x)),
    slider(state, key, label, min, max, step) {
      assert.ok(doc.includes(label), id + ' missing control in instructions: ' + label);
      controls.push({ state, key, min, max, step });
      return element('input');
    },
  };
  const document = { getElementById: () => true, createTextNode: text => text };
  vm.runInNewContext(read(path.join(__dirname, provider)), { window: { LF }, document });
  factories[id](element('figure'));
  const result = nodes.find(n => n.tag === 'strong' || n.attrs.class === 'cf-status');
  return (...values) => {
    if (values.length) {
      assert.equal(values.length, controls.length);
      controls.forEach(({ state, key, min, max, step }, i) => {
        const value = values[i];
        assert.ok(min <= value && value <= max && (value - min) % step === 0);
        state[key] = value;
      });
      controls[0].state._render();
    }
    return result.textContent || result.innerHTML.split('<small>')[0];
  };
}

test('AWS 58: overlap lab agrees with the CLI at the default, limit and one token above', () => {
  const dir = lesson('aws', '58-prepare-documents-and-embeddings');
  const show = figure(dir, 'figures-aws.js');
  const doc = article(dir);
  for (const x of [0, 12, 20, 21, 48]) {
    const value = 8 * x;
    const cli = python(dir, 'code/main.py', String(x));
    assert.equal(cli.limit, 160);
    assert.equal(cli.value, value);
    assert.equal(cli.accepted, value <= 160);
    assert.equal(show(x), value + ' 重复的 token 数' + (cli.accepted ? '（未超限）' : '（需要复核）'));
    if ([0, 12, 48].includes(x)) assert.ok(doc.includes('python3 main.py ' + x));
    if ([12, 20, 21].includes(x)) assert.ok(doc.includes(String(value)));
  }
});

test('AWS 12 references lesson 32 for token costs, not an implemented cascade', () => {
  const doc = article(lesson('aws', '12-dynamic-model-routing-and-switching'));
  const href = doc.match(/\[第 32 课\]\(([^)]+)\)/)[1];
  assert.equal(new URL(href).searchParams.get('path'), 'certifications/aws/lessons/32-token-and-cost-optimization');
  assert.doesNotMatch(doc, /升级变体见/);
});

const googleLabs = [
  ['00-generative-ai-and-model-limits', [[20, 20, 35], [50, 50, 35], [80, 80, 35]], ['仅用 prompt', '外部依据与 RAG', 'RAG 加人工审批']],
  ['01-gemini-models-and-model-selection', [[20, 20], [20, 80], [80, 20]], ['Gemini 模型', 'Gemma 模型', '图像与视频（Imagen / Veo）']],
  ['02-prompts-and-context', [[80, 20], [20, 80]], ['少样本（T≤0.2）', '提示链、CoT 或 ReAct']],
  ['03-grounding-and-retrieval', [[80, 20], [80, 80], [20, 20]], ['用 Agent Search 做 RAG', 'RAG 接口', 'Google 搜索']],
  ['04-output-evaluation-and-human-review', [[40, 10, 30], [40, 50, 30], [40, 90, 30]], ['自动批准', '抽样审计', '强制人工审核']],
  ['05-responsible-ai-and-data-governance', [[20, 20, 30], [45, 45, 30], [80, 80, 30]], ['基础 IAM', '掩码和审计', '完整 SAIF 关卡']],
  ['23-coding-agents-on-google-cloud', [[20, 20, 45], [60, 60, 45], [80, 80, 45]], ['Antigravity 沙箱', '云工作站（Cloud Workstations）', 'GKE 隔离 Pod']],
  ['34-latency-cost-and-rollout-controls', [[60, 20, 45], [60, 50, 45], [60, 80, 45]], ['扩大发布', '维持 10% 并启用缓存', '自动回滚']],
  ['35-agent-identity-and-policy-boundaries', [[60, 20, 45], [60, 50, 45], [60, 80, 45]], ['复核最小权限', '限制可访问的资源', '阻断并启用 VPC-SC']],
  ['36-secrets-prompt-injection-and-data-boundaries', [[60, 20, 45], [60, 50, 45], [60, 80, 45]], ['标准模板', '模型防护与数据防泄漏（Model Armor + DLP）', '阻断并交由人工审批']],
];
for (const [name, cases, expected] of googleLabs) {
  test('Google lesson: ' + name + ' control labels and worked examples', () => {
    const show = figure(lesson('google', name), 'figures-google-certifications.js');
    assert.deepEqual(cases.map(args => show(...args)), expected);
  });
}

test('Cloud Run: separate warm capacity, local release checks and non-instantaneous rollbacks', () => {
  const dir = lesson('google', '31-cloud-run-deployment');
  const show = figure(dir, 'figures-google-certifications.js');
  const spec = JSON.parse(read(path.join(dir, 'outputs', 'cloud-run-service-spec.json')));
  const defaults = [spec.scaling.concurrency, spec.scaling.min_instances, spec.traffic_split[1].percent];
  assert.deepEqual(defaults, [16, 2, 10]);
  assert.equal(show(), show(...defaults));
  assert.match(show(), /缺口：0 个请求/);
  assert.match(show(16, 2, 50), /缺口：18 个请求/);
  assert.match(show(16, 4, 50), /缺口：0 个请求/);
  assert.match(show(16, 0, 10), /缺口：10 个请求/);
  assert.match(show(16, 0, 0), /缺口：0 个请求/);
  assert.equal(python(dir, 'code/main.py').status, 'approved');
  const paper = JSON.parse(read(path.join(dir, '../../assessments/google-paa/mock-02.json')));
  const item = paper.questions.find(q => q.id === 'google-paa-m2-037');
  assert.deepEqual(item.correct, [3]);
  assert.doesNotMatch(item.options[3] + item.explanation, /立即把全部流量|不到一分钟|瞬间切回/);
  assert.match(article(dir), /rollouts-rollbacks-traffic-migration/);
});
