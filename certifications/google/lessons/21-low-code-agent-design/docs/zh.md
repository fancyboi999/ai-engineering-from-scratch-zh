# 用 Workflow Builder 和 CX Agent Studio 设计低代码 agent

> 状态机给低代码 agent 划出固定边界，prompt 模板则负责理解和表达自然语言。

**类型：** 动手构建
**语言：** Python
**前置要求：** [Google Cloud 上的 agent 模式与编排](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F20-agent-patterns-and-orchestration)
**预计时间：** ~110 分钟

## 学习目标

- 用页面、转移路由和事件处理器设计基于状态的 agent 工作流
- 根据任务选择 Gemini Enterprise Workflow Builder（原 Agent Designer）或 CX Agent Studio
- 在控制台编写系统指令，使用少样本和思维链模式设计 prompt 模板
- 为未匹配、无输入、工具故障和转人工事件指定明确的退出路径
- 检查低代码状态图，找出不可达页面、缺失的回退路径和含糊的转移条件

## 问题背景

客服团队在 Customer Experience Agent Studio（CX Agent Studio）里上线了一个低代码退货 agent，希望减少人工处理常规订单咨询的工作量。他们没有按对话阶段划分页面，而是把退货政策、身份验证步骤和转人工规则全塞进一段很长的系统指令。

上线后，用户一催，agent 就跳过订单验证；webhook 一超时，流程就陷入死循环；订单号都没拿到，agent 却编出了退款确认号。没有显式状态机，也没有处理工具故障的事件处理器，运维人员既不知道触发了哪条政策，也无法保证先验单再退款。

低代码工具要真正提高交付速度，需要把**明确的状态转移**和**职责单一的 prompt 模板**结合起来。

## 核心概念

### 基于状态的工作流：页面、路由和事件处理器

Professional Agentic Architect 考试指南第 1.1 节关注如何用 **Gemini Enterprise Workflow Builder**（原 Agent Designer）和 **Customer Experience Agent Studio（CX Agent Studio）**构建可靠的低代码 agent。

```mermaid
stateDiagram-v2
    [*] --> Greeting
    Greeting --> VerifyOrder : intent == return_request
    VerifyOrder --> PolicyCheck : order_verified == true
    VerifyOrder --> EscalateHuman : retries >= 2
    PolicyCheck --> IssueLabel : eligible == true
    PolicyCheck --> ExplainDenial : eligible == false
    PolicyCheck --> EscalateHuman : tool_error
    IssueLabel --> [*]
    ExplainDenial --> [*]
    EscalateHuman --> [*]
```

以下三种结构把必须遵守的控制规则与生成模型可自由发挥的部分分开：

1. **页面（状态）**：一页只管一个阶段。例如 `Greeting` 打招呼、`VerifyOrder` 验单、`PolicyCheck` 查政策、`IssueLabel` 发退货标签、`EscalateHuman` 转人工。页面声明离开前必须收集哪些参数。
2. **转移路由**：必填参数收齐或意图匹配时，按条件决定下一个页面。例如 `order_verified == true AND amount <= 250`。条件由系统判断，模型不能直接跳到执行操作的页面。
3. **事件处理器**：为运行异常定义恢复路径，包括 `no-match`（未匹配）、`no-input`（无输入）、`webhook-timeout`、`tool-error` 和 `policy-violation`。每个交互页面都要限制重试次数，并明确何时转人工。

### 如何在 Workflow Builder 与 CX Agent Studio 之间选择

两者都属于 Gemini Enterprise 生态，适用的任务却不同：

- **Gemini Enterprise Workflow Builder（原 Agent Designer）**：适合企业内部自动化、多步业务流程、文档分流，以及通过结构化步骤和审批连接内部数据源。
- **Customer Experience Agent Studio（CX Agent Studio）**：适合聊天、语音和联络中心等面向客户的场景。对话需要逐轮换页、填充参数，允许用户打断，还要根据情绪分流或转人工坐席。

