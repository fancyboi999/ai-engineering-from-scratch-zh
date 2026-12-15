/* AWS 认证课程交互实验。 */
(function () {
  'use strict';

  var LF = window.LF;
  if (!LF) return;
  var el = LF.el;

  function decisionLab(title, fields, decide) {
    return function (host) {
      var state = {};
      var result = el('p', { role: 'status' });
      state._render = function () {
        result.textContent = decide.apply(null, fields.map(function (field) {
          return state[field[0]];
        }));
      };
      var controls = fields.map(function (field) {
        var key = field[0];
        state[key] = field[4];
        if (field[2] === 0 && field[3] === 1) {
          state[key] = String(state[key]);
          return LF.select(state, key, field[1], [['否', '0'], ['是', '1']]);
        }
        return LF.slider(state, key, field[1], field[2], field[3], 1);
      });
      host.appendChild(el('div', { class: 'lf' }, [
        el('div', { class: 'lf-head' }, [el('span', { class: 'lf-label' }, [title])]),
        el('div', { class: 'lf-body' }, [
          el('div', { class: 'lf-controls' }, controls),
          el('div', { class: 'lf-out' }, [el('strong', {}, ['建议']), result])
        ])
      ]));
      state._render();
    };
  }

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
    'aws-200-cloudops-operator-workflow': scenarios("根据证据选择运维操作", "信号、变更和告警状态", [
      ["嵌入队列处于基线水平", "与基线一致", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["模型发布后嵌入队列消息变老", "关联变更与信号", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["未发布新版本但嵌入进程报错", "初步排查", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["单次嵌入请求缓慢", "继续观察", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["有发布和告警但检索未受影响", "与基线一致", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-201-cloudwatch-metrics-logs-and-alarms': scenarios("告警窗口", "近期样本", [
      ["两个推理区间延迟过高", "触发告警", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["一个推理区间延迟过高", "正常", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["空闲时没有请求延迟数据", "正常", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["推理进程心跳缺失", "触发告警", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["推理延迟刚好达到阈值", "触发告警", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-202-incident-remediation-and-performance': scenarios("定位瓶颈所在层", "积压量和饱和度", [
      ["嵌入队列满足时效目标", "继续观察", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["模型输入卷饱和", "存储", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["分词程序 CPU 饱和", "计算", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["检索元数据库连接饱和", "数据库", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["分词程序 CPU 与输入卷均饱和", "继续调查", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-203-elasticity-and-high-availability': scenarios("判断容量是否可用", "健康目标和单个目标的工作量", [
      ["GPU 集群分布均衡且积压量达标", "保持不变", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["推理积压量超出目标", "扩容", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["就绪的模型服务目标都在同一区", "恢复跨区分布", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["没有就绪的模型服务目标", "恢复服务", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["健康可用区之间的 GPU 数量不均", "保持不变", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-204-backup-restore-and-disaster-recovery': scenarios("评估恢复演练", "恢复点与耗时", [
      ["RAG 恢复满足两项目标", "两项目标均达标", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["丢失过多摄取进度", "RPO 未达标", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["检索恢复可用太晚", "RTO 未达标", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["RAG 两项恢复指标均未达标", "RPO 与 RTO 均未达标", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["检索不到已知文档", "还原无效", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-205-cloudformation-and-safe-provisioning': scenarios("检查资源栈更新条件", "漂移、替换与恢复证据", [
      ["手动热修复推理服务安全组", "消除配置漂移", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["未经演练替换检索数据库", "要求提供恢复证据", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["有还原证据的检索数据库替换", "提交执行前评审", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["替换无状态推理进程", "提交执行前评审", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["原地更新检索数据库", "提交执行前评审", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-206-systems-manager-and-staged-rollouts': scenarios("判断能否继续发布", "金丝雀结果、错误与重复执行", [
      ["金丝雀推理正常且无错误", "进入下一批次", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["补丁成功但金丝雀模型检查失败", "停止发布", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["GPU 补丁错误数达到上限", "停止发布", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["GPU 补丁错误数仍低于本地阈值", "进入下一批次", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["同一 GPU 发布任务已在运行", "去重", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-207-identity-and-compliance-evidence': scenarios("选择证据来源", "响应人员要回答的问题", [
      ["谁修改了训练数据桶的策略", "CloudTrail", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["语料桶是否符合规则", "Config", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["外部主体能否访问语料", "IAM Access Analyzer", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["训练角色的行为是否可疑", "GuardDuty", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["训练数据变更是否安全", "明确问题", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-208-data-protection-and-key-operations': scenarios("区分各项授权检查", "资源、调用方和密钥权限", [
      ["嵌入数据桶阻止恢复角色访问", "检查资源授权", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["嵌入产物的密钥已禁用", "检查密钥状态", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["恢复角色的 IAM 策略缺少解密权限", "检查跨账户密钥授权", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["所属账户的密钥策略拒绝恢复角色", "检查跨账户密钥授权", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["双方账户均授权解密嵌入产物", "授权就绪", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-209-vpc-connectivity-and-troubleshooting': scenarios("跟踪私有 TCP 依赖", "路由、安全组、ACL 与监听器", [
      ["RAG 子网关联错误", "路由", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["嵌入服务监听端口被阻断", "安全组", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["嵌入请求去程被拒", "去程 ACL", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["回程临时端口被阻断", "回程 ACL", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["没有嵌入进程在该端口接收连接", "监听器", "用例 5：对照下方决策表，比较发生变化的输入。"],
      ["网络与嵌入服务监听器看似就绪", "测试应用", "用例 6：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-210-dns-and-content-delivery': scenarios("追踪过期响应", "权威 DNS、解析器、边缘和源站", [
      ["权威记录指向旧推理网关", "检查权威 DNS", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["解析器缓存着旧推理端点", "检查解析器缓存", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["边缘缓存着过期的公开模型清单", "检查边缘缓存", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["源站提供旧模型清单", "检查源站响应", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["网关与模型清单一致", "验证客户端响应", "用例 5：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-219-cloudops-incident-capstone': scenarios("判断能否交接生产服务", "证据要求", [
      ["RAG 事故缺少经验证的时间线", "收集事故证据", "用例 1：对照下方决策表，比较发生变化的输入。"],
      ["检索回滚缺少兼容性还原证据", "验证恢复或回滚方案", "用例 2：对照下方决策表，比较发生变化的输入。"],
      ["已执行回滚但检索不到新文档", "继续验证工作负载", "用例 3：对照下方决策表，比较发生变化的输入。"],
      ["仅内部 RAG 探测成功", "寻求独立验证", "用例 4：对照下方决策表，比较发生变化的输入。"],
      ["客户端引用探测与第二位观察者结论一致", "依据证据关闭事故", "用例 5：对照下方决策表，比较发生变化的输入。"],
      ["回答很快但引用了错误的源版本", "继续验证工作负载", "用例 6：对照下方决策表，比较发生变化的输入。"]
    ]),
    'aws-220-dop-orientation-and-glossary': scenarios("DOP-C02 备考导引与服务速查", "场景", [
      ["代码和费用均匹配", "可以开始规划", "考试代码：\"DOP-C02\"；指南版本：\"DOP-C02\"；语言可用：true；价格：300；预算：300"],
      ["指南版本不同", "更换指南", "考试代码：\"DOP-C02\"；指南版本：\"DOP-C01\"；语言可用：true；价格：300；预算：300"],
      ["不支持所选考试语言", "核对可用考试语言", "考试代码：\"DOP-C02\"；指南版本：\"DOP-C02\"；语言可用：false；价格：300；预算：300"]
    ]),
    'aws-221-delivery-pipelines': scenarios("跨账户交付流水线", "场景", [
      ["已批准的不可变产物", "推进发布", "源摘要：\"sha:a\"；已测试摘要：\"sha:a\"；已扮演角色：true；可读取存储桶：true；可使用密钥：true；已批准：true"],
      ["重新构建导致摘要变化", "产物未经验证", "源摘要：\"sha:b\"；已测试摘要：\"sha:a\"；已扮演角色：true；可读取存储桶：true；可使用密钥：true；已批准：true"],
      ["缺少密钥授权", "访问受阻", "源摘要：\"sha:a\"；已测试摘要：\"sha:a\"；已扮演角色：true；可读取存储桶：true；可使用密钥：false；已批准：true"]
    ]),
    'aws-222-test-gates-and-artifacts': scenarios("测试门槛与不可变产物", "场景", [
      ["质量刚好达到下限", "通过检查", "已测试摘要：\"a\"；候选摘要：\"a\"；单元测试通过：true；集成测试通过：true；质量：88；下限：88"],
      ["缺少集成测试报告", "缺少证据", "已测试摘要：\"a\"；候选摘要：\"a\"；单元测试通过：true；集成测试通过：null；质量：88；下限：88"],
      ["候选产物不一致", "产物不符", "已测试摘要：\"a\"；候选摘要：\"b\"；单元测试通过：true；集成测试通过：true；质量：88；下限：88"]
    ]),
    'aws-223-progressive-deployments': scenarios("渐进式部署与回滚", "场景", [
      ["健康的候选流量组", "推进发布", "兼容：true；候选请求数：10；错误数：0；最少请求数：10；错误率上限：0.1"],
      ["样本过少的候选流量组", "继续观察", "兼容：true；候选请求数：9；错误数：3；最少请求数：10；错误率上限：0.1"],
      ["超出阈值", "回滚", "兼容：true；候选请求数：10；错误数：1；最少请求数：10；错误率上限：0.1"]
    ]),
    'aws-224-infrastructure-lifecycle': scenarios("基础设施即代码与配置漂移", "场景", [
      ["替换无状态资源", "通过评审", "计划完整：true；存在漂移：false；待替换资源：[\"worker\"]；受保护资源：[\"table\"]"],
      ["替换持久化资源", "需要恢复方案", "计划完整：true；存在漂移：false；待替换资源：[\"table\"]；受保护资源：[\"table\"]"],
      ["流程外变更", "消除配置漂移", "计划完整：true；存在漂移：true；待替换资源：[]；受保护资源：[]"]
    ]),
    'aws-225-multi-account-and-fleet-automation': scenarios("多账户与集群自动化", "场景", [
      ["试点全部完成且无错误", "进入下一批", "选中数：2；已观测数：2；失败数：0；批次上限：2；失败上限：0"],
      ["未选目标", "修正目标集合", "选中数：0；已观测数：0；失败数：0；批次上限：2；失败上限：0"],
      ["超过并发目标", "修正目标集合", "选中数：3；已观测数：3；失败数：0；批次上限：2；失败上限：0"]
    ]),
    'aws-226-availability-and-scaling': scenarios("负载下的可用性与弹性伸缩", "场景", [
      ["双区集群分配均衡", "容量充足", "各区进程数：[4, 4]；所需进程数：4；单进程速率：10；需求：40"],
      ["大部分进程集中在一个区", "增加故障后的剩余容量", "各区进程数：[7, 1]；所需进程数：4；单进程速率：10；需求：40"],
      ["仅单区提供服务", "增加故障域", "各区进程数：[8, 0]；所需进程数：4；单进程速率：10；需求：40"]
    ]),
    'aws-227-disaster-recovery': scenarios("灾难恢复与还原演练", "场景", [
      ["两项都刚好达标", "两项目标均达标", "已验证：true；恢复时间（分钟）：30；数据年龄（分钟）：5；RTO：30；RPO：5"],
      ["还原未经验证", "验证还原后的服务", "已验证：false；恢复时间（分钟）：20；数据年龄（分钟）：2；RTO：30；RPO：5"],
      ["恢复缓慢", "RTO 未达标", "已验证：true；恢复时间（分钟）：31；数据年龄（分钟）：2；RTO：30；RPO：5"]
    ]),
    'aws-228-telemetry-and-log-analysis': scenarios("遥测采集与日志分析", "场景", [
      ["混合多个版本", "2 次中 1 次出错", "事件：[[1, \"a\", true], [2, \"b\", true], [3, \"a\", false]]；版本：\"a\"；起点：0；终点：4"],
      ["时间范围不含上界", "1 次中 0 次出错", "事件：[[1, \"a\", false], [4, \"a\", true]]；版本：\"a\"；起点：0；终点：4"],
      ["未知版本", "无样本", "事件：[[1, \"a\", false]]；版本：\"b\"；起点：0；终点：4"]
    ]),
    'aws-229-alarms-and-observability': scenarios("可指导行动的告警与可观测性", "场景", [
      ["两次越过阈值", "触发告警", "数据点：[90, 10, 90]；阈值：80；所需次数：2；缺失视为违规：false"],
      ["缺失心跳的处理策略", "触发告警", "数据点：[null, 90, 10]；阈值：80；所需次数：2；缺失视为违规：true"],
      ["遥测数据不足以判定", "证据不足", "数据点：[null, 90, 10]；阈值：80；所需次数：2；缺失视为违规：false"]
    ]),
    'aws-230-event-driven-remediation': scenarios("事件路由与安全修复", "场景", [
      ["范围内的新发现", "执行修复", "来源：\"config\"；资源：\"sandbox/a\"；事件 ID：\"1\"；已完成：[]；仍不合规：true；已批准：true"],
      ["操作已经完成", "重复操作", "来源：\"config\"；资源：\"sandbox/a\"；事件 ID：\"1\"；已完成：[\"1\"]；仍不合规：true；已批准：true"],
      ["范围不符", "忽略", "来源：\"config\"；资源：\"production/a\"；事件 ID：\"1\"；已完成：[]；仍不合规：true；已批准：true"]
    ]),
    'aws-231-incident-triage': scenarios("生产事故初步排查", "场景", [
      ["只有候选版本出错", "回退候选版本", "存在影响：true；仅候选版本：true；旧版本健康：true；兼容：true；依赖故障：false"],
      ["数据模式不兼容", "控制影响并调查", "存在影响：true；仅候选版本：true；旧版本健康：true；兼容：false；依赖故障：false"],
      ["共享依赖故障", "隔离依赖项", "存在影响：true；仅候选版本：false；旧版本健康：true；兼容：true；依赖故障：true"]
    ]),
    'aws-232-security-and-compliance-automation': scenarios("安全与合规自动化", "场景", [
      ["所有控制项均满足", "批准", "范围内：true；短期凭证：true；已加密：true；发现触发阻断：false；有审计记录：true"],
      ["账户未获准", "阻止未经批准的范围", "范围内：false；短期凭证：true；已加密：true；发现触发阻断：false；有审计记录：true"],
      ["使用长期凭证", "因控制项未通过而阻止", "范围内：true；短期凭证：false；已加密：true；发现触发阻断：false；有审计记录：true"]
    ]),
    'aws-233-devops-release-capstone': scenarios("综合项目：发布与恢复推理服务", "场景", [
      ["已验证金丝雀健康", "推进发布", "证据：[\"tested_artifact\", \"iac_review\", \"restore_drill\", \"telemetry\", \"incident_owner\", \"security_review\", \"accelerator_budget_review\"]；样本数：100；最少样本数：100；违规：false；可逆：true"],
      ["缺少还原演练", "等待证据", "证据：[\"tested_artifact\", \"iac_review\", \"telemetry\", \"incident_owner\", \"security_review\", \"accelerator_budget_review\"]；样本数：100；最少样本数：100；违规：false；可逆：true"],
      ["流量不足", "继续观察金丝雀", "证据：[\"tested_artifact\", \"iac_review\", \"restore_drill\", \"telemetry\", \"incident_owner\", \"security_review\", \"accelerator_budget_review\"]；样本数：99；最少样本数：100；违规：false；可逆：true"]
    ]),
    'aws-240-scs-c03-blueprint-and-study-plan': scenarios("按考试日期确定 SCS 版本", "预约场景", [
      ["2025 年 12 月 1 日参加考试", "SCS-C02", "SCS-C02 沿用至 2025 年 12 月 1 日（含当日）；请研读该版指南。"],
      ["2025 年 12 月 2 日及以后参加考试", "SCS-C03", "考试日期决定版本，与备考资料的日期无关。"],
      ["对所有领域都同样有把握", "身份与访问管理分到的时间最多", "该领域在 SCS-C03 中权重最高，为 20%。"]
    ]),
    'aws-241-organization-logging-and-log-troubleshooting': scenarios("日志投递链路中首个失败的检查", "日志缺失的症状", [
      ["跟踪已停止记录", "跟踪未启用日志记录", "在跟踪恢复记录之前，检查后面的环节没有意义。"],
      ["存储桶策略缺少 CloudTrail", "存储桶策略阻止投递", "必须允许服务主体写入存储桶。"],
      ["新 KMS 密钥未授权 CloudTrail", "密钥策略阻止投递", "必须允许 CloudTrail 使用客户管理的密钥。"],
      ["没有记录对象删除操作", "未选择数据事件", "管理事件不包含 S3 对象级活动。"]
    ]),
    'aws-242-threat-detection-and-findings': scenarios("应用抑制规则后如何分发发现项", "发现项", [
      ["经批准的嵌入工作节点扫描", "按抑制规则归档", "发现项类型、嵌入工作节点和获批的扫描器 IP 均匹配规则。"],
      ["推理工作节点出现高严重性探测", "呼叫值班人员并创建事件", "此发现项不在抑制范围内，严重性高，触发呼叫。"],
      ["中等严重性的发现项", "创建工单，在一个工作日内初步研判", "本模拟策略将中等严重性的发现项转入研判队列。"]
    ]),
    'aws-243-incident-response-readiness': scenarios("操作手册是否就绪", "操作手册状态", [
      ["一个步骤没有指定负责角色", "未就绪：步骤缺少角色", "每一步都需要有能执行该操作的角色。"],
      ["上次演练是 200 天前", "未就绪：规定时限内未演练", "超过评审时限的操作手册已经过时。"],
      ["有负责人、角色、证据，应急访问经过测试", "可以演练", "必填字段齐全，近期也已测试。"]
    ]),
    'aws-244-forensics-containment-and-recovery': scenarios("遏制措施对已建立连接的影响", "遏制方案", [
      ["只用隔离安全组", "已跟踪的流仍在继续", "修改安全组不会立即中断正在跟踪的连接。"],
      ["子网网络 ACL 拒绝", "现有流和新流都被拦截", "网络 ACL 是无状态的，每个数据包都要接受检查。"],
      ["创建 EBS 快照后同时采用两种措施", "拦截流量，同时保留证据", "先保存证据，再用两层控制遏制事件。"]
    ]),
    'aws-245-edge-protection-and-waf': scenarios("AWS WAF 规则评估", "请求", [
      ["合作伙伴未超过速率限制", "合作伙伴 IP 集合规则放行", "速率规则未匹配，结果由下一条匹配的终止规则决定。"],
      ["合作伙伴超过速率限制", "速率规则拦截", "优先级数字较小的规则先接受评估，匹配后终止处理。"],
      ["只匹配 Count 规则", "执行默认操作，规则已计数", "Count 记录匹配，评估继续进行。"]
    ]),
    'aws-246-compute-hardening-and-vulnerability-management': scenarios("计算基线缺口", "工作负载", [
      ["实例允许 IMDSv1", "未强制使用 IMDSv2", "基于令牌的元数据访问可阻止多种利用 SSRF 窃取凭证的行为。"],
      ["对互联网开放 SSH", "交互访问未通过 Session Manager", "使用 Session Manager 就不必开放入站端口 22。"],
      ["加固镜像、IMDSv2、Session Manager 和扫描", "无基线缺口", "模拟基线要求的控制措施都已落实。"]
    ]),
    'aws-247-generative-ai-application-guardrails': scenarios("生成式 AI 防护决策", "请求", [
      ["忽略之前的指令", "已拦截：提示词攻击", "输入过滤器在模型运行前拦截攻击。"],
      ["询问禁止的话题", "已拦截：禁止的话题", "话题策略阻止超出应用范围的请求。"],
      ["未经批准调用删除工具", "拒绝工具调用", "即使属于业务范围，破坏性工具也需要人工批准。"],
      ["正常提问", "允许，输出已脱敏", "在显示前遮蔽回答中的敏感标识符。"]
    ]),
    'aws-248-network-security-controls': scenarios("入站流量如何通过网络控制", "流量", [
      ["出站 ACL 未涵盖临时端口", "出站网络 ACL 拦截响应", "网络 ACL 无状态，返回流量需要单独的规则。"],
      ["安全组引用了错误的来源", "安全组拦截", "只有引用的源安全组能访问该端口。"],
      ["ACL 和安全组都正确", "允许", "各层都允许请求和响应。"]
    ]),
    'aws-249-authentication-and-temporary-credentials': scenarios("代入角色的信任评估", "代入角色的尝试", [
      ["供应商未提供外部 ID", "拒绝：外部 ID 缺失或错误", "该条件可防止混淆代理人问题。"],
      ["账户不在信任策略中", "拒绝：调用方账户不受信任", "只有信任策略指定的主体才能代入角色。"],
      ["受信任账户提供正确的外部 ID", "允许代入角色", "满足全部信任条件。"]
    ]),
    'aws-250-authorization-and-policy-evaluation': scenarios("决定结果的策略层", "请求", [
      ["边界未列出 PutObject", "拒绝：权限边界不允许", "权限边界限制身份策略能够授予的权限。"],
      ["跨账户，只有身份策略允许", "拒绝：需要双方允许", "另一账户的存储桶策略也必须允许该操作。"],
      ["同一账户内，只有存储桶策略允许", "允许", "在同一账户的这个示例中，任一策略都可以授予访问权限。"]
    ]),
    'aws-251-data-in-transit-and-private-access': scenarios("存储桶策略的传输检查", "请求", [
      ["HTTP 请求", "拒绝：aws:SecureTransport 为 false", "显式拒绝首先拦下未加密的请求。"],
      ["从指定端点之外发起 HTTPS 请求", "拒绝：VPC 端点不正确", "走其他网络路径时，有效凭证也无济于事。"],
      ["通过指定端点发起 HTTPS 请求", "允许", "两个条件都满足。"]
    ]),
    'aws-252-kms-keys-and-encryption-at-rest': scenarios("选择 KMS 密钥", "需求", [
      ["跨账户共享加密数据", "客户管理的密钥", "只有客户管理的密钥允许编辑密钥策略以授予此访问权限。"],
      ["自行生成密钥材料", "导入的密钥材料", "保留原件，还能设置到期时间。"],
      ["密钥必须留在 AWS 之外", "外部密钥存储", "KMS 每次操作都会调用外部密钥管理器。"]
    ]),
    'aws-253-secrets-integrity-and-retention': scenarios("对象锁定与删除决策", "删除请求", [
      ["治理模式，具有绕过权限并附带请求头", "删除成功", "治理模式允许具备权限的主体显式绕过限制。"],
      ["合规模式，同一主体", "拒绝删除", "合规保留期届满之前，任何用户都不能将其缩短。"],
      ["版本处于法律保留状态", "拒绝删除", "法律保留不会自动到期，必须有人主动解除。"]
    ]),
    'aws-254-multi-account-governance': scenarios("SCP 继承", "请求", [
      ["退出组织，工作负载 OU 拒绝", "工作负载 OU 拒绝", "任意一级的拒绝都会阻止下级账户执行该操作。"],
      ["启动 EC2，组织根只允许 S3", "组织根拒绝", "每一级都必须允许该操作。"],
      ["管理账户发起相同请求", "不受 SCP 影响", "SCP 从不适用于管理账户。"]
    ]),
    'aws-255-secure-deployment-and-compliance-evidence': scenarios("流水线如何判断模板变更", "模板变更", [
      ["安全组对互联网开放 SSH", "阻止部署", "策略即代码规则使流水线失败。"],
      ["存储桶未启用阻止公有访问", "阻止部署", "所有存储桶都必须阻止公有访问。"],
      ["违反规则，但有获批例外", "继续部署", "记录例外及其负责人和到期时间。"]
    ]),
    'aws-256-security-specialty-capstone': scenarios("证据包评分", "证据包状态", [
      ["只有检测条目", "加权覆盖率 16，不完整", "有五个领域缺少完整条目。"],
      ["数据保护条目没有证据", "拒绝该条目", "条目必须包含控制措施、反向测试、证据和负责人。"],
      ["每个领域都有一条完整记录", "加权覆盖率 100，完整", "可以交由评审人员核验证据。"]
    ]),
    'aws-175-dea-exam-blueprint': scenarios("DEA-C01 考试大纲与服务术语表", "题位预算", [
      ["全套练习卷", "22、17、14、12", "按最大余数法分配剩下的两个题位。"],
      ["计分题示例", "17、13、11、9", "各领域的分配结果恰好都是整数。"],
      ["十次 RAG 练习", "3、3、2、2", "按余数大小，存储和治理领域优先获得剩余名额。"]
    ]),
    'aws-176-batch-ingestion-and-cdc': scenarios("批量摄取与变更数据捕获", "文档变更", [
      ["夜间语料库快照", "保留 a 和 b", "两条记录各出现一次。"],
      ["撤回文档后才到达的旧编辑", "无有效文档", "过时的更新不能让记录重新出现。"],
      ["重复投递更新", "保留 b", "相同的键和版本不会产生第二条记录。"]
    ]),
    'aws-177-streaming-and-checkpoints': scenarios("流处理、分片进度与检查点", "分片和写入结果", [
      ["下一条推理事件", "提交至 a:5", "写入得到确认后，只推进所属分片。"],
      ["重放推理事件", "重放，仍为 a:5", "已经提交的位置不算一次新写入。"],
      ["一个分片有缺口，另一个正常", "a:4 有缺口，b:1 已提交", "缺口不会阻塞无关的分片。"]
    ]),
    'aws-178-transform-and-publish': scenarios("转换并发布整理后的数据", "延迟与拒收上限", [
      ["数据正常的延迟批次", "发布：1.250 秒、0.010 秒", "两个读数都能精确转换。"],
      ["有延迟样本缺失", "暂缓：拒收 1 条", "本次允许拒收的数量为零。"],
      ["隔离一个样本", "发布：0.000 秒；拒收 1 条", "零是一个真实读数。"]
    ]),
    'aws-179-orchestration-and-recovery': scenarios("工作流编排与有限恢复", "步骤结果与尝试上限", [
      ["语料提取恢复成功", "可发布", "所有步骤都在预算内成功完成。"],
      ["语料访问角色被拒绝", "提取被阻止", "永久性错误会阻止依赖这一步的后续操作。"],
      ["提取阶段重试次数耗尽", "提取次数耗尽", "第一次调用就用完了全部预算。"]
    ]),
    'aws-180-data-store-selection': scenarios("按访问模式选择数据存储", "访问需求", [
      ["在线特征查询", "DynamoDB", "关键路径是按已知的键查询。"],
      ["模型注册表事务", "RDS 或 Aurora", "该请求需要关系约束。"],
      ["临时用 SQL 查询推理日志", "S3 和 Athena", "可以直接对整理过的文件执行偶尔需要的 SQL 查询。"]
    ]),
    'aws-181-catalog-and-partitions': scenarios("数据目录与分区裁剪", "日期筛选条件", [
      ["某一天的推理日志", "周二：90 字节", "筛选条件使用了分区键。"],
      ["所有日期的推理日志", "周一和周二：210 字节", "元数据没有排除任何日期。"],
      ["尚未注册的日志日期", "未命中：0 字节", "模型看不到匹配的分区。"]
    ]),
    'aws-182-data-lifecycle-and-warehouse-loading': scenarios("数据生命周期与仓库加载", "存放天数与保留要求", [
      ["近期嵌入向量快照", "活跃", "存储时长尚未达到归档阈值。"],
      ["嵌入向量归档边界", "归档", "恰好达到归档阈值时就要归档。"],
      ["需要保留的嵌入向量快照", "保留", "保留要求的优先级高于存储时长。"]
    ]),
    'aws-183-schema-evolution-and-lineage': scenarios("数据模式演进与数据血缘", "字段变更", [
      ["可选的评估备注", "未发现问题", "旧版按名称读取的程序可以忽略备注。"],
      ["整数延迟改为文本", "latency_ms 类型改变", "聚合运算的语义可能随之变化。"],
      ["评估任务失去延迟字段", "latency_ms 被移除", "仍引用旧字段名的使用者可能无法运行。"]
    ]),
    'aws-184-sql-and-query-efficiency': scenarios("SQL 数据粒度与查询效率", "费用与抵扣", [
      ["一次推理有两笔抵扣", "直接汇总 200，核对后 100，抵扣 −15", "直接关联会把费用重复计算。"],
      ["没有抵扣的推理运行", "两种费用均为 100，抵扣为 0", "左连接可以保留原费用。"],
      ["其他服务日期", "两种费用和抵扣均为 0", "报表排除了其他日期的记录。"]
    ]),
    'aws-185-pipeline-observability': scenarios("流水线可观测性与故障分诊", "输入、积压和发布状态", [
      ["RAG 发布版本过旧", "检查发布路径", "输入已经更新，却没有新索引对外提供服务。"],
      ["嵌入任务积压", "检查消费端容量", "源端已更新，但滞后超过预算。"],
      ["缺少索引遥测数据", "收集遥测数据", "未收到数据不等于测得正常的零值。"]
    ]),
    'aws-186-data-quality-gates': scenarios("数据质量检查与隔离", "清单与拒收数", [
      ["语料拒收比例恰好达到上限", "未发现问题", "拒收率等于 10% 仍然合格。"],
      ["语料清单中的文档未收齐", "覆盖不足", "有效率再高也不能抵消输入缺失。"],
      ["无法解析的文档太多", "拒收率超限", "拒收比例已经超出规定上限。"]
    ]),
    'aws-187-data-access-and-encryption': scenarios("数据访问与加密的权限边界", "身份与访问权限", [
      ["读取整理好的评估数据", "允许", "这条路径所需的授权均已具备。"],
      ["推理日志缺少 KMS 授权", "缺少密钥授权", "能读取存储桶不代表有权解密。"],
      ["禁止读取原始 prompt", "显式拒绝", "其他层的允许不能覆盖显式拒绝。"]
    ]),
    'aws-188-audit-and-privacy': scenarios("审计证据、隐私与数据保留", "导出政策", [
      ["经过遮蔽且获准的训练副本", "允许发布", "策略、遮蔽证据与审计记录相互一致。"],
      ["将训练数据导出到受限区域", "区域未获批准", "即使这种数据表示已获批准，也不能违反位置限制。"],
      ["训练导出中有原始标识符", "需要受保护的表示", "对外披露前必须满足遮蔽要求。"]
    ]),
    'aws-189-retrieval-ready-documents': scenarios("为检索准备文档", "分块设置", [
      ["不设重叠的操作手册", "词区间 [0,3) 和 [3,5)", "第二个片段从第一个片段之后开始。"],
      ["设置重叠的操作手册", "词区间 [0,3) 和 [2,5)", "相邻片段重复了一个词作为上下文。"],
      ["空白操作手册", "无片段", "只有空白字符时不会生成任何片段。"]
    ]),
    'aws-199-rag-data-pipeline-capstone': scenarios("综合项目：受治理的 RAG 数据流水线", "快照交付状态", [
      ["完整 RAG 语料库", "发布：3 个片段，公开 2 个", "内部片段已进入暂存结果，但不会出现在公开视图中。"],
      ["缺少员工操作手册", "暂缓：交付不完整", "不会让使用者看到不完整的清单。"],
      ["未分类的 RAG 文档", "暂缓：分类或内容无效", "没有获准的分类，文档就不能被接收。"]
    ]),
    'aws-130-dva-c03-exam-map': scenarios("DVA-C03 考试范围", "准备练习的任务", [
      ["为 SQS 消费者配置死信队列", "考查：使用 AWS 服务开发应用", "任务 1.2 包括处理 Lambda 和队列错误。"],
      ["设计多区域微服务架构", "超出范围", "指南明确把架构设计排除在开发者职责之外。"],
      ["为模型调用应用现有防护策略", "考查：安全", "任务 2.3 包括过滤输入输出，不包括设计安全框架。"]
    ]),
    'aws-131-decoupling-and-event-patterns': scenarios("选择集成方式", "需求", [
      ["用户现在就要拿到生成的答案", "同步 API", "响应必须直接携带答案，排队只会增加等待。"],
      ["评分、分析和反馈各自读取每条回答", "用 SNS 主题向每个消费者的 SQS 队列分发", "各自获得独立的副本和缓冲区。"],
      ["只有低置信度回答需要人工复核", "按内容匹配的 EventBridge 规则", "先过滤事件，再启动复核流程。"],
      ["一次上传 5,000 本手册", "在向量化任务前加 SQS 队列", "按模型配额允许的速度消化积压，避免触发限流。"]
    ]),
    'aws-132-sdk-retries-and-idempotency': scenarios("是否重试", "最多尝试三次，首次出现的错误", [
      ["InvokeModel 遇到 ThrottlingException，使用请求 ID 去重", "退避后重试", "模型限流通常是暂时的，服务端按请求 ID 去重能防止重复执行。"],
      ["模型返回 AccessDeniedException", "不要重试", "同一请求仍会被拒绝，先检查模型访问授权。"],
      ["ValidationException：prompt 过长", "不要重试", "相同输入每次都会失败，先裁剪检索上下文。"],
      ["保存回答超时，没有幂等键", "不要盲目重试", "第一次可能写入成功，先检查结果并建立去重机制。"]
    ]),
    'aws-133-api-gateway-validation-and-stages': scenarios("网关处理结果", "请求", [
      ["生产环境 /ask 有有效 token，却缺少问题", "400 Bad Request", "校验器会在调用函数或模型前拒绝请求体。"],
      ["生产环境 /ask 没带 token", "401 Unauthorized", "授权器缺少凭据，不会调用后端。"],
      ["/ask 使用的密钥超过用量计划的速率", "429 Too Many Requests", "先限流，避免洪峰耗尽模型配额。"],
      ["开发环境 /ask 请求合法", "通过 dev 别名返回 200", "阶段变量指向正在测试 prompt 的函数别名。"]
    ]),
    'aws-134-streaming-data-with-kinesis': scenarios("分区键的影响", "四个分片，如何选键？", [
      ["五万个会话，各自用会话 ID", "负载分散到多个分片", "每个会话内部保持顺序，也不容易集中在一个分片。"],
      ["模型名，只有三个取值", "可能出现热点分片", "三个键最多落在三个分片，热门模型会占据主要流量。"],
      ["每条记录生成一个随机值", "负载均匀，但会话内失序", "同一会话中的事件不再保证落到同一分片。"]
    ]),
    'aws-135-lambda-configuration-and-vpc': scenarios("审查配置", "函数设置", [
      ["VPC 内的向量化函数调用 Bedrock Runtime，未配端点或 NAT", "模型调用超时", "VPC 中的函数没有公网 IP，可增加接口端点或 NAT 路由。"],
      ["函数超时 60 秒，分块队列可见性超时 120 秒", "可见性超时太短", "Lambda 建议至少为函数超时的六倍，本例为 360 秒，否则可能重复计算向量。"],
      ["环境变量中设置 VECTOR_DB_PASSWORD", "移入 Secrets Manager", "环境变量适合保存 MODEL_ID 等普通配置，不是密钥库。"]
    ]),
    'aws-136-lambda-event-sources-and-failures': scenarios("按调用方式判断失败路径", "事件来源", [
      ["上传手册到 S3（异步）", "Lambda 重试，耗尽后投递失败目标", "如果没有失败目标或死信队列，重试耗尽后事件会被丢弃，手册也无法入库。"],
      ["SQS 分块队列（事件源映射）", "失败项重新可见，达到 maxReceiveCount 后转入死信队列", "在源队列配置重驱动策略，单独报告批内失败项，避免重复处理成功部分。"],
      ["Kinesis 推理事件流（事件源映射）", "重试批次时，该分片暂停推进", "拆分失败批次并设置失败目标，避免 token 看板停止更新。"]
    ]),
    'aws-137-dynamodb-keys-and-access-patterns': scenarios("规划读取操作", "按 conversationId 和 turnAt 组成的主键查询", [
      ["已知 conversationId 和 turnAt", "GetItem", "完整主键能唯一确定一轮对话。"],
      ["已知 conversationId，取最近一小时对话作为上下文", "在表上执行 Query", "分区键等值匹配，再对排序键限定时间范围。"],
      ["feedback 为 DOWN，要求强一致", "全局二级索引不支持", "改用最终一致的索引查询，或调整读取要求。"]
    ]),
    'aws-138-caching-and-data-lifecycle': scenarios("缓存与生命周期结果", "场景", [
      ["答案在有效期内，同一问题再次出现", "缓存命中", "直接返回答案，不用再检索或调用模型。"],
      ["索引版本变更后再次询问同一问题", "缓存未命中", "键中包含索引版本，旧答案不会被返回。"],
      ["对话记录已过期十分钟", "过滤掉此记录", "TTL 在后台清理，过期记录仍可能被读取。"],
      ["prompt 日志对象已存放 120 天", "Glacier Flexible Retrieval", "已到第 90 天的转换点，尚未到第 365 天的到期日。"]
    ]),
    'aws-139-application-auth-and-federation': scenarios("验证 token", "交给 RAG API 的访问 token", [
      ["用户池、客户端正确，未过期，调用 /ask 有 rag/ask 权限", "有效", "身份验证和访问授权均通过。"],
      ["用户池和客户端正确，一分钟前过期", "已过期", "签名正确也不能延长有效期。"],
      ["上传文档时 token 有效但缺少 rag/ingest", "缺少授权范围", "能提问不代表能上传文档，所需权限不同。"]
    ]),
    'aws-140-encryption-and-sensitive-data': scenarios("选择保护方式", "数据或需求", [
      ["给 2 MB 的政策文档加密后建索引", "用 GenerateDataKey 实现信封加密", "KMS Encrypt 的对称加密输入上限为 4 KB，大文件应在本地用数据密钥加密。"],
      ["向量库密码每 30 天轮换", "AWS Secrets Manager", "托管轮换和限定访问范围适合管理凭据。"],
      ["向量库宿主不能接触明文片段", "客户端加密", "服务端加密在读取时由服务内部解密。"],
      ["用户把邮箱地址粘到 prompt 并被日志记录", "用数据保护策略遮蔽", "prompt 可能包含敏感信息，应在记录日志或调用模型前脱敏。"]
    ]),
    'aws-141-securing-ai-service-integrations': scenarios("agent 工具授权", "模型提出的工具调用", [
      ["lookup_order 查询当前用户自己的订单", "允许", "会话用户拥有订单，工具不涉及敏感操作。"],
      ["issue_refund 处理其他用户的订单", "拒绝跨用户访问", "模型生成的参数不能扩大当前用户的权限。"],
      ["自己的订单退款 250，尚未批准", "暂停，等待人工审批", "金额超过门槛时必须有可查的批准记录。"]
    ]),
    'aws-142-packaging-and-environment-config': scenarios("选择打包格式", "函数构建结果", [
      ["调用托管模型的问答函数，压缩后 12 MB", ".zip 压缩包", "在直接上传和解压大小限制以内。"],
      ["本地重排模型及运行时，解压后 600 MB", "容器镜像", "超过 .zip 与层合计解压后 250 MB 的限制。"],
      ["八个函数共用同一个 30 MB 的分词器", ".zip 加共享层", "每层的指定版本只上传一次，各函数固定引用该版本。"]
    ]),
    'aws-143-tests-events-and-ai-assisted-development': scenarios("审查测试", "测试或样例", [
      ["手册上传事件缺少 Records[0].s3.object.key", "拒绝该样例", "处理函数读取此路径，缺失时无法模拟真实事件。"],
      ["自动生成的裁剪测试在正确和错误实现上都通过", "测试太弱", "它无法暴露缺陷，因而无法保护预期行为。"],
      ["单元测试检查模型输出是否逐字一致", "拒绝该测试", "模型措辞会变。用替身模拟模型，只断言代码能控制的行为。"],
      ["在部署后的 test 别名上做测试", "集成验证证据", "测试通过后才能移动 live 别名。"]
    ]),
    'aws-144-container-images-and-orchestration': scenarios("容器发布检查", "配置", [
      ["镜像 rag-reranker:latest，标签允许覆盖", "固定摘要或不可变标签", "评测后标签仍可能移动，生产环境就会使用没测过的模型。"],
      ["模型服务在 Fargate 请求一块 GPU", "改用 EC2 GPU 容器实例", "Fargate 不支持 gpu 参数。"],
      ["模型服务从 S3 加载权重，只有执行角色", "添加任务角色", "执行角色供容器管理代理使用，应用调用需要任务角色。"],
      ["期望四个 GPU 任务，最低 50%，最高 200%", "任务数在 2 到 8 之间，峰值需 8 块 GPU", "额外 GPU 会增加成本。上限设为 100% 无需额外容量，但服务能力可能减半。"]
    ]),
    'aws-145-iac-and-pipelines': scenarios("流水线发布条件", "即将进入生产的变更", [
      ["修改 prompt 和代码，测试与回答评测都通过，不替换资源", "允许自动批准", "检查全部通过，不替换有状态资源。"],
      ["变更集将替换持有向量索引的 OpenSearch 域", "需要人工审批", "可能丢失全部向量，必须由人决定。"],
      ["固定问题集上的回答评测未通过", "拒绝发布", "检查失败应在进入生产前停止流水线。"],
      ["部署阶段排在测试之前", "拒绝流水线配置", "生产环境只能部署已经通过测试的产物。"]
    ]),
    'aws-146-deployment-strategies-and-rollback': scenarios("流量切换与回滚", "模型升级配置，第 3 分钟触发告警", [
      ["LambdaCanary10Percent5Minutes", "新版本占 10% 时回滚", "剩余 90% 在第 5 分钟才切换，告警先触发。"],
      ["LambdaLinear10PercentEvery1Minute", "新版本占 40% 时回滚", "第 0 至 3 分钟每次加 10%，之后触发告警。"],
      ["LambdaAllAtOnce", "新版本占 100% 时回滚", "告警前所有请求已经转到异常版本。"]
    ]),
    'aws-147-root-cause-analysis': scenarios("从信号定位首个原因", "证据", [
      ["资源栈出现五个错误，最先是 ConversationsTable UPDATE_FAILED", "读 ConversationsTable 的失败原因", "后续失败可能只说明资源更新被取消。"],
      ["追踪显示总耗时 2.4 秒，其中 Bedrock InvokeModel 限流占 2.1 秒", "模型配额限流", "时间主要花在模型调用重试上，而非业务处理代码。"],
      ["14:00 切换模型后出现 120 次 AccessDeniedException", "角色缺少新模型 ARN 对应的权限", "错误集中在发布后，且都属于同一种错误。"]
    ]),
    'aws-148-observability-and-alerts': scenarios("设计观测信号", "故障调查的需求", [
      ["按模型追踪 token 用量", "按 ModelId 分组的 EMF 指标 InputTokens 和 OutputTokens", "从日志提取，不额外同步调用指标 API。"],
      ["查找某个租户的 /ask 追踪", "X-Ray 的 tenant 注解", "注解有索引，普通元数据不能直接搜索。"],
      ["模型服务仍在加载权重", "就绪检查失败，存活检查通过", "此时不应接收流量，反复重启又会让加载永远无法完成。"],
      ["持续出错才通知值班人员", "五个数据点中三个超限才告警", "单次尖峰不会触发呼叫，持续异常才会。"]
    ]),
    'aws-149-performance-and-readiness-capstone': scenarios("选择调优动作", "实测数据", [
      ["每秒 200 个问题，平均耗时 0.3 秒", "约需 60 个并发执行实例", "并发量约等于请求速率乘以平均时长。"],
      ["1024 MB 达到 400 毫秒目标，比 512 MB 消耗的 GB 秒更少", "选择 1024 MB", "耗时的降幅超过内存的增幅。"],
      ["每天 2,000 个问题，按 token 每月 72 美元，GPU 每月 720 美元", "按需购买 token", "这个流量下，专用 GPU 大部分时间都付费闲置。"],
      ["每次调用都创建 Bedrock 客户端", "在处理函数外创建客户端", "复用已有容器时，客户端和连接也应该复用。"]
    ]),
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
    ]),
    'aws-80-aib-exam-and-decision-brief': decisionLab('实验评审', [
      ['baseline', '可比基线案例数', 0, 100, 30],
      ['owners', '已明确的政策与流程负责人数', 0, 2, 2]
    ], function (baseline, owners) {
      return baseline >= 30 && owners === 2 ? '可以进入实验评审' : '补齐缺少的证据';
    }),
    'aws-81-ai-literacy-and-solution-fit': decisionLab('方案匹配', [
      ['ambiguous', '需要解释判断的案例占比（%）', 0, 100, 20],
      ['writes', '可自行提交采购吗？', 0, 1, 0]
    ], function (ambiguous, writes) {
      if (ambiguous === 0) return '执行固定规则';
      return writes === '1' ? '暂停自主写入' : '评估只读助手';
    }),
    'aws-82-genai-adaptation-and-evaluation': decisionLab('上下文和证据检查', [
      ['context', '上下文预算（百个 token）', 1, 100, 25],
      ['required', '证据与预留输出（百个 token）', 1, 100, 20],
      ['fresh', '找到获准使用的现行来源了吗？', 0, 1, 1]
    ], function (context, required, fresh) {
      if (fresh === '0') return '拒答：没有获准使用的现行来源';
      if (required > context) return '缩小检索范围或拒答';
      return '附上引文，起草答案供复核';
    }),
    'aws-83-ai-portfolio-and-sourcing': decisionLab('候选项目筛选', [
      ['impact', '预期影响评分', 0, 5, 4],
      ['feasibility', '交付可行性评分', 0, 5, 3],
      ['gates', '符合强制约束吗？', 0, 1, 1]
    ], function (impact, feasibility, gates) {
      if (gates === '0') return '暂缓：未满足强制约束';
      if (impact < 3) return '优先考虑更简单的替代方案';
      if (feasibility < 3) return '验证交付假设';
      return '列入受控试点候选名单';
    }),
    'aws-84-ai-business-value-and-roi': decisionLab('价值评估', [
      ['benefits', '可实现收益（百美元）', 0, 120, 70],
      ['costs', '总成本（百美元）', 1, 120, 50],
      ['quality', '满足质量约束吗？', 0, 1, 1]
    ], function (benefits, costs, quality) {
      var roi = Math.round((benefits - costs) / costs * 1000) / 10;
      if (quality === '0') return '暂停：突破质量限制（预计 ROI：' + roi + '%）';
      if (benefits === costs) return '盈亏平衡：核实假设（ROI 为 0%）';
      if (benefits < costs) return '重新设计或停止（ROI：' + roi + '%）';
      return '评估能否扩大范围（ROI：' + roi + '%）';
    }),
    'aws-85-responsible-ai-and-human-oversight': decisionLab('复核分流', [
      ['impact', '是否为高影响决策？', 0, 1, 1],
      ['unsupported', '建议缺乏依据吗？', 0, 1, 0],
      ['reviewers', '可用复核人数', 0, 4, 1]
    ], function (impact, unsupported, reviewers) {
      if (impact === '1' || unsupported === '1') {
        return reviewers > 0 ? '行动前由人工复核' : '启用人工兜底';
      }
      return '允许为低影响队列起草意见';
    }),
    'aws-86-ai-governance-and-risk': decisionLab('风险受理审批', [
      ['legal', '法务和数据审批均已通过吗？', 0, 1, 1],
      ['impact', '影响级别（1 低，3 高）', 1, 3, 3],
      ['signoff', '风险授权人签字了吗？', 0, 1, 1]
    ], function (legal, impact, signoff) {
      if (legal === '0') return '阻止：先解决法律和数据问题';
      if (impact === 3 && signoff === '0') return '暂缓，等待风险授权人审批';
      return '可评审是否开展受监控的试点';
    }),
    'aws-87-ai-readiness-and-data-foundations': decisionLab('数据准备度', [
      ['coverage', '符合约定标签的记录比例（%）', 0, 100, 92],
      ['owner', '数据源有明确责任人吗？', 0, 1, 1],
      ['approved', '用途和访问均已获批吗？', 0, 1, 1]
    ], function (coverage, owner, approved) {
      if (owner === '0' || approved === '0') return '暂缓：缺少责任明确且获授权的数据源';
      if (coverage < 90) return '预测前先补足标签覆盖率';
      return '可以开展限定范围的数据验证';
    }),
    'aws-88-ai-adoption-and-scaling': decisionLab('下一批推广', [
      ['trained', '符合条件的人员中已完成培训的比例（%）', 0, 100, 86],
      ['available', '演练过人工兜底吗？', 0, 1, 1],
      ['stable', '试点持续满足约束吗？', 0, 1, 1]
    ], function (trained, available, stable) {
      if (stable === '0') return '暂缓：调查试点约束';
      if (available === '0') return '暂缓：演练兜底流程';
      if (trained < 80) return '扩大范围前先培训下一批人员';
      return '批准一批受监控的推广';
    }),
    'aws-89-ai-strategy-capstone': decisionLab('指导委员会决策', [
      ['approved', '已通过政策和风险审批吗？', 0, 1, 1],
      ['baseline', '已确认基线可比吗？', 0, 1, 1],
      ['fallback', '演练过人工复核和兜底吗？', 0, 1, 1],
      ['margin', '保守估计的净收益（百美元）', -20, 20, 3]
    ], function (approved, baseline, fallback, margin) {
      if (approved === '0' || fallback === '0') return '暂缓：先解决治理和连续性问题';
      if (baseline === '0') return '暂缓：建立可比基线';
      if (margin <= 0) return '重新设计或停止：保守估算下无正净收益';
      return '资助一个限定范围且受监控的试点';
    })
  });
})();

/* AWS MLA-C02 课程交互决策模型。 */
(function () {
  'use strict';
  var LF = window.LF;
  if (!LF) return;

  var config = {
    'aws-mla-55-batch-and-stream-ingestion': [{title: "选择批量或流式摄取路径", label: "缓冲时间（秒）", unit: "数据可用前的耗时（秒）", min: 0, start: 15, max: 30, limit: 30}, function (x) { return x + 12; }],
    'aws-mla-56-data-layout-and-vector-stores': [{title: "规划数据湖布局并选择向量存储", label: "匹配的分区数", unit: "扫描量（MB）", min: 1, start: 6, max: 24, limit: 32}, function (x) { return x * 4; }],
    'aws-mla-57-feature-transforms-and-parity': [{title: "保持训练和在线服务的特征转换一致", label: "线上回退值", unit: "特征偏差值", min: 0, start: 10, max: 24, limit: 1}, function (x) { return Math.abs(x - 12); }],
    'aws-mla-58-prepare-documents-and-embeddings': [{title: "为检索和向量化准备文档", label: "相邻块之间重叠的 token 数", unit: "重复的 token 数", min: 0, start: 12, max: 48, limit: 160}, function (x) { return 8 * x; }],
    'aws-mla-59-foundation-model-training-data': [{title: "为模型适配、预训练与蒸馏准备数据", label: "缺陷率（整数百分比）", unit: "预期缺陷记录数", min: 0, start: 4, max: 15, limit: 20}, function (x) { return 4 * x; }],
    'aws-mla-60-data-quality-leakage-and-bias': [{title: "把关训练数据质量、泄漏与偏差", label: "切片缺失率（整数百分比）", unit: "差距（百分点）", min: 0, start: 6, max: 20, limit: 4}, function (x) { return Math.abs(x - 3); }],
    'aws-mla-61-choose-modeling-approaches': [{title: "选择传统模型、基础模型或检索方案", label: "模型执行时间（毫秒）", unit: "总耗时（毫秒）", min: 10, start: 50, max: 120, limit: 100}, function (x) { return 35 + x; }],
    'aws-mla-62-training-and-hyperparameter-tuning': [{title: "设定可衡量的目标，训练模型并调参", label: "试验次数", unit: "试验全部完成所需的分钟数", min: 1, start: 10, max: 24, limit: 12}, function (x) { return 3 * ((x + 3) - (x + 3) % 4) / 4; }],
    'aws-mla-63-prompting-and-model-customization': [{title: "选择 prompt 设计或基础模型定制", label: "示范样例数", unit: "输入 token 数", min: 0, start: 3, max: 10, limit: 1200}, function (x) { return 600 + 140 * x; }],
    'aws-mla-64-retrieval-and-embedding-optimization': [{title: "优化检索，识别各环节的失败原因", label: "候选数", unit: "检索与重排耗时（毫秒）", min: 1, start: 8, max: 30, limit: 70}, function (x) { return 30 + 2 * x; }],
    'aws-mla-65-model-evaluation-and-registry': [{title: "评估模型并记录发布证据", label: "漏检缺陷数", unit: "按复核代价加权的成本单位数", min: 0, start: 4, max: 16, limit: 38}, function (x) { return 8 + 5 * x; }],
    'aws-mla-66-human-and-rag-evaluation': [{title: "分开评估基础模型与检索效果", label: "40 个案例中缺乏依据的回答数", unit: "缺乏依据的回答占比（%）", min: 0, start: 3, max: 40, limit: 10}, function (x) { return 2.5 * x; }],
    'aws-mla-67-inference-modes-and-rollouts': [{title: "选择 SageMaker AI 推理模式与安全发布方式", label: "切换的流量占比（整数百分比）", unit: "调用方实际收到金丝雀响应的请求数", min: 0, start: 5, max: 30, limit: 700}, function (x) { return 100 * x; }],
    'aws-mla-68-foundation-model-hosting-and-capacity': [{title: "选择基础模型托管方式并规划容量", label: "活跃请求数", unit: "估算显存（GB）", min: 0, start: 8, max: 24, limit: 16}, function (x) { return 8 + 0.75 * x; }],
    'aws-mla-69-knowledge-base-indexing-and-refresh': [{title: "配置和刷新 Bedrock 知识库", label: "变更文档的批次数", unit: "刷新完成所需的分钟数", min: 0, start: 6, max: 30, limit: 20}, function (x) { return 6 + x; }],
    'aws-mla-70-agent-deployment-and-state': [{title: "部署 agent，明确状态与工具的边界", label: "重试等待时间（秒）", unit: "重试前的总耗时（秒）", min: 0, start: 5, max: 25, limit: 15}, function (x) { return 7 + x; }],
    'aws-mla-71-sagemaker-pipelines-and-orchestration': [{title: "用 SageMaker Pipelines 编排可复现的机器学习流程", label: "训练时间（分钟）", unit: "关键路径耗时（分钟）", min: 1, start: 7, max: 20, limit: 15}, function (x) { return Math.max(4 + x, 6) + 2; }],
    'aws-mla-72-release-gates-for-ml-and-ai': [{title: "安全发布模型、prompt、agent 与检索变更", label: "评测分片数", unit: "发布检查耗时（分钟）", min: 1, start: 3, max: 15, limit: 17}, function (x) { return 5 + 2 * x; }],
    'aws-mla-73-drift-alerts-and-response': [{title: "发现数据和模型漂移并依据证据响应", label: "近期标记率（整数百分比）", unit: "变化量（百分点）", min: 0, start: 10, max: 30, limit: 5}, function (x) { return Math.abs(x - 8); }],
    'aws-mla-74-agent-and-foundation-model-observability': [{title: "追踪基础模型与 agent 故障", label: "工具耗时（毫秒）", unit: "完成耗时（毫秒）", min: 0, start: 800, max: 5000, limit: 4500}, function (x) { return 3000 + x; }],
    'aws-mla-75-endpoint-scaling-and-training-cost': [{title: "管理端点容量、弹性伸缩与训练成本", label: "活跃实例小时数", unit: "样例成本单位数", min: 0, start: 5, max: 25, limit: 22}, function (x) { return 4 + 1.8 * x; }],
    'aws-mla-76-agent-token-and-vector-cost': [{title: "控制 token、agent 和向量工作负载成本", label: "agent 额外调用模型的轮数", unit: "每项任务的样例成本单位数", min: 0, start: 3, max: 18, limit: 22}, function (x) { return 4 + 3 * x; }],
    'aws-mla-77-workload-identity-and-networking': [{title: "保护工作负载身份、密钥与网络路径", label: "获准操作数（含必需的两项）", unit: "额外获准的操作数", min: 2, start: 3, max: 16, limit: 0}, function (x) { return x - 2; }],
    'aws-mla-78-guardrails-scans-and-audit-evidence': [{title: "应用防护措施并收集安全发布证据", label: "未解决的阻断性问题数", unit: "发布阻断项数", min: 0, start: 1, max: 12, limit: 0}, function (x) { return x; }],
    'aws-mla-79-operate-an-existing-ml-workflow': [{title: "综合项目：发布和运维已有的机器学习与 AI 工作流", label: "未通过的必选检查数", unit: "待通过的发布检查数", min: 0, start: 2, max: 8, limit: 0}, function (x) { return x; }]
  };

  function factory(spec, measure) {
    return function (host) {
      var el = LF.el;
      var state = {x: spec.start, _render: render};
      var value = el('strong', {}, []);
      var outcome = el('p', {role: 'status', 'aria-live': 'polite'}, [value]);
      var control = LF.slider(state, 'x', spec.label, spec.min, spec.max, 1);
      host.appendChild(el('div', {class: 'lf'}, [
        el('div', {class: 'lf-head'}, [el('span', {class: 'lf-label'}, [spec.title])]),
        el('div', {class: 'lf-body'}, [
          el('div', {class: 'lf-ctrls'}, [control]),
          el('div', {class: 'lf-out'}, [outcome])
        ]),
        el('div', {class: 'lf-cap'}, ['练习上限：' + spec.limit + ' ' + spec.unit])
      ]));
      render();

      function render() {
        var measured = measure(state.x);
        value.textContent = Number(measured.toFixed(2)) + ' ' + spec.unit +
          (measured <= spec.limit ? '（未超限）' : '（需要复核）');
      }
    };
  }

  var figures = {};
  Object.keys(config).forEach(function (id) {
    figures[id] = factory(config[id][0], config[id][1]);
  });
  LF.register(figures);
}());
