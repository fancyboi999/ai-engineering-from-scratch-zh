# 集成基础模型 API：同步、流式与异步

> 按用户能等多久来选调用模式。给人看时用流式响应，批量任务先排队，只重试安全的操作。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[13](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F13-cross-region-resilience)
**预计时间：** 约 55 分钟

## 学习目标

- 按工作负载选择同步、流式或异步调用
- 用 ConverseStream 经 API Gateway 或 WebSocket 逐步返回结果
- 用 Amazon SQS 缓冲突发任务，再用 Lambda 处理
- 配置 Bedrock 调用的 SDK 重试、超时与限流响应
- 对照延迟和可靠性要求验证集成计划

## 核心概念

任务 2.4 讲基础模型 API 集成，任务 2.5 讲应用集成模式。考试场景会描述一种用户体验和一项运行约束，再问该用哪种调用方式。通常只要先弄清一个问题：谁在等结果，能等多久？

## 三种调用模式

**同步。** `Converse` 或 `InvokeModel` 在一次调用中返回完整响应。方式简单，适合简短回答，或调用方拿到最终结果才能继续的服务间调用，例如分类和提取。

**流式。** `ConverseStream` 或 `InvokeModelWithResponseStream` 边生成边返回 token。即使完整回答需要几秒，前几个字很快就出现，用户会觉得响应更快。可以通过 API Gateway 的 WebSocket、Lambda 响应流或容器发送的服务器推送事件（SSE）把结果传到浏览器。首个 token 延迟和总延迟要分开测量。

**异步。** 没人等着看结果时，把工作放进队列。Amazon SQS 队列吸收突发流量，Lambda 或 ECS 工作进程按受控速率取消息，结果写入 S3 或 DynamoDB，再通过 EventBridge 或 SNS 发送通知。大型离线作业还可以用 Bedrock 批量推理，从 S3 读取 JSONL 输入，将结果写回 S3。对受支持的模型，批量推理比按需调用便宜。

## 可靠性

超过配额时 Bedrock 会返回 `ThrottlingException`，也可能遇到暂时的服务错误。AWS SDK 会按指数退避重试这类调用。选择重试模式（`standard` 或 `adaptive`）和最大尝试次数，别自己编写紧密的重试循环。长回答可能需要几十秒，应按预计生成时长设置客户端超时。不要重试 `ValidationException` 或 `AccessDeniedException`，不修复请求或权限，重试仍会失败。

在入口用 API Gateway 使用计划和限流保护后端，按租户设置配额，避免单个客户消耗整个账户的 token。反复失败的消息放入死信队列，便于检查而不至于丢失。

## 规范请求与响应

消耗 token 之前先验证输入大小、必填字段与允许的内容类型。采用 Converse API 统一的消息格式，就能像[第 12 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F12-dynamic-model-routing-and-switching)那样通过配置切换模型。解析结构化输出时，要处理模型返回无效 JSON 的情况：带上修复指令重试一次，仍失败就明确报错并结束。记录 `stopReason`，若为 `max_tokens`，说明回答被截断，可能要续写或提高上限。

## 开发工具

任务 2.5 还点名了一些开发工具。Amazon Q Developer 可以辅助编写和评审集成代码。AWS Amplify 可托管调用 API 的前端。代码通常通过 AWS SDK 和 Bedrock Runtime 客户端调用模型。将模型 ID 和推理设置统一放入配置，不要散落在源码里。

## 常见坑

- 同步调用需要 30 秒，前端却更早就会超时。
- 反复重试验证错误，徒增成本却不能解决问题。
- 把几千份离线文档逐一发给同步接口，而不用队列或批量推理。

## 交互实验

```figure
aws-24-fm-api-integration-patterns
```

“基础模型 API 调用模式”交互图可以切换场景。依次选择“工作负载”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考计划中加一个工作负载：每晚汇总 40,000 张客服工单。选择调用模式并运行检查。然后把 `ValidationException` 标成可重试，查看结果。

## 交付产物

从 [`outputs/integration-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/24-fm-api-integration-patterns/outputs/integration-plan.json) 开始。其中列出了各项工作负载的等待方、延迟预算、选定的调用方式和重试配置。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/24-fm-api-integration-patterns
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会为每项工作负载推荐一种模式，对照你的计划，再核实重试与超时设置。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 向用户流式返回回答，并在评测报告中记录首个 token 延迟。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Converse 与 ConverseStream](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html)
- [Amazon Bedrock 批量推理](https://docs.aws.amazon.com/bedrock/latest/userguide/batch-inference.html)
- [AWS SDK 的重试行为](https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
