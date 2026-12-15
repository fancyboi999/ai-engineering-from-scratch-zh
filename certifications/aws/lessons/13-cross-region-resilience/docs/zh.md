# 构建可跨区域容错的基础模型调用

> 限流和区域容量不足并不罕见。第一次故障发生前，就要想好如何回退。

**类型：** 构建
**语言：** Python
**前置要求：** [02](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F02-accounts-and-regions)、[12](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F12-dynamic-model-routing-and-switching)
**预计时间：** 约 55 分钟

## 学习目标

- 选择单区域、限定地理范围或全球跨区域推理配置
- 检查推理配置是否符合数据驻留规则
- 实现熔断器，停止调用故障模型并安全恢复
- 为所有模型路径不可用的情况设计平稳降级方案
- 用 AWS Step Functions 编排重试与回退

## 核心概念

技能 1.2.3 要求构建有韧性的 AI 系统，在服务中断时仍能工作，具体包括 Step Functions 熔断器、Bedrock 跨区域推理、多区域部署与平稳降级。基础模型的容量有限，而且由多个用户共享。即使应用本身正常，流量激增时也可能收到 `ThrottlingException`；区域故障可能让模型几分钟都无法使用。韧性设计要解决的，正是这几分钟里用户会看到什么。

## 跨区域推理配置文件

Amazon Bedrock 跨区域推理把请求路由到多个区域中的一个，充分利用可用容量。调用时指定推理配置文件，而不是单区域模型 ID。限定地理范围的配置将处理限制在美国、欧盟或亚太等范围内，ID 带有 `us.` 或 `eu.` 这样的地理前缀。全球配置以 `global.` 开头，可以路由到全球受支持的商业区域。静态数据和日志保留在来源区域，但推理可能在配置范围内的其他地方执行。

最后这一点决定了驻留类题目的答案。若规定欧盟个人数据只能在欧盟境内处理，即使 `global.` 配置能提升吞吐量也不能用，`eu.` 配置则可能符合要求。如果政策限定到单个国家，即使限定地理范围也可能跨国，就得用单区域模型，必要时配合预置吞吐量。先看驻留约束，再考虑容量。

## 熔断器

短暂限流时重试有用，但故障持续时会适得其反。每个调用方都要等好几次尝试，还给本已吃紧的服务增加负载。熔断器跟踪一条模型路径近期的失败记录。关闭时正常放行；连续失败达到阈值后打开，后续请求立即跳过故障路径，切到备用方案。冷却期过后进入半开状态，放行一个探测请求。成功就关闭，失败就重新打开。

在 AWS 上可以用 Step Functions 实现熔断。状态机从 DynamoDB 读取熔断状态，按指数退避加随机抖动的重试策略调用模型，捕获错误、更新失败计数，再转到备用模型或降级响应。Step Functions 能显示状态转换，支持逐步配置重试，不用自己编写编排代码。

### 平稳降级

所有模型路径都熔断时，返回有用且诚实的结果：常见问题的缓存回答、不经生成的搜索结果，或告知用户摘要会延迟并通过邮件送达。不要悄悄返回空字符串，也不要把旧答案冒充当前结论。把降级响应记录为指标，了解用户遇到这种情况的频率。

### 多区域部署

若要求应用层所在区域故障时也能继续工作，应在两个区域部署 API、函数和数据存储，路由时检查健康状态。这会增加成本和数据复制工作，只有可用性目标需要时才采用，不应默认启用。单靠跨区域推理只能应对模型容量问题，不能保护技术栈的其他部分。

## 常见坑

- 要求数据只留在欧盟，却采用全球推理配置。
- 一遇限流就立即紧密循环重试，让限流更严重。
- 回退方案仍然调用同一区域的同一个模型。

## 交互实验

```figure
aws-13-cross-region-resilience
```

“跨区域推理与熔断”交互图可以切换场景。依次选择“场景”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考策略中的驻留规则从 `eu` 改为 `de-only`。检查程序现在会拒绝所有跨区域配置。写下你会采用的单区域替代设计。再给模拟器输入自己构造的一串故障结果，记录熔断器何时打开和关闭。

## 交付产物

从 [`outputs/resilience-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/13-cross-region-resilience/outputs/resilience-policy.json) 开始。其中包含推理配置选择、熔断器设置、回退链、降级消息和一组示例调用结果。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/13-cross-region-resilience
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证策略，并让熔断器重放示例结果序列。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 需要展示模型路径被限流时的行为。复用这份策略和熔断器回放结果作为证据。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [用跨区域推理提高吞吐量](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html)
- [Step Functions 错误处理](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-error-handling.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
