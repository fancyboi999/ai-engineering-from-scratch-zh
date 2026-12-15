# 延迟、成本、上下文缓存与发布控制

> 用上下文缓存、模型路由、token 预算、Cloud Monitoring 服务目标和自动回滚，控制线上成本与长尾延迟。

**类型：** 动手构建
**语言：** Python
**前置要求：** [回归测试、OpenTelemetry 追踪与 CI 门禁](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F33-regression-testing-and-trace-debugging)
**预计时间：** ~120 分钟

## 学习目标

- 用 Gemini 上下文缓存和分档模型路由降低处理 prompt 的延迟与 token 费用
- 为单次请求限制 token、轮次和工具调用次数，用熔断器阻止失控的循环
- 定义 Cloud Monitoring 服务等级目标（SLO）、预算消耗速率告警和租户费用标签
- 设计逐步放量的灰度发布，在延迟、错误率或成本飙升时自动回滚
- 检查生产策略是否可能导致费用失控或不安全的流量切换

## 问题背景

企业采购 agent 每轮都把一本 4 万 token 的政策手册重新发给模型。没有缓存，没限制 token 或轮次，账单还只打一个全局标签。上线不到 48 小时，一个陷入循环的子 agent 就用光了整月的 Gemini 预算，p95 延迟突破 12 秒，财务团队却不知道费用该算到哪个部门。

大规模运营 agent 系统是考试指南第 4.2 节的重点。它要求掌握**上下文缓存**、**强制 token 和轮次预算**、**Cloud Monitoring SLO 告警**、**费用归属**和**灰度回滚**。

## 核心概念

### 控制线上延迟和成本的四个办法

```mermaid
flowchart LR
    R["收到请求<br/>（tenant_id 标签）"] --> C["上下文缓存<br/>（共用的政策前缀）"]
    C --> M["分档模型路由<br/>（Flash 不足时转 Pro）"]
    M --> B["token 与轮次预算<br/>加熔断器"]
    B --> O["Cloud Monitoring SLO<br/>（p95、错误率、单次费用）"]
    O -->|超限| RB["自动回滚到<br/>上一版本"]
```

1. **上下文缓存**：在 Gemini Enterprise Agent Platform 上缓存稳定的大段前缀，如政策手册、长篇系统评分标准和固定参考目录。后续轮次不必反复处理全部输入，能降低 token 成本和首个 token 的等待时间。
2. **分档模型路由**：常规分类和抽取用快速的 Flash 或 SLM，只有需要综合复杂信息时才升级到 Gemini Pro 等前沿模型。
3. **单次请求的硬预算和熔断器**：限制 `max_turns`、`max_output_tokens` 与 `max_cost_usd_per_request`。依赖的 MCP 工具反复失败时触发熔断，停止继续调用。
4. **Cloud Monitoring 服务目标与成本归属**：每次模型和工具调用都打上 `tenant_id` 和 `agent_id` 标签。监控 p95 延迟与错误率，灰度版本违反服务目标时触发**自动回滚**。

## 交互实验

```figure
google-34-cost-rollout
```

保持「分级阈值」为 45，把「token 消耗激增」设为 60，将「金丝雀错误率差值」依次调到 20、50 和 80。两项都是练习中的风险分数，不是实际错误率。平均分依次为 40、55 和 70，比较放量、维持灰度和自动回滚三种建议。实际发布时，只要触发已约定的回滚条件就应执行，不要用另一项的低分抵消。

## 实践实验

为采购 agent 制定延迟、成本与发布策略。缓存静态手册，按任务选择模型档位，限制单次请求的 token 和美元费用，记录租户归属，配置 Cloud Monitoring 服务目标和灰度自动回滚。

## 交付产物

[`outputs/cost-rollout-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/34-latency-cost-and-rollout-controls/outputs/cost-rollout-policy.json) 声明缓存有效期、模型路由档位、单请求费用与轮次上限、Cloud Monitoring SLO 阈值、成本标签和灰度回滚触发条件。

## 验证

运行成本与发布策略校验器和单元测试：

```bash
cd certifications/google/lessons/34-latency-cost-and-rollout-controls
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

针对大型静态前缀关闭 `context_caching.enabled`，或移除 `auto_rollback`，确认校验器拒绝该策略。

## 综合项目关联

第 38 课把本课的 token 预算、Cloud Monitoring SLO 和灰度回滚阈值纳入上线准备评分表。

## 考试决策思路

- 频繁引用政策手册、数据结构或参考语料等稳定大段前缀时，用 **Gemini 上下文缓存**减少首个 token 等待时间（TTFT）和输入费用。
- 在运行时中间件里强制限制**单请求轮次、token 和费用**，不要靠 prompt 叫停循环。
- 向 **Cloud Monitoring 上报 SLO 指标**，包括 p95 延迟、错误率、单请求成本。用 `tenant_id` 和 `agent_id` 标签展示和分摊账单。
- 用**灰度发布**验证变更。延迟、错误率或费用消耗速率超限时**自动回滚**。

## 常见误区

### 每轮都重新发送没做缓存的大部头手册

每次都重新处理 4 万 token 的静态前缀，输入费用和请求延迟都会大幅上升。

### 只监控 HTTP 5xx，不看成本或延迟

陷入重试的 agent 可能耗时 25 秒、花掉平时 10 倍的 token，最后仍返回 HTTP 200。应明确监控 p95 延迟和单请求成本。

### 遗漏租户归属标签

没有 `tenant_id` 和 `agent_id`，平台团队就很难追溯哪项任务引起了配额或成本突增。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Context Caching | 前缀缓存 | 在 Gemini Enterprise Agent Platform 保存稳定的大段 prompt 前缀，降低重复输入费用和 TTFT |
| Circuit Breaker | 故障截断 | 依赖工具连续失败后自动断开调用，防止连锁重试的代码保护机制 |
| Cloud Monitoring SLO | 服务目标 | 可量化的可靠性、延迟或错误预算目标，支持在预算消耗过快时自动告警 |
| Cost Attribution | 费用打标签 | 给模型和工具调用附上 `tenant_id` 和 `agent_id`，方便对账与管理配额 |
| Auto Rollback | 自动回滚 | 灰度版本触发回滚条件时，自动发起切回上一稳定版的操作。流量调整需要时间 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 4.2 节）
- [Cloud Monitoring 服务等级目标](https://cloud.google.com/stackdriver/docs/solutions/slo-monitoring)
- 选读：`certifications/claude/lessons/26-production-observability-latency-and-cost`
