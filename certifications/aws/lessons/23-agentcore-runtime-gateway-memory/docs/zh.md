# 用 AgentCore Runtime、Gateway 和 Memory 运行 agent

> AgentCore 提供相互隔离的会话、受治理的工具和持久记忆，无须你管理底层服务器。

**类型：** 构建
**语言：** Python
**前置要求：** [03](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F03-iam-and-temporary-credentials)、[20](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F20-strands-agents-and-agent-squad)、[22](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F22-mcp-servers-on-lambda-and-ecs)
**预计时间：** 约 70 分钟

## 学习目标

- 把 agent 部署到 AgentCore Runtime，设置逐会话隔离和生命周期限制
- 通过 AgentCore Gateway 开放工具，配置入站和出站授权
- 在 AgentCore Memory 中按操作主体设计短期事件与长期记忆策略
- 为 agent 接入 AgentCore Identity 和 Observability
- 检查 AgentCore 部署计划是否满足隔离和最小权限要求

## 核心概念

Amazon Bedrock AgentCore 是一组模块化服务，可配合各种框架和模型来构建、部署和运维 agent。AIP-C01 正式版取代测试版时，AWS 将它加入考试内容。常见服务包括 Runtime、Gateway、Memory、Identity 和 Observability，另有 Code Interpreter 和 Browser 提供沙箱工具。各模块可以独立使用。例如，Strands agent 可以在 AgentCore Runtime 运行并通过 Gateway 调用工具，同时保留自己的记忆系统，也可以整套使用。

## Runtime：运行环境

AgentCore Runtime 为 agent 和工具提供无服务器托管。应用调用时传入 `runtimeSessionId`。每个会话有自己的微型虚拟机（microVM），计算资源、内存和文件系统相互隔离。会话停止后，虚拟机被终止并清理。会话空闲超时（默认 15 分钟）或达到最长存活期（microVM 上最长 8 小时）就会停止。下次使用相同会话 ID 调用时，系统会分配新的计算资源。除非配置会话存储，否则内存和本地磁盘里的数据都只是暂存，应把对话状态持久化到 AgentCore Memory 或自己的存储中。

每个用户的每段对话使用一个会话 ID。多个用户共用 ID 会破坏隔离；每轮都换 ID 则会丢失连续性，还带来不必要的冷启动。Runtime 支持 Strands、LangGraph、CrewAI 等框架构建的 agent，以及 MCP 和 A2A 等协议。

## Gateway：工具网关

AgentCore Gateway 把 API、Lambda 函数和已有服务转换成统一端点背后的 MCP 兼容工具。目标可以是 Lambda 函数、OpenAPI 和 Smithy 定义、API Gateway 阶段或已有 MCP 服务器。MCP 目标会聚合起来，客户端只看到一张汇总列表。Gateway 还支持按语义搜索工具，适合工具很多的情况。

每个网关都要设置入站授权。生产环境使用带 JWT 的 OAuth 或 IAM SigV4，无授权选项仅供开发。出站授权控制网关如何访问各个目标，可用方式因类型而异。Lambda 目标只用网关服务角色；Smithy 目标使用服务角色或 OAuth 客户端凭证；API Gateway 阶段使用服务角色或 API 密钥；OpenAPI 和 MCP 目标可以使用服务角色、OAuth 或 API 密钥。网关角色的权限应准确限定在它代理的函数和 API 上。

## Memory：记忆

AgentCore Memory 有两层。短期记忆保存会话的原始事件，即消息和工具调用；长期记忆则运行提取策略，从事件中整理出可持久保存的语义事实、摘要、用户偏好和情景记录。事件按 `actorId` 和 `sessionId` 划分范围。长期记录保存在你定义的命名空间里，例如 `/preferences/{actorId}/`。所有保存个人数据的命名空间都要包含操作主体，防止一个用户的记忆出现在另一个用户的回答里。事件过期时间要符合保留策略。

## Identity 与 Observability：身份和可观测性

AgentCore Identity 管理 agent 的身份和凭证，能与 Amazon Cognito、Okta、Microsoft Entra ID 等身份提供商集成。agent 可以使用权限受限的 token 代表已登录用户操作，不用共享密钥。AgentCore Observability 发出兼容 OpenTelemetry 的追踪和指标，方便在 CloudWatch 中逐步查看 agent 的执行过程。

## 常见坑

- 不同用户共享 `runtimeSessionId`。
- 记忆命名空间中缺少 `{actorId}`，混在一起保存多个用户的记录。
- 生产网关关闭入站授权。

## 交互实验

```figure
aws-23-agentcore-runtime-gateway-memory
```

“AgentCore 计划检查”交互图可以切换场景。依次选择“配置”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

从参考计划的偏好命名空间中移除 `{actorId}`，运行检查。然后把最长存活期改成 12 小时，查看结果。最后将入站授权改为 `none`，判断是否有环境可以这样做，如果有，是哪些？

## 交付产物

从 [`outputs/agentcore-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/23-agentcore-runtime-gateway-memory/outputs/agentcore-plan.json) 开始。其中描述了 Runtime 会话策略、Gateway 目标和授权、Memory 策略与命名空间，以及可观测性配置。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/23-agentcore-runtime-gateway-memory
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会检查会话隔离、生命周期限制、网关授权和按操作主体划分的记忆范围。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)按照这份计划部署。真实环境操作可选，需要先设预算；离线检查则必须完成。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock AgentCore 概览](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html)
- [AgentCore Runtime 会话](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-sessions.html)
- [AgentCore Gateway 核心概念](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway-core-concepts.html)
- [AgentCore Memory 类型](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/memory-types.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
