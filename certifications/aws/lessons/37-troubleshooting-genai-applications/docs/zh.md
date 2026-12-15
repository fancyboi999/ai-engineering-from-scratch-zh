# 排查生成式 AI 应用故障

> 从症状出发，找到能区分不同原因的信号，修复真正出问题的那一层。

**类型：** 构建
**语言：** Python
**前置要求：** [24](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)、[31](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F31-genai-monitoring-and-observability)、[36](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F36-rag-and-agent-evaluation)
**预计时间：** 约 60 分钟

## 学习目标

- 将 Bedrock API 错误对应到原因与正确处理方式
- 诊断上下文窗口溢出、回答截断和输出格式异常
- 用追踪和分数区分检索与生成故障
- 排查 agent 循环、工具错误和权限故障
- 用从症状到修复的操作手册分析已有事故记录

## 核心概念

任务 5.2 涵盖生成式 AI 应用故障排查。题目会描述某个症状，例如高负载时出错、回答被截断、事实错误，或 agent 一直不结束，要求你指出最可能的原因并给出正确修复方法。好答案会抓住能区分不同原因的信号，而不是凭猜测。

## API 错误

| 错误 | 含义 | 处理办法 |
|---|---|---|
| `ThrottlingException`（429） | 超过账户配额 | 带随机抖动的退避、跨区域推理、提高配额或预置容量 |
| `ServiceUnavailableException`（503） | 服务暂时容量不足 | 带随机抖动的退避、跨区域推理 |
| `ModelTimeoutException` | 模型耗时过长 | 缩短输入或输出 |
| `ValidationException`（400） | 请求违反约束 | 修正请求，不要原样重试 |
| `AccessDeniedException`（403） | 缺少 IAM 权限或模型访问权 | 修正策略或开通模型访问 |
| `ResourceNotFoundException` | 模型 ID、ARN 或区域错误 | 检查标识符和区域 |

查看 CloudWatch 的 `InvocationThrottles` 和 `InvocationServerErrors`，判断是部分请求失败，还是全部失败。`Invocations` 统计 Bedrock 已接受处理的请求，包括后来因服务端或客户端错误而失败的请求，不包括被限流的请求。全部调用都遇到服务端错误时，`InvocationServerErrors` 和 `Invocations` 可能同时上升。若所有请求都遭限流，`Invocations` 则会缺少数据。

## 上下文和输出问题

**上下文溢出。** `ValidationException` 如果提到输入长度，说明 prompt 超出模型上下文窗口。像[第 32 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization)那样，裁剪历史、减少检索块数或生成摘要。

**回答截断。** 若 `stopReason` 为 `max_tokens`，说明输出上限截断了回答。提高 `maxTokens` 或要求模型用更短的格式作答。

**JSON 格式异常。** 在 prompt 中提供清晰的结构定义，用带输入结构的工具调用约束格式，验证输出，并附上解析错误重试一次。

## 回答错误

使用[第 36 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F36-rag-and-agent-evaluation)的分层方法。先看追踪：检索是否返回了相关块？没有，就检查分块、嵌入、过滤、同步时效和查询改写。已经返回，就检查 prompt 指令、依据检查和模型选型。如果质量在发布后突然下降，重点核对日志里的 prompt、模型或防护配置版本。

回答过时通常是因为来源变更后知识库尚未同步。检查上次摄取作业及其失败记录。文件类型不受支持或大小超限，导致摄取作业跳过文件，也会造成文档缺失。

## agent 的问题

- **循环。** agent 反复调用同一工具。检查工具描述是否有歧义，返回更清楚的工具错误，并实施[第 21 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F21-safeguarded-agent-workflows)介绍的迭代和重复限制。
- **工具选错。** 改进工具名称和描述，减少职责重叠，检查工具选择准确率。
- **工具故障。** 读工具自身的日志。Lambda 超时、工具角色缺少 IAM 权限、网关出站凭证错误，分别会出现不同消息。
- **防护拦截。** 查看防护追踪，判断哪条策略被触发。若为误拦，调整对应配置。

## 操作手册

按“症状、信号、原因、修复”编写操作手册。每项都链接到能显示相应信号的仪表盘面板或日志查询。事故处理结束后，把案例加入评测套件。

## 常见坑

- 原样重试 `ValidationException` 和 `AccessDeniedException`。
- 追踪明明显示检索漏掉相关段落，却去换模型。
- agent 陷入循环时只提高迭代上限，不修复工具契约。

## 交互实验

```figure
aws-37-troubleshooting-genai-applications
```

“查询操作手册”交互图可以切换场景。依次选择“信号”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考文件中自行添加两起事故：一个回答过时，一个 agent 反复循环。分别记录应查看的信号，运行检查。然后把其中一条修复措施改成“换更大的模型”，查看它为什么被拒绝。

## 交付产物

从 [`outputs/incident-runbook.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/37-troubleshooting-genai-applications/outputs/incident-runbook.json) 开始。其中记录了实际案例的症状、信号和团队采取的修复措施。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/37-troubleshooting-genai-applications
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会根据信号逐起诊断事故，并将已记录的修复措施与操作手册对照。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)要为构建过程中遇到的每一种故障交付对应的操作手册条目。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [排查 Amazon Bedrock API 错误码](https://docs.aws.amazon.com/bedrock/latest/userguide/troubleshooting-api-error-codes.html)
- [解决 Amazon Bedrock API 调用错误](https://repost.aws/knowledge-center/bedrock-retry-exponential-backoff-api)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
