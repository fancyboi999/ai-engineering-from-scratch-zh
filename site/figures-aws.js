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
    ]),
    'aws-100-architecture-decisions': scenarios("私有推理 API", "样例输入", [
      ["zones=2, resident=True, managed=True", "通过", "先用可用区说明故障影响范围，再选择产品。"],
      ["zones=1, resident=True, managed=True", "拒绝", "先用可用区说明故障影响范围，再选择产品。"],
      ["zones=3, resident=False, managed=True", "拒绝", "先用可用区说明故障影响范围，再选择产品。"]
    ]),
    'aws-101-federation-and-roles': scenarios("模型发布身份", "样例输入", [
      ["trusted=True, action_allowed=True, denied=False, remaining_minutes=15", "通过", "样例假设授权输入已经过评估，AWS 实际的策略评估更复杂。"],
      ["trusted=False, action_allowed=True, denied=False, remaining_minutes=15", "拒绝", "样例假设授权输入已经过评估，AWS 实际的策略评估更复杂。"],
      ["trusted=True, action_allowed=False, denied=False, remaining_minutes=15", "拒绝", "样例假设授权输入已经过评估，AWS 实际的策略评估更复杂。"]
    ]),
    'aws-102-private-network-paths': scenarios("通过私有网络下载模型", "样例输入", [
      ["route=True, request_acl=True, reply_acl=True, security_group=True", "通过", "有状态安全组须允许发起连接，此外还要在无状态 ACL 的两个方向都放行。"],
      ["route=False, request_acl=True, reply_acl=True, security_group=True", "拒绝", "有状态安全组须允许发起连接，此外还要在无状态 ACL 的两个方向都放行。"],
      ["route=True, request_acl=True, reply_acl=False, security_group=True", "拒绝", "有状态安全组须允许发起连接，此外还要在无状态 ACL 的两个方向都放行。"]
    ]),
    'aws-103-data-and-key-controls': scenarios("加密的 RAG 源语料库", "样例输入", [
      ["https=True, object_read=True, key_decrypt=True, public_policy=False", "通过", "该工作负载要求传输加密、解密已获授权，并且禁止公开访问。"],
      ["https=True, object_read=True, key_decrypt=False, public_policy=False", "拒绝", "该工作负载要求传输加密、解密已获授权，并且禁止公开访问。"],
      ["https=False, object_read=True, key_decrypt=True, public_policy=False", "拒绝", "该工作负载要求传输加密、解密已获授权，并且禁止公开访问。"]
    ]),
    'aws-104-ingress-and-edge-protection': scenarios("模型卡分发", "样例输入", [
      ["viewer_tls=True, origin_locked=True, waf_observed=True, healthy=True", "通过", "源站健康检查通过，不能证明边缘过滤无法绕过。"],
      ["viewer_tls=True, origin_locked=False, waf_observed=True, healthy=True", "拒绝", "源站健康检查通过，不能证明边缘过滤无法绕过。"],
      ["viewer_tls=True, origin_locked=True, waf_observed=False, healthy=True", "拒绝", "源站健康检查通过，不能证明边缘过滤无法绕过。"]
    ]),
    'aws-105-queues-events-and-workflows': scenarios("嵌入向量摄取队列", "样例输入", [
      ["visibility_s=61, processing_s=60, idempotent=True, delete_after_write=True", "通过", "样例要求超时时间大于一次观测到的处理时长，但这并不保证只执行一次。"],
      ["visibility_s=60, processing_s=60, idempotent=True, delete_after_write=True", "拒绝", "样例要求超时时间大于一次观测到的处理时长，但这并不保证只执行一次。"],
      ["visibility_s=30, processing_s=60, idempotent=True, delete_after_write=True", "拒绝", "样例要求超时时间大于一次观测到的处理时长，但这并不保证只执行一次。"]
    ]),
    'aws-106-multi-az-availability': scenarios("跨可用区的推理与反馈", "样例输入", [
      ["zone_a_replicas=2, zone_b_replicas=2, needed=2, writer_failover=True", "通过", "在双可用区模型中，最坏情况下的容量取决于两个可用区中容量较小的那个。"],
      ["zone_a_replicas=2, zone_b_replicas=1, needed=2, writer_failover=True", "拒绝", "在双可用区模型中，最坏情况下的容量取决于两个可用区中容量较小的那个。"],
      ["zone_a_replicas=1, zone_b_replicas=2, needed=2, writer_failover=True", "拒绝", "在双可用区模型中，最坏情况下的容量取决于两个可用区中容量较小的那个。"]
    ]),
    'aws-107-backup-and-disaster-recovery': scenarios("恢复推理服务", "样例输入", [
      ["loss_min=15, restore_min=60, rpo=15, rto=60, restore_verified=True", "通过", "一个目标达标不能抵消另一个目标超标。"],
      ["loss_min=16, restore_min=55, rpo=15, rto=60, restore_verified=True", "拒绝", "一个目标达标不能抵消另一个目标超标。"],
      ["loss_min=4, restore_min=61, rpo=15, rto=60, restore_verified=True", "拒绝", "一个目标达标不能抵消另一个目标超标。"]
    ]),
    'aws-108-scaling-and-load-distribution': scenarios("清空 GPU 推理队列", "样例输入", [
      ["backlog=80, seconds_per_item=5, deadline_s=100, max_workers=4", "通过", "理想的清空时限假设任务能并行执行，没有新增任务，下游也不会饱和。"],
      ["backlog=81, seconds_per_item=5, deadline_s=100, max_workers=4", "拒绝", "理想的清空时限假设任务能并行执行，没有新增任务，下游也不会饱和。"],
      ["backlog=120, seconds_per_item=5, deadline_s=100, max_workers=6", "通过", "理想的清空时限假设任务能并行执行，没有新增任务，下游也不会饱和。"]
    ]),
    'aws-109-storage-access-patterns': scenarios("模型权重与向量索引的 I/O", "样例输入", [
      ["horizon_s=1, bytes_per_io=4194304, operations=64, limit_iops=100, limit_mib_s=256", "通过", "理想化预算将操作次数和字节吞吐量视为两个独立的上限。"],
      ["horizon_s=1, bytes_per_io=4194304, operations=65, limit_iops=100, limit_mib_s=256", "拒绝", "理想化预算将操作次数和字节吞吐量视为两个独立的上限。"],
      ["horizon_s=1, bytes_per_io=4096, operations=101, limit_iops=100, limit_mib_s=256", "拒绝", "理想化预算将操作次数和字节吞吐量视为两个独立的上限。"]
    ]),
    'aws-110-elastic-compute': scenarios("RAG 请求的计算资源", "样例输入", [
      ["burst=12, account_free=16, reserved=12, warm=10, max_cold=2", "通过", "这里用的是模拟可用容量和预热执行槽位，并非对 Lambda 并发量的预测。"],
      ["burst=13, account_free=16, reserved=12, warm=10, max_cold=3", "拒绝", "这里用的是模拟可用容量和预热执行槽位，并非对 Lambda 并发量的预测。"],
      ["burst=12, account_free=11, reserved=12, warm=10, max_cold=2", "拒绝", "这里用的是模拟可用容量和预热执行槽位，并非对 Lambda 并发量的预测。"]
    ]),
    'aws-111-relational-data-performance': scenarios("预测元数据数据库", "样例输入", [
      ["write_connections=12, read_connections=50, pool_limit=20, replica=True, strict_reads=False", "通过", "只有工作负载能容忍副本延迟时，才可以把读取请求分流到副本，减轻写入节点压力。"],
      ["write_connections=12, read_connections=50, pool_limit=20, replica=True, strict_reads=True", "拒绝", "只有工作负载能容忍副本延迟时，才可以把读取请求分流到副本，减轻写入节点压力。"],
      ["write_connections=12, read_connections=50, pool_limit=20, replica=False, strict_reads=False", "拒绝", "只有工作负载能容忍副本延迟时，才可以把读取请求分流到副本，减轻写入节点压力。"]
    ]),
    'aws-112-key-value-and-cache': scenarios("推理结果的缓存键", "样例输入", [
      ["total_writes=400, hot_share_percent=20, partitions=5, per_partition_max=100", "通过", "这是用于教学的保守估算，不是 DynamoDB 实际的分区分配算法。"],
      ["total_writes=400, hot_share_percent=40, partitions=5, per_partition_max=100", "拒绝", "这是用于教学的保守估算，不是 DynamoDB 实际的分区分配算法。"],
      ["total_writes=400, hot_share_percent=10, partitions=2, per_partition_max=100", "拒绝", "这是用于教学的保守估算，不是 DynamoDB 实际的分区分配算法。"]
    ]),
    'aws-113-regional-and-global-networking': scenarios("全球模型分发与推理", "样例输入", [
      ["requires_cache=True, requires_static_ip=False, tls=True, cache=True, static_ip=False", "通过", "标记描述的是某个候选方案已观测到的能力，不意味着单项服务同时提供这两种能力。"],
      ["requires_cache=True, requires_static_ip=False, tls=True, cache=False, static_ip=True", "拒绝", "标记描述的是某个候选方案已观测到的能力，不意味着单项服务同时提供这两种能力。"],
      ["requires_cache=False, requires_static_ip=True, tls=True, cache=False, static_ip=True", "通过", "标记描述的是某个候选方案已观测到的能力，不意味着单项服务同时提供这两种能力。"]
    ]),
    'aws-114-ingestion-and-transformation': scenarios("可回放的模型遥测数据", "样例输入", [
      ["retention_h=24, outage_h=10, catchup_h=14, can_replay=True", "通过", "实验采用保守的回放窗口，同时覆盖中断时间和追赶进度所需的时间。"],
      ["retention_h=24, outage_h=11, catchup_h=14, can_replay=True", "拒绝", "实验采用保守的回放窗口，同时覆盖中断时间和追赶进度所需的时间。"],
      ["retention_h=24, outage_h=10, catchup_h=14, can_replay=False", "拒绝", "实验采用保守的回放窗口，同时覆盖中断时间和追赶进度所需的时间。"]
    ]),
    'aws-115-storage-lifecycle-economics': scenarios("保留模型检查点", "样例输入", [
      ["storage=40, retrieval=25, requests=4, early_delete=0, budget=70, restore_min=1, deadline_min=2", "通过", "所有价格均为模拟的整数美分，计算结果不是 AWS 报价。"],
      ["storage=40, retrieval=25, requests=4, early_delete=5, budget=70, restore_min=1, deadline_min=2", "拒绝", "所有价格均为模拟的整数美分，计算结果不是 AWS 报价。"],
      ["storage=20, retrieval=5, requests=1, early_delete=0, budget=70, restore_min=3, deadline_min=2", "拒绝", "所有价格均为模拟的整数美分，计算结果不是 AWS 报价。"]
    ]),
    'aws-116-compute-purchasing': scenarios("GPU 容量与训练中断", "样例输入", [
      ["fixed_spend=60, variable_spend=40, ceiling=100, spot_fraction=25, interruptible=True", "通过", "这条工作负载级规则用于判断能否接受中断，不涉及实例群的多样化配置。"],
      ["fixed_spend=60, variable_spend=41, ceiling=100, spot_fraction=25, interruptible=True", "拒绝", "这条工作负载级规则用于判断能否接受中断，不涉及实例群的多样化配置。"],
      ["fixed_spend=60, variable_spend=40, ceiling=100, spot_fraction=25, interruptible=False", "拒绝", "这条工作负载级规则用于判断能否接受中断，不涉及实例群的多样化配置。"]
    ]),
    'aws-117-database-cost-models': scenarios("推理元数据计费", "样例输入", [
      ["base_cost=50, requests=10, unit_cost=3, io_cost=20, ceiling=100", "通过", "模拟请求数已经换算成计费单位，不存在适用于全部 AWS API 调用的统一费率。"],
      ["base_cost=50, requests=11, unit_cost=3, io_cost=20, ceiling=100", "拒绝", "模拟请求数已经换算成计费单位，不存在适用于全部 AWS API 调用的统一费率。"],
      ["base_cost=75, requests=0, unit_cost=3, io_cost=20, ceiling=100", "通过", "模拟请求数已经换算成计费单位，不存在适用于全部 AWS API 调用的统一费率。"]
    ]),
    'aws-118-network-cost-models': scenarios("传输训练数据集", "样例输入", [
      ["fixed=100, regional_gb=10, regional_rate=2, nat_gb=20, nat_rate=4, ceiling=200", "通过", "数据每经过一个计费链路都要计费；示例费率以美分/GB 表示。"],
      ["fixed=100, regional_gb=11, regional_rate=2, nat_gb=20, nat_rate=4, ceiling=200", "拒绝", "数据每经过一个计费链路都要计费；示例费率以美分/GB 表示。"],
      ["fixed=100, regional_gb=10, regional_rate=2, nat_gb=21, nat_rate=4, ceiling=200", "拒绝", "数据每经过一个计费链路都要计费；示例费率以美分/GB 表示。"]
    ]),
    'aws-119-observability-and-budget-guardrails': scenarios("推理错误和费用告警", "样例输入", [
      ["projected=85, ceiling=100, alarm_received=True, budget_received=True, ttl_hours=2", "通过", "及时收到通知证明消息路由有效，但不能取代本地支出限制。"],
      ["projected=101, ceiling=100, alarm_received=True, budget_received=True, ttl_hours=2", "拒绝", "及时收到通知证明消息路由有效，但不能取代本地支出限制。"],
      ["projected=85, ceiling=100, alarm_received=False, budget_received=True, ttl_hours=2", "拒绝", "及时收到通知证明消息路由有效，但不能取代本地支出限制。"]
    ]),
    'aws-120-architecture-tradeoff-review': scenarios("推理架构评审", "样例输入", [
      ["zones=2, loss_min=15, restore_min=60, cost=100, managed=True", "通过", "这些数字是样例中相关方设定的限制，不是 AWS 默认架构目标。"],
      ["zones=1, loss_min=1, restore_min=5, cost=60, managed=True", "拒绝", "这些数字是样例中相关方设定的限制，不是 AWS 默认架构目标。"],
      ["zones=2, loss_min=16, restore_min=55, cost=80, managed=True", "拒绝", "这些数字是样例中相关方设定的限制，不是 AWS 默认架构目标。"]
    ]),
    'aws-121-mcp-service-capstone': scenarios("MCP 检索综合项目", "样例输入", [
      ["iam=True, errors_alarm=True, budget=True, tool_ok=True, deleted=True", "通过", "工具响应成功，不能证明整个生命周期都执行成功。"],
      ["iam=False, errors_alarm=True, budget=True, tool_ok=True, deleted=True", "拒绝", "工具响应成功，不能证明整个生命周期都执行成功。"],
      ["iam=True, errors_alarm=False, budget=True, tool_ok=True, deleted=True", "拒绝", "工具响应成功，不能证明整个生命周期都执行成功。"]
    ])
  });
})();
