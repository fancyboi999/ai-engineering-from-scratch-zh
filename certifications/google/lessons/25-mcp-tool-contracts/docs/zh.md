# MCP 工具契约、模式与渐进式发现

> MCP 服务器把企业能力封装成有明确类型、可审计、遵循最小权限原则的接口契约。

**类型：** 动手构建
**语言：** Python
**前置要求：** [仓库指令、技能、钩子与 Agents CLI](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F24-repository-instructions-and-reusable-skills)
**预计时间：** ~125 分钟

## 学习目标

- 为模型上下文协议（MCP）工具设计严格的输入校验、结构化输出和分类错误
- 在 Agent Registry 注册 Google Cloud MCP 服务器和第三方 SaaS 连接器
- 用渐进式发现减少冗余工具，提高模型选对工具的概率
- 在 MCP 边界强制检查幂等键、读写标记和 OAuth 2.0 授权范围
- 检查工具目录的输入约束、错误分类和权限范围

## 问题背景

团队在一台远程 MCP 服务器上开放 68 个内部微服务端点，想让所有 ADK agent 和 Antigravity 会话都能“调用一切”。大多数工具只接受一个无结构的 `payload: str`，出错时返回原始 HTTP 堆栈。只读查询和破坏性写操作还共用一个 OAuth token。

上线后，Gemini 经常选错工具，传入非法日期后只能看到含糊的 500 错误。一次 `create_ticket` 超时后又重试三次，服务端却没有幂等键来防止重复建单。更糟的是，服务器没拆分读写权限，只负责分流的 agent 竟能调用 `close_incident` 关闭故障。

MCP 统一了发现与调用能力的方式，可靠性和安全性仍取决于**工具契约**、**渐进式发现**和**最小权限边界**。

## 核心概念

### 生产环境的 MCP 工具契约

Professional Agentic Architect 考试指南第 2.1、3.2 和 3.3 节介绍**模型上下文协议（MCP）服务器**、**Google Cloud MCP 服务器**和 **Agent Registry**。这是连接托管数据库、内部 API 和第三方 SaaS 的标准集成层。

```mermaid
flowchart LR
    H["宿主或 ADK agent<br/>（也可以是 Antigravity）"] --> R["Agent Registry<br/>（按权限发现服务器）"]
    R --> G["Agent Gateway<br/>（OAuth 2.0、策略与审计）"]
    G --> M["MCP 服务器<br/>（类型化 JSON Schema 和结构化错误）"]
    M --> S["Google Cloud 或 SaaS 后端<br/>（BigQuery、Cloud SQL、工单系统）"]
```

生产工具应遵守五条约束：

1. **严格的 JSON Schema 输入**：明确参数类型、枚举值、正则或格式约束、必填字段，并设置 `additionalProperties: false`。在调用后端前就拒绝非法输入。
2. **带来源的结构化输出**：返回简洁、可解析的 JSON 对象，包含 `data`、`source_uri`、`fetched_at` 和 `truncated`。不要用几 MB 的原始日志填满上下文。
3. **可指导下一步的错误类型**：`validation_error` 要改参数，`permission_denied` 要停止重试并上报，`not_found` 要停止搜索，`rate_limited` 应退避重试，`upstream_timeout` 只在操作幂等时有限重试。不要返回内部堆栈或凭据。
4. **副作用标记与幂等性**：明确标注 `read_only`（只读）或 `mutating`（会修改状态）。写工具必须要求 `idempotency_key` 和明确授权。影响大的操作还要人工批准。
5. **渐进式发现**：通过 **Agent Registry** 按角色提供少量工具，通常为 5 到 15 个，或先提供目录搜索工具。不要在每次调用模型时都传入几十份无关的工具定义。

### Google Cloud MCP 服务器与第三方连接器

在 Google Cloud 中可以组合以下组件：

- **Google Cloud MCP 服务器**：为 BigQuery、Cloud SQL、Firestore、Cloud Logging、Cloud Trace 和 Cloud Run 等托管服务提供经过审核的接入方式，统一应用 IAM 和 Agent Identity。
- **自定义和远程 MCP 服务器**：自行托管，常部署到 Agent Gateway 后面的 Cloud Run。封装专有 API 或第三方 SaaS，交换 OAuth 2.0 token 并执行主体访问边界（PAB）策略。
- **Agent Registry**：集中管理哪些 agent、环境和团队可以发现哪些已批准的 MCP 服务器。

## 交互实验

```figure
google-25-mcp-contract
```

调节工具数量和请求模糊度，对比一次公开全部工具、渐进式发现与固定工作流的选择准确率。

## 实践实验

给注册在 Agent Registry 的故障处理服务器编写 MCP 工具目录。限制工具数量，采用严格 JSON Schema（`additionalProperties: false`），区分 `read_only` 与 `mutating`，写工具必须有 `idempotency_key`，同时规定错误码和最小 OAuth 授权范围。

## 交付产物

[`outputs/mcp-tool-catalog.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/25-mcp-tool-contracts/outputs/mcp-tool-catalog.json) 列出用于故障分流和创建工单的四个工具，明确输入结构、幂等要求、OAuth 2.0 权限和结构化错误码。

## 验证

在本地运行工具契约校验器与测试：

```bash
cd certifications/google/lessons/25-mcp-tool-contracts
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

在测试副本中删掉写工具的 `idempotency_key`，或设置 `additionalProperties: true`，确认校验器能报告违规。

## 综合项目关联

第 38 课将构建并部署一个无需凭据、供 ADK agent 调用的 MCP 服务，复用本课的结构定义、幂等机制和错误分类。

## 考试决策思路

- 多个 agent 或编程工具要受控访问数据库、API 或 SaaS 时，选**在 Agent Registry 注册的 MCP 服务器**，避免逐个开发 HTTP 包装器。
- 用**渐进式发现**和按角色拆分的只读、写入服务，避免工具过多和意外写入。
- 给修改状态的 MCP 工具强制配置**幂等键**，避免网络重试导致重复建单、扣款或部署。
- 返回**分类且结构化的错误**，让 agent 知道该改参数、退避还是上报，而非盲目循环。

## 常见误区

### 把所有内部端点都塞进一个 MCP 服务

一次提供 50 多个工具，不仅更容易选错，还会增加每轮的输入 token 成本和事故影响范围。

### 用字符串传参，出错就返回原始堆栈

`payload: string` 难以校验内部结构。原始堆栈既泄露内部主机名，也干扰模型判断如何恢复。

### 超时后重试不幂等的写操作

如果没有幂等键，第一次调用可能已经成功，只是响应超时。再次调用会让同一操作执行两次。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| MCP server | 工具插件 | 按标准协议向 AI 宿主和 agent 提供类型化工具、资源与 prompt 的服务 |
| Progressive discovery | 工具懒加载 | 按角色或步骤只展示少量相关工具，不一次加载整个目录 |
| Idempotency key | 请求编号 | 客户端生成、服务端据以去重的标识，同一操作重试时最多生效一次 |
| Structured error | 错误 JSON | 用 `code`、`retryable`、`message` 等字段指导 agent 按规则恢复 |
| Agent Registry | MCP 目录 | Google Cloud 用于管理已批准的 MCP 服务器、agent 和能力发现的目录 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 2.1、3.2、3.3 节）
- 选读：`certifications/mcpa/lessons/08-tool-schemas-and-structured-content`、`certifications/claude/lessons/11-mcp-server-design-and-integration`
