/* AWS 认证课程交互实验。 */
(function () {
  'use strict';

  var LF = window.LF;
  if (!LF) return;
  var el = LF.el;

  function scenarios(title, label, rows) {
    return function (host) {
      var state = { scenario: '0', _render: render };
      var result = el('strong');
      var reasoning = el('p');
      var output = el('div', { class: 'lf-out', role: 'status', 'aria-atomic': 'true' }, [result, reasoning]);
      var control = LF.select(state, 'scenario', label, rows.map(function (row, index) {
        return [row[0], String(index)];
      }));

      function render() {
        var row = rows[Number(state.scenario)];
        result.textContent = row[1];
        reasoning.textContent = row[2];
      }

      host.appendChild(el('div', { class: 'lf' }, [
        el('div', { class: 'lf-head' }, [el('span', { class: 'lf-label' }, [title])]),
        el('div', { class: 'lf-body' }, [el('div', { class: 'lf-controls' }, [control]), output]),
        el('div', { class: 'lf-cap' }, ['先预测结果，再切换模拟场景。'])
      ]));
      state._render();
    };
  }

  LF.register({
    'aws-00-exam-guides-and-versions': scenarios("指南版本核对", "预约记录", [
      ["现行代码，支持该语种", "版本与语言一致", "预约前还需确认价格和考试条款。"],
      ["旧版代码，支持该语种", "指南版本不符", "要核对考试代码，不能只看认证名称。"],
      ["代码一致，测试版考试", "请核实测试版预约详情", "代码一致并不会让测试版自动变成正式版。"]
    ]),
    'aws-01-aws-service-glossary': scenarios("匹配服务职责", "所需的证据或操作", [
      ["把快照保存为对象", "Amazon S3", "存储的基本单位是对象。"],
      ["采集应用延迟", "Amazon CloudWatch", "运行指标描述工作负载的表现。"],
      ["记录账户 API 活动", "AWS CloudTrail", "活动事件和性能指标回答的问题不同。"]
    ]),
    'aws-02-accounts-and-regions': scenarios("检查部署位置", "账户 / 区域 / 可用区", [
      ["lab / east / east-b", "模拟位置已获准", "三层边界都符合实验清单。"],
      ["lab / west / west-a", "区域未获准", "west 列在另一个账户下，不属于 lab。"],
      ["lab / east / west-a", "可用区未获准", "获准使用某个区域，不代表可以使用区域之外的可用区。"]
    ]),
    'aws-03-iam-and-temporary-credentials': scenarios("会话和策略判断", "请求状态", [
      ["会话有效，精确命中允许项", "放行", "操作和资源都匹配。"],
      ["会话有效，同时命中允许和拒绝", "显式拒绝", "即使命中了允许规则，拒绝规则仍然生效。"],
      ["会话恰好到期，精确命中允许项", "会话已过期", "在这个模型中，请求还没到授权环节就会停止。"]
    ]),
    'aws-04-cost-guardrails': scenarios("预计费用与运行上限", "计划工作量（每次尝试 2 美分）", [
      ["尝试 15 次，已花 10 美分", "通过：40 / 50 美分", "15 × 2 + 10 = 40，预计花费低于上限。"],
      ["尝试 20 次，已花 10 美分", "通过：50 / 50 美分", "本策略允许恰好等于上限，但已经没有余量。"],
      ["尝试 25 次，已花 10 美分", "拒绝：60 / 50 美分", "本地判定不需要等待账单通知。"]
    ]),
    'aws-05-teardown-and-evidence': scenarios("核对收尾情况", "本次作业的观测记录", [
      ["已确认作业不存在", "作业已关闭", "证据表明在预期范围内已找不到该作业。"],
      ["已请求删除作业", "作业仍未关闭", "稍后再次检查，不要假定已经完成。"],
      ["作业没有观测记录", "证据缺失", "不能凭空白记录关闭归本次实验管理的作业。"]
    ]),
    'aws-06-bedrock-fundamentals': scenarios("任务与接口兼容性", "任务和样例能力", [
      ["通用消息聊天，支持消息和 Converse", "Converse", "模型同时支持所需任务和通用消息接口。"],
      ["向量化，支持嵌入和 InvokeModel", "InvokeModel", "选择具备嵌入能力的模型，并使用它支持的接口。"],
      ["向量化，仅支持消息", "请核查模型能力", "聊天接口无法弥补缺失的嵌入能力。"]
    ]),
    'aws-07-model-selection': scenarios("模型筛选与排序", "质量下限 / p95 延迟上限", [
      ["85 分 / 80 毫秒", "选择 steady", "tiny 没达到质量下限。"],
      ["70 分 / 80 毫秒", "选择 tiny", "两者都合格，选成本较低的。"],
      ["85 分 / 50 毫秒", "没有合格模型", "tiny 质量不达标，steady 延迟超标。"]
    ]),
    'aws-08-offline-simulator-harness': scenarios("确定性样例回放", "记录的结果", [
      ["成功", "不可重试", "请求已经成功。"],
      ["限流", "可以重试", "允许重试不等于必须重试，也不会延后截止时间。"],
      ["拒绝", "不可重试", "原样重发请求无法解决问题。"]
    ]),
    'aws-09-shared-responsibility': scenarios("分层确定控制责任", "工作负载和控制措施", [
      ["EC2 / 客户机操作系统补丁", "客户负责", "客户负责管理该工作负载的客户机操作系统。"],
      ["Lambda / 客户机操作系统补丁", "不向客户开放", "客户仍需对自己的代码和依赖选择负责。"],
      ["Lambda / 数据分类", "客户负责", "托管服务不会代替客户决定哪些数据适合使用。"]
    ])
  });
})();
