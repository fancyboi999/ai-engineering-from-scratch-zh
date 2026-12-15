# 降低延迟并提高吞吐量

> 用户关心等多久才能看到第一个 token，运维人员还关心吞吐量。优化两者时不能牺牲质量。

**类型：** 构建
**语言：** Python
**前置要求：** [24](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)、[25](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F25-model-deployment-and-capacity)、[32](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization)
**预计时间：** 约 55 分钟

## 学习目标

- 把端到端延迟拆成检索、防护、模型与工具耗时
- 通过流式传输、缩短 prompt 和缓存降低首个 token 延迟
- 并行执行相互独立的步骤，缩短关键路径
- 通过跨区域推理、配额和容量方案提高吞吐量
- 验证交互式请求的延迟预算

## 核心概念

任务 4.2 讲如何优化应用性能。生成式 AI 请求的关键路径上可能有输入防护、查询改写、检索、重排、生成、输出防护，以及各种工具调用。如果检索就要两秒，一味优化模型收效有限。先像[第 31 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F31-genai-monitoring-and-observability)那样，用追踪测量各阶段耗时。

## 两个延迟指标

**首个 token 延迟（TTFT）**是用户等到界面出现内容所需的时间，由生成之前的各项耗时加上模型处理 prompt 的时间决定，后者随输入长度增加。**总延迟**还包含生成时间，而生成时间随输出长度增加。采用流式传输（[第 24 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)）后，用户最先感受到的就是 TTFT。

## 缩短关键路径

- **并行执行。** 如果输入防护只影响是否放行最终回答，可将它和检索并行执行。拆分后的子查询也能并行检索。
- **缩短 prompt。** 按[第 32 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization)的方法减少块数、裁剪历史并缓存 prompt，既能减少处理时间，也能降低费用。
- **限制输出。** 要求简洁回答，设置 `maxTokens`。输出越长，生成时间越久。
- **简单步骤用更快的模型。** 分类、路由和查询改写很少需要最大的模型。
- **缓存。** 复用已有答案、重复查询的嵌入向量和不常变化的工具结果。
- **选择针对延迟的功能。** Bedrock 上部分模型提供延迟优化推理。Priority 等级对受支持模型的延迟敏感调用提供优先处理。

让常用路径保持就绪。支持时使用 Lambda 预置并发或 SnapStart，减少交互工具冷启动的影响。SDK 客户端复用连接，避免反复建立 TLS 会话。

## 吞吐量

Bedrock 按模型和区域限制每分钟请求数和 token 数。可以通过跨区域推理配置提高实际吞吐量，通过 Service Quotas 申请提高配额，用队列平滑突发流量，稳定的大流量则可用预置吞吐量。跟踪 `InvocationThrottles`，触发限流说明已接近或碰到上限。检索存储也有自己的容量限制，包括 OpenSearch Serverless 容量单元、Aurora 实例规格和索引分片设计。

## 制定延迟预算

先定一个目标，例如“p95 首个 token 延迟低于 1.5 秒”，再把预算分给各个阶段。每次改动都要控制在对应阶段的额度内，合计也要满足总目标。某一阶段超支时，先修复它，不要先去压缩其他阶段。

## 实例分析

参考计划中，改写查询耗时 300 毫秒，检索 350 毫秒，接着重排 200 毫秒。输入防护耗时 250 毫秒，但与改写并行，因此没有额外延长关键路径。处理 3,000 个输入 token 再花 450 毫秒，第一个 token 在第 1,300 毫秒到达。随后按每秒 100 个 token 的速度生成 400 个 token，再用 4 秒，总计 5.3 秒。最容易见效的改法一目了然：换小一点的改写模型、减少块数，或缩短答案。

## 常见坑

- 防护、检索、改写中有两步本可并行，却全部串行执行。
- 只看平均延迟，实际上引发用户抱怨的常是 p95 和 p99。
- 为了降低延迟过度减少检索，导致回答质量下降。

## 交互实验

```figure
aws-33-latency-and-throughput-optimization
```

“延迟路径”交互图可以切换场景。依次选择“改动”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考计划里的防护和检索阶段标成串行执行，运行检查。再把 `max_output_tokens` 提高到 1,500，查看总延迟的变化。找到一项能让计划重新满足预算的改动。

## 交付产物

从 [`outputs/latency-budget.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/33-latency-and-throughput-optimization/outputs/latency-budget.json) 开始。其中列出流水线各阶段的耗时、依赖关系和延迟预算。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/33-latency-and-throughput-optimization
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会计算首个 token 延迟和总延迟对应的关键路径，并与预算比较。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的报告要列出测试对话中实测的首个 token 延迟和总延迟，并对照这份预算检查。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock 延迟优化推理](https://docs.aws.amazon.com/bedrock/latest/userguide/latency-optimized-inference.html)
- [Amazon Bedrock 服务等级](https://aws.amazon.com/bedrock/service-tiers/)
- [Amazon Bedrock 配额](https://docs.aws.amazon.com/bedrock/latest/userguide/quotas.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
