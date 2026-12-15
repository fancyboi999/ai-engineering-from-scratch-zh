# 监控和追踪生成式 AI 应用

> 看不到问题就很难修好它。按请求、按步骤跟踪 token、延迟、错误、安全事件和质量。

**类型：** 构建
**语言：** Python
**前置要求：** [24](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)、[29](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F29-data-security-and-privacy)
**预计时间：** 约 55 分钟

## 学习目标

- 用 Bedrock 的 CloudWatch 指标监控调用、延迟、token 和限流
- 启用模型调用日志并控制访问权限
- 用 X-Ray 和 AgentCore Observability 端到端追踪 agent 和 RAG 步骤
- 除错误外，也根据业务和质量信号构建告警与仪表盘
- 验证监控计划是否覆盖生成式 AI 特有的信号

## 核心概念

任务 4.3 涵盖生成式 AI 应用的监控系统。传统监控关注错误和延迟。生成式 AI 还要看 token 消耗、费用、安全事件、检索质量和回答质量。即使每个请求都返回 HTTP 200，这些指标也可能恶化。

## 指标

Amazon Bedrock 按模型发布 CloudWatch 指标，包括 `Invocations`、`InvocationLatency`、`InvocationClientErrors`、`InvocationServerErrors`、`InvocationThrottles`、`InputTokenCount` 和 `OutputTokenCount`。为限流和服务端错误配置告警，把 token 数绘制成时间曲线。输入 token 突然变多，常常意味着检索返回了过多上下文，或对话历史没有裁剪。Guardrails 也会发布调用和干预指标，拦截的输入突然增加，可能提示出现集中的攻击活动。

通过 Lambda 或容器按 CloudWatch 嵌入式指标格式添加自定义指标，例如首个 token 延迟、抽样查询的检索命中率、结构验证失败次数、工具错误率和用户反馈。按模型、prompt 版本和租户设置维度，方便找出是哪次变化引起了波动。

## 日志

模型调用日志把请求、响应和元数据写入 CloudWatch Logs 或 S3。可用 CloudWatch Logs Insights 查询，例如找出输出 token 最多的请求。按[第 29 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F29-data-security-and-privacy)所述保护这些日志。应用日志的每一行都要带上请求 ID、会话 ID、模型 ID、prompt 版本和防护版本。

## 追踪

RAG agent 处理单轮用户对话，可能调用三次模型、查询一次向量存储、调用两个工具，再经过两次防护检查。AWS X-Ray 与 OpenTelemetry 追踪可将各步骤的延迟和错误放在同一条时间线上。AgentCore Observability 为在 AgentCore 上运行的 agent 发出追踪及其片段（span），可在 CloudWatch 中查看。有了追踪，就能分清回答慢到底是因为检索、工具，还是生成。

## 仪表盘与告警

为每个应用建一张四行的仪表盘：流量与错误、延迟（首个 token 和总时长）、token 与成本、安全与质量（防护干预、依据检查失败和反馈）。为以下情况设置告警：

- 限流或服务端错误的比率超过设定的小幅容许值。
- p95 延迟超出服务级别目标。
- 每日 token 费用超出预算，用 CloudWatch 告警或 AWS Budgets 提醒。
- 质量信号恶化，例如抽样的依据得分下降，或负面反馈增加。

对每小时 token 数等具有日周期的指标，使用异常检测，而不是设一个每天早上都会触发的固定阈值。

## 模型和质量漂移

用户问题变化、来源变旧或模型版本更新都可能引起质量漂移。按[第 35 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F35-genai-evaluation-systems)的做法，用生产流量抽样和固定的黄金测试集定时评测，将得分发布为指标。

## 常见坑

- 只对错误告警，幻觉增加却无人知晓。
- 日志缺少 prompt 和模型版本，出现退化后无法归因。
- 没有分步骤追踪，无法诊断回答慢的原因。

## 交互实验

```figure
aws-31-genai-monitoring-and-observability
```

“生成式 AI 监控信号”交互图可以切换场景。依次选择“观测结果”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

从参考计划中移除 token 支出告警，运行检查。再从日志字段删除 `prompt_version`，查看结果。自己添加一条针对首个 token 延迟的告警。

## 交付产物

从 [`outputs/monitoring-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/31-genai-monitoring-and-observability/outputs/monitoring-plan.json) 开始。其中列出指标、告警、日志字段、追踪设置和定时质量评测。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/31-genai-monitoring-and-observability
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会确认监控覆盖错误、延迟、token、安全与质量，并对照告警规则检查样例数据点。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的仪表盘按这份计划构建。证据包中还要包含一轮对话的追踪记录。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [用 CloudWatch 监控 Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/monitoring.html)
- [模型调用日志](https://docs.aws.amazon.com/bedrock/latest/userguide/model-invocation-logging.html)
- [AgentCore Observability](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/observability.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
