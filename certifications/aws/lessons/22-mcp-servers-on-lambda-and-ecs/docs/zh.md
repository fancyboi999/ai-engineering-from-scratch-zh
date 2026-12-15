# 在 Lambda 和 Amazon ECS 上托管 MCP 工具

> 按运行特点为 MCP 工具选择托管位置：短时、无状态的调用放在 Lambda，耗时长或有状态的工作放在容器中。

**类型：** 构建
**语言：** Python
**前置要求：** [18](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F18-query-handling-and-retrieval-access)、[21](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F21-safeguarded-agent-workflows)
**预计时间：** 约 60 分钟

## 学习目标

- 描述 MCP 服务器、客户端、工具与可流式传输的 HTTP 协议
- 判断工具适合 Lambda 还是搭配 Fargate 的 Amazon ECS
- 验证 MCP 客户端身份，并对每次工具调用授权
- 把工具错误作为 MCP 结果返回，而非报告为传输故障
- 对照 Lambda 与容器的限制核验 MCP 托管计划

## 核心概念

技能 2.1.7 要求构建 MCP 服务器扩展：轻量工具交给 Lambda，复杂工具用 Amazon ECS，通过 MCP 客户端库连接。模型上下文协议（MCP）定义了客户端（agent 或助手）如何发现和调用服务器能力。服务器提供的每个工具都有名称、描述和定义输入的 JSON Schema。客户端通过 `tools/list` 发现工具，用 `tools/call` 调用某个工具。远程服务器通常采用可流式传输的 HTTP：客户端通过 HTTP POST 发送 JSON-RPC 消息，服务器既可返回一条 JSON 响应，也可流式发送事件。

## 选 Lambda 还是容器

根据工具特点匹配运行环境。

| 工具特点 | Lambda | 搭配 Fargate 的 ECS |
|---|---|---|
| 短时无状态查询或计算 | 合适 | 可用，但空闲也有成本 |
| 运行超过 30 分钟 | 不适合（本课上限为 30 分钟） | 合适 |
| 维持会话、缓存或长连接 | 不方便 | 合适 |
| 依赖体积大或有自定义二进制文件 | 有限制（镜像 10 GB） | 合适 |
| 需要 GPU | 不可用 | Fargate 不支持，改用支持 GPU 的 EC2 实例运行 Amazon ECS |
| 流量尖峰明显、平均水平低 | 能缩到零 | 需要维持最低任务数 |

Lambda 托管的 MCP 服务器通常置于 API Gateway 或 Lambda 函数 URL 后面，按无状态方式运行。每个请求都带上所需的全部信息，适合“获取理赔状态”或“换算货币”等工具。若需要保留会话状态、长时间流式返回结果或运行无头浏览器，适合用 ECS，通常前置应用负载均衡器，配合服务自动伸缩。[第 23 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F23-agentcore-runtime-gateway-memory)中的 AgentCore Runtime 也能托管带会话隔离的 MCP 服务器；AgentCore Gateway 则能将已有 Lambda 函数和 API 变成 MCP 工具，不必另写服务器。

## 安全

把远程 MCP 服务器当成对部分可信调用方（模型）开放的 API。在入口用 OAuth 或 IAM（SigV4）验证客户端身份，生产环境的远程服务器绝不能省略身份验证。按已验证的身份逐次授权，不要相信模型放进参数里的值。服务器执行角色只能访问工具必需的资源。服务端按结构定义验证所有参数，限制结果大小，防止一次调用塞满模型的上下文。

## 错误处理

MCP 将协议错误和工具错误分开。若工具执行了却没成功，例如“未找到理赔记录”，应返回带 `isError: true` 和可读消息的正常结果，让模型可以调整。JSON-RPC 错误留给未知工具、请求格式异常等协议问题。两类错误都要带请求 ID 记录，便于把调用关联到 agent 的追踪记录。

## 客户端

agent 通过 MCP 客户端库连接。Strands Agents 内置 MCP 客户端，可以把服务器的工具加载到 agent 的工具列表中。列表要小而精，按角色选择；若把每台服务器的所有工具都加载进来，既容易让模型混淆，又会扩大权限。

## 运维

为工具结构管理版本。添加可选字段一般安全，改名或删除字段却会破坏客户端兼容性。移除前发布弃用公告。在 CloudWatch 中逐工具跟踪延迟、错误率和调用量，了解 agent 实际使用了哪些工具。

## 常见坑

- 没看运行状态和超时约束，就把耗时 20 分钟的工具放在 Lambda 上。
- 以“只有 agent 会调用它”为由，让远程 MCP 服务器在没有认证的情况下运行。
- 对业务错误直接抛异常，导致客户端只能看到协议故障，得不到能用于后续处理的消息。

## 交互实验

```figure
aws-22-mcp-servers-on-lambda-and-ecs
```

“MCP 服务器托管”交互图可以切换场景。依次选择“工具负载”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

加一个运行 25 分钟、需保持浏览器会话的 `render_report` 工具。先放在 Lambda 上运行检查，再移到 ECS 上确认通过。最后把服务器的认证方式设为 `none`，查看结果。

## 交付产物

从 [`outputs/mcp-hosting-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/22-mcp-servers-on-lambda-and-ecs/outputs/mcp-hosting-plan.json) 开始。其中列出各 MCP 工具、运行特征、托管选择和服务器安全设置。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/22-mcp-servers-on-lambda-and-ecs
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会对照 Lambda 限制检查每项托管决策，并核实认证、错误处理和结果大小限制。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

用这套检查程序为[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的 MCP 工具选择托管位置。把计划和通过检查时的输出放进证据包。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [模型上下文协议工具](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)
- [Lambda 配额](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html)
- [在 AWS Fargate 上运行 Amazon ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
