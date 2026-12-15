# 用 Strands 构建 agent，用 Agent Squad 路由

> 先做一个 agent，配好工具。只有角色、上下文或维护者确实需要彼此独立时，再增加 agent。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[18](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F18-query-handling-and-retrieval-access)
**预计时间：** 约 65 分钟

## 学习目标

- 解释 Strands Agents 由模型驱动的循环和声明工具的方法
- 在单个 agent、把 agent 当工具、工作流、图和群体协作等模式之间选择
- 用 Agent Squad 分类器和默认 agent 将请求分给专门的 agent
- 生产中将对话历史与 agent 状态存到进程外
- 协调多个模型并汇总它们对同一任务的结果

## 核心概念

技能 2.1.1、2.1.4 和 2.5.5 点名了两种 AWS 原生方案：Strands Agents 和 AWS Agent Squad。它们用于构建具备记忆、状态和多 agent 协作能力的系统，都是 AWS 提供的开源 Python 与 TypeScript 框架。Strands 侧重构建单个 agent：配好模型、系统 prompt 和工具，通过循环让模型决定下一步调用哪个工具，直到可以回答。Agent Squad 侧重路由：分类器读取每条用户消息和对话历史，将请求发给最合适的专业 agent。

## Strands Agents

创建 Strands agent 需要指定模型提供商（默认为 Amazon Bedrock）、系统 prompt 和工具列表。用 `@tool` 装饰 Python 函数即可将其变成工具，函数名、类型提示和文档字符串构成工具名称、说明与输入结构，因此文档字符串也是模型读取的契约的一部分。Strands 还能通过 MCP 客户端从 MCP 服务器加载工具，让 agent 使用托管在别处的能力。钩子允许你在模型和工具调用前后执行代码，用于日志、验证或策略检查。会话管理器控制上下文窗口里保留多少历史。

Strands 文档列出了几种多 agent 模式，并建议有需要时再用：

| 模式 | 谁决定执行路径 | 适用情况 |
|---|---|---|
| 单个 agent 搭配工具 | 模型 | 默认起点 |
| 把 agent 当作工具 | 编排模型调用专业 agent | 一条 prompt 承担了太多职责 |
| 代码中的工作流 | 应用程序 | 步骤总是按固定顺序执行 |
| 图 | 你定义的边，允许条件和循环 | 并行或条件流程 |
| 群体协作（Swarm） | agent 互相交接 | 跨专业领域的探索任务 |

一条 prompt 要兼顾多个角色、专业 agent 需要隔离的上下文，或者不同负责人需要独立迭代各自的角色时，再引入第二个 agent。

## Agent Squad

Agent Squad（原名 Multi-Agent Orchestrator）维护一组 agent，每个都有名称和职责说明。收到请求后，分类器默认用一个 Bedrock 模型，综合用户输入、agent 描述与对话历史选出一个 agent。如果没有合适对象，编排器会用预先配置的默认 agent，或请用户补充信息。清晰且不重叠的描述对路由质量至关重要。若两个 agent 都写着“帮助客户处理账户问题”，分类器就容易混淆。

Agent Squad 通过存储接口保存聊天历史。默认的内存存储适合开发。生产环境用 DynamoDB 等持久存储，以用户和会话为键，换了容器也能继续对话。可以为每个 agent 设置消息对数量上限，控制上下文大小。

## 协调多个模型

有些任务适合多个模型分工：小模型分类和提取，大模型推理，第三个模型检查结果。必须明确如何汇总。分类可以用多模型多数投票提高准确率；生成可以用评委模型或规则验证器选择、合并输出。记录每部分由哪个模型生成，方便调试和成本归因。

## 状态与记忆

agent 需要短期状态，例如当前对话和工具结果，有时还需要长期记忆，例如跨会话的用户信息。两者都应保存在进程外。DynamoDB 可以存储聊天历史；[第 23 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F23-agentcore-runtime-gateway-memory)介绍的 AgentCore Memory 提供托管短期事件和长期记忆提取。

## 常见坑

- 一个 agent 配五个工具已经够用，却拆成五个 agent。
- 描述太含糊，分类器只能猜测。
- 水平扩展的服务把历史留在内存里，导致请求之间丢失上下文。

## 交互实验

```figure
aws-20-strands-agents-and-agent-squad
```

“agent 路由”交互图可以切换场景。依次选择“收到的消息”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

给参考团队加入第四个 agent `fraud`，让它的 `keywords` 与 `claims` 部分重叠，再运行检查。若理赔消息同时命中两个 agent 且得分相同，就会回退到默认 agent。查看路由失败记录，改动关键词并补充路由案例，直到所有案例重新通过。然后把 `claims` 的描述复制给 `fraud`，确认检查程序会拒绝缺少区分度的描述。

## 交付产物

从 [`outputs/agent-squad.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/20-strands-agents-and-agent-squad/outputs/agent-squad.json) 开始。其中描述了 Strands agent 使用的工具，以及带路由案例的 Agent Squad 配置。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/20-strands-agents-and-agent-squad
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证描述、默认设置、存储和工具，然后用关键词分类器代替真实模型，重放路由案例。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)采用一个 Strands agent 搭配一个 MCP 工具。请在设计记录中说明为什么不需要 agent 团队。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Strands Agents 文档](https://strandsagents.com/docs/user-guide/sdk/multi-agent/multi-agent-patterns/)
- [Agent Squad 文档](https://awslabs.github.io/agent-squad/)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
