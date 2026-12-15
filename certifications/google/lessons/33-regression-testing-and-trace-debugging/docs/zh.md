# 回归测试、OpenTelemetry 追踪与 CI 门禁

> 在 Cloud Trace 中跟踪每次 prompt、工具调用与子 agent 执行，把生产故障变成长期保留的回归测试。

**类型：** 动手构建
**语言：** Python
**前置要求：** [agent 评估数据集、执行轨迹与评分标准](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F32-agent-evaluation-datasets-and-rubrics)
**预计时间：** ~120 分钟

## 学习目标

- 为 ADK agent、MCP 服务器和 A2A 交接记录 OpenTelemetry 跨度（span），接入 Cloud Trace 和 Cloud Logging
- 区分检索、prompt 与模型、工具与 MCP 契约、运行基础设施四层的回归
- 把线上故障简化成匿名测试案例，接入 Cloud Build 的 CI/CD 检查
- 导出追踪数据前脱敏，避免 prompt 和工具参数中的个人信息、密钥流入监控系统
- 检查追踪与回归流程中的 span 关联、个人信息脱敏、根因标记和 CI 阻断条件

## 问题背景

客服 agent 的问题解决率一夜之间下降了 12%。客服工程师只看到“出了点问题”，Cloud Logging 却只记录了网关返回的 HTTP 200。ADK 编排器、Agent Search 检索和 Cloud Run MCP 工具之间没有关联信息。缺少分布式追踪，团队花了两天怀疑 Gemini 模型，最后才发现是过期索引悄悄返回了空结果。

生产运维离不开**端到端的 OpenTelemetry 追踪与 Cloud Trace**、**分层定位故障**和**自动化 CI 回归检查**。

## 核心概念

### 关联端到端追踪，定位故障

Professional Agentic Architect 考试指南第 4.1 和 4.2 节强调**用 Cloud Trace 和 Cloud Logging 调试**、**在 CI/CD 里设置评测门槛**和**持续回归测试**：

```mermaid
flowchart LR
    U["请求<br/>（trace_id）"] --> A["ADK agent span<br/>（模型与 token）"]
    A --> R["检索 span<br/>（片段和时效）"]
    A --> M["MCP 工具 span<br/>（延迟与错误码）"]
    A --> P["A2A 协作方 span<br/>（任务状态）"]
    M --> L["Cloud Trace 与<br/>脱敏后的 Cloud Logging"]
    L --> T["匿名回归案例"]
    T --> CI["Cloud Build<br/>CI 评测关卡"]
```

故障发生后，用追踪信息判断哪一层出了问题：

1. **检索层**：没有返回片段、没有匹配的 ACL 权限，或 `updated_at` 时间戳过旧。
2. **模型与 prompt 层**：有效上下文已送达，模型却没按指令办事或选错工具。
3. **工具与 MCP 层**：参数结构不符合要求，或返回 `rate_limited`、`permission_denied`、`upstream_timeout` 等错误。
4. **运行基础设施层**：冷启动、内存耗尽导致进程被终止、VPC 出站超时，或 IAM 拒绝调用。

### 用 CI/CD 回归检查防止问题重现

每次严重生产故障都按固定流程处理：

- **记录 trace_id 和 span 属性**，包括延迟、token 数、工具名和错误类型。**导出前清理个人身份信息（PII）**。
- **构造匿名回归案例**，精确复现问题，但不复制真实客户的秘密信息。
- 每个 PR 都**在 Cloud Build 中运行单元测试、轨迹测试和 `adk eval`**。任何回归案例失败都禁止合并。

## 交互实验

```figure
google-33-trace-debug
```

沿着上方的分布式追踪和故障处理过程，观察如何关联 span、隔离问题，再把案例加入 CI 检查。

## 实践实验

为 ADK + MCP agent 编写可观测性与回归规格。用 OpenTelemetry 关联四层执行信息，向 Cloud Trace 和 Cloud Logging 导出前先脱敏，并让 Cloud Build 在回归测试失败时阻止合并。

## 交付产物

[`outputs/trace-regression-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/33-regression-testing-and-trace-debugging/outputs/trace-regression-policy.json) 声明 span 覆盖范围、MCP 与 A2A 间的追踪 ID 传递、个人信息脱敏规则、故障分层和 Cloud Build 阻断条件。

## 验证

运行追踪与回归策略校验器和单元测试：

```bash
cd certifications/google/lessons/33-regression-testing-and-trace-debugging
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

关闭 `redact_pii_before_export`，或把 `ci_gate.block_merge_on_regression` 设为 `false`，确认校验器能找出缺口。

## 综合项目关联

第 38 课会输出带关联 ID 的结构化 span，并在版本晋级前验证回归案例。

## 考试决策思路

- 在 ADK、Agent Search、Cloud Run MCP 工具和 A2A 协作方之间传递 **W3C `traceparent` / OpenTelemetry `trace_id`**，统一接入 **Cloud Trace**。
- 先看 span 属性，区分**检索失败**、**模型或 prompt 错误**、**工具故障**和**基础设施超时**，再决定是否修改 prompt。
- span 和日志进入 Cloud Trace 或 Cloud Logging 之前，由遥测导出器**清理个人信息和密钥**。
- 把生产故障变成**匿名回归测试**，在 **Cloud Build** 中设为强制检查。

## 常见误区

### 不看追踪就改系统 prompt

如果根因是检索返回空结果或 MCP 结构错误，反复调 prompt 只会浪费时间，还可能引入新问题。

### 记录未经脱敏的 prompt 和工具数据

把客户个人信息或 OAuth 认证头原样送入 Cloud Logging 会带来严重的合规风险。

### CI 评测只发提醒

临近发布时，非阻断警告很容易被忽略。安全与回归检查失败必须阻止合并或版本晋级。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| OpenTelemetry Span | 追踪片段 | 一次有起止时间的工作，如模型调用、检索或 MCP 工具调用，由共同的 `trace_id` 关联 |
| Cloud Trace | 追踪查看器 | Google Cloud 托管的分布式追踪服务，用于检查端到端延迟和 span 树 |
| Fault Localization | 根因分类 | 根据 span 数据区分检索、模型、工具和基础设施故障 |
| Regression Test | 故障回放 | 从线上缺陷提炼出的匿名测试，用来检查后续改动是否重新引入问题 |
| Cloud Build Gate | CI 检查 | 运行单元测试与 agent 评测的自动构建步骤，失败时阻止版本晋级 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 4.1、4.2 节）
- [Cloud Trace 文档](https://cloud.google.com/trace/docs)
- 选读：`certifications/claude/lessons/14-evals-testing-debugging-and-observability`
