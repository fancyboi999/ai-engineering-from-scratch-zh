# Agent2Agent（A2A）委派与发现

> 借助 Agent Card、A2A 任务生命周期和 Agent Registry，让不同团队、不同框架的自主 agent 协同工作。

**类型：** 动手构建
**语言：** Python
**前置要求：** [MCP 工具契约、模式与渐进式发现](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F25-mcp-tool-contracts)、[用 ADK 开发自定义 agent 与选择模型](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F26-adk-agent-development)
**预计时间：** ~125 分钟

## 学习目标

- 区分企业架构里 Agent2Agent（A2A）与模型上下文协议（MCP）的适用场景
- 设计声明能力、技能、身份验证方式和输入输出模态的 Agent Card
- 用 `submitted`、`working`、`input-required`、`completed` 和 `failed` 描述长任务和交互式委派
- 通过 Agent Registry 发现远程 agent，跨 agent 执行 Agent Identity 和 OAuth 2.0 权限限制
- 检查委派契约的卡片完整性、状态处理、身份传递和超时上限

## 问题背景

用 ADK 开发的采购编排器需要把供应商风险评估交给合规团队的 agent，合同修订交给法务团队的 agent。前者用了不同框架，后者部署在另一个 Google Cloud 项目里。团队最初把两个自主 agent 都封装成简单的同步 MCP 工具，结果 HTTP 请求 30 秒就超时，任务途中 `input-required` 触发的多轮追问也丢了。采购团队甚至得了解法务 agent 内部的 prompt 和工具细节。

**MCP 连接 agent 与工具、数据，A2A 连接彼此独立的自主 agent**。协作方通过 **Agent Card（能力说明卡）**发现彼此，按异步**任务生命周期**交换进展，不必暴露内部实现。

## 核心概念

### A2A 与 MCP：两种互补的协议

Professional Agentic Architect 考试指南第 3.3 节关注如何搭配 **MCP**、**Agent Registry**，借助 **Agent2Agent（A2A）集成不同的多 agent 框架**：

| 比较维度 | MCP（模型上下文协议） | A2A（Agent2Agent 协议） |
|-----------|------------------------------|----------------------------|
| 连接对象 | agent 与工具、API、数据源 | 自主 agent 与另一个自主 agent |
| 抽象方式 | 明确的工具结构和资源 | Agent Card 公布的能力与技能 |
| 执行方式 | 通常是请求与响应式的工具调用 | 异步任务生命周期，支持流式响应和 `input-required` |
| 内部可见性 | 显式规定工具的输入输出契约 | 远端不必暴露内部 prompt、模型和工具 |

### 能力说明卡、服务发现和任务生命周期

```mermaid
flowchart LR
    C["调用方 agent<br/>（ADK 编排器）"] --> R["Agent Registry<br/>（发现 Agent Card）"]
    R --> A["远程 A2A agent<br/>（OAuth 与 Agent Identity）"]
    A --> S["已提交 → 处理中"]
    S -->|需要补充信息| I["需要补充输入"]
    I --> S
    S -->|完成| D["已完成（返回产物）"]
    S -->|失败| F["失败（给出错误类型）"]
```

生产中的 A2A 集成要约定四件事：

1. **Agent Card（`/.well-known/agent-card.json` 或 Agent Registry 条目）**：声明 `name`、`url`、`version`、`authentication` 认证方式（OAuth 2.0 / OIDC）、所支持的 `skills` 和 `capabilities`，如流式传输 `streaming` 与推送通知 `pushNotifications`。
2. **处理任务状态**：调用者要处理 `submitted`（已提交）、`working`（执行中）、`input-required`（暂停，补充信息或取得人工批准）、`completed`（返回结构化产物）和 `failed`（返回错误类型及能否重试）。
3. **不转发高权限管理员密钥**：调用者用自己的 **Agent Identity** 和有限的 OAuth 范围认证，远端只允许它使用明确获准的技能。
4. **限制超时和转交次数**：配置 `max_task_timeout_sec` 和 `max_delegation_depth`，避免 `Agent A -> Agent B -> Agent A` 这样的环形委派导致死锁或无限循环。

## 交互实验

```figure
google-29-a2a-handoff
```

逐步查看上方的 A2A 交接过程，观察 Agent Registry 发现、Agent Card 核验、OAuth 身份传递和任务状态变化。

## 实践实验

编写采购编排器的 A2A 委派契约。让两个已在 Agent Registry 注册的远程 agent 分别处理供应商风险检查与合同修订。写明能力卡、状态处理器、OAuth 范围和防循环规则。

## 交付产物

[`outputs/a2a-delegation-contract.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/29-a2a-delegation/outputs/a2a-delegation-contract.json) 定义了调用方编排器、Agent Registry 绑定、远程 Agent Card、必需处理的状态、OAuth 范围和委派深度上限。

## 验证

运行 A2A 契约校验器与单元测试：

```bash
cd certifications/google/lessons/29-a2a-delegation
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

从 `handled_task_states` 中移除 `input-required`，或把 `max_delegation_depth` 调到 3 以上，确认契约被拒绝。

## 综合项目关联

第 38 课展示 ADK 编排器如何通过 MCP 调用行为确定的后端工具，同时保留 A2A 接口边界，方便把专业任务转交其他 agent。

## 考试决策思路

- 不同团队或框架提供自主 agent，需要互相发现、长时间执行且隐藏内部推理时，选 **A2A**。
- agent 需要结构化访问数据库、SaaS API 或确定性工具时，选 **MCP**。
- 通过 **Agent Registry** 发布和发现企业 Agent Card，不要写死未经验证的远程地址。
- 显式处理 **`input-required`**，让远端可以请求缺失字段或人工审批，不必等到超时或让整个流程失败。

## 常见误区

### 把长期运行的自主 agent 包装成同步 MCP 工具

同步调用在耗时数分钟的流程中容易超时，也很难表达执行到一半需要补充信息的状态。

### 协作方共享静态 API 密钥

共享密钥让审计无法区分调用者，也违背最小权限原则。应使用 Agent Identity 和限定范围的 OAuth 2.0 token。

### 忘记限制委派深度

两个 agent 的技能描述有重叠时，如果没有 `max_delegation_depth` 请求头或环路检查，就可能把同一任务来回转交。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| A2A Protocol | agent 之间的通信 | 用于跨框架发现自主 agent、管理任务生命周期和交换产物的开放标准 |
| Agent Card | agent 简介 | 机器可读的 JSON 元数据，说明远端地址、技能、能力和认证方式 |
| `input-required` | 暂停等信息 | 远程 agent 需要补充数据或取得批准才能继续的任务状态 |
| Agent Registry | agent 目录 | Google Cloud 集中发布、发现和治理企业 agent 及 MCP 服务器的注册中心 |
| Delegation Depth | 跳数限制 | 单个用户请求允许连续转交的最大次数，防止形成环路 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 3.3 节）
- [A2A Protocol 概览](https://cloud.google.com/blog/products/ai-machine-learning/a2a-a-new-era-of-agent-interoperability)
- 选读：`certifications/claude/lessons/16-multi-agent-orchestration-and-delegation`