如果必须用 Python 自定义编排、调用特殊的外部 SDK，或处理低代码组件无法表达的复杂多 agent A2A 协议，就改用 **Agent Development Kit（ADK）**。过度扩展控制台流程只会增加维护成本。

### 系统指令与控制台中的 prompt 模板

即使状态图结构清晰，每个页面仍要靠系统指令和控制台中的 prompt 模板判断意图、概括政策或组织回复：

- **系统指令**：明确角色边界、禁止的操作、语气和引用依据。例如：“只引用资格检查工具返回的政策条款，绝不编造退款编号。”
- **少样本模板**：在控制台模板里加入 2 到 4 对具体的输入与输出，让模型遇到边界情况时也能按统一格式回答、提取实体或分流工单。
- **思维链模板**：遇到包含多项条件的政策，先逐项核验，再给出资格结论。核验过程留在内部或专用字段，不直接展示给用户。

每页的 prompt 模板只处理本页的任务。能由共享事件处理器统一执行的转人工规则，不要在每页的 prompt 里重复描述。

## 交互实验

```figure
google-21-low-code-workflow
```

逐步运行上面的低代码状态机，观察页面、参数收集、转移路由、事件处理器和转人工回退机制如何配合。

## 实践实验

为 CX Agent Studio 的退货流程编写一份状态机规格：设计五个页面，明确必填参数、转移条件、事件处理器的重试上限和各页的少样本示例。

## 交付产物

填好的 [`outputs/low-code-flow-spec.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/21-low-code-agent-design/outputs/low-code-flow-spec.json) 描述了完整的五页退货流程，包括入口页、终止页、转移条件、重试上限，以及必备的 `no-match` 和 `tool-error` 事件处理器。

## 验证

在本地运行流程图模拟器和校验器：

```bash
cd certifications/google/lessons/21-low-code-agent-design
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

试着删除 `PolicyCheck` 页的 `tool-error` 事件处理器，或者去掉 `order_verified` 条件，确认校验器能报告不安全的转移。

## 综合项目关联

第 38 课综合项目用 ADK 和 MCP 实现。在架构说明中写清楚，为什么不用 Workflow Builder 或 CX Agent Studio 完成整个流程，或者为什么只在入口分流时使用它们。

## 考试决策思路

- 如果页面状态、控制台 prompt 模板和托管连接器就能满足需求，只有少量自定义代码，优先选 **Workflow Builder（原 Agent Designer）**或 **CX Agent Studio**。
- 用状态机强制执行**必填参数收集和转移路由**，不要只在系统指令里说明先后顺序。
- 每个交互页面都要为 `no-match`、`no-input` 和 `tool-error` 配置**事件处理器**，限制重试次数并设置人工接手路径。
- 遇到边界案例时，如果分类或输出格式不稳定，就在控制台模板中补充**少样本示例**。

## 常见误区

### 只用 prompt 管理状态

把多步业务逻辑写进一段 prompt，却不定义页面和转移路由，用户就可能通过对话引导 agent 绕过验证。

### 遗漏异常事件处理器

只测试正常意图，看不出后端 webhook 超时或返回错误格式时，系统是否会一直重试。

### 硬把自定义协议塞进低代码工具

在低代码构建器里实现自定义 A2A 多 agent 协商或复杂的有状态循环，会让控制台逻辑变得脆弱。这些工作更适合 ADK。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Workflow Builder | 无代码 agent 工具 | Gemini Enterprise 里按状态编排企业工作流的低代码构建器，原名 Agent Designer |
| CX Agent Studio | 聊天机器人构建器 | Google Cloud 面向客户对话的低代码工具，支持页面、路由和转人工 |
| Page | 对话画面 | 有独立进入动作、必填参数和路由的一个工作流状态 |
| Transition route | 下一步 | 把流程从一个页面引向另一个页面的条件或意图匹配规则 |
| Event handler | 异常捕获器 | 状态中处理未匹配、无输入和工具超时等运行事件的明确逻辑 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 1.1 节）
- [Vertex AI 更名为 Gemini Enterprise Agent Platform 的说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- 选读：`phases/11-llm-engineering/16-langgraph-state-machines`
