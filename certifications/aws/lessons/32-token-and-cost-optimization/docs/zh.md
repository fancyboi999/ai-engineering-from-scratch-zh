# 优化 token 用量与成本

> 很多生成式 AI 费用花在了不必发送的 token 上。要裁剪上下文，缓存稳定前缀，并使用达标的最小模型。

**类型：** 构建
**语言：** Python
**前置要求：** [12](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F12-dynamic-model-routing-and-switching)、[25](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F25-model-deployment-and-capacity)、[31](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F31-genai-monitoring-and-observability)
**预计时间：** 约 55 分钟

## 学习目标

- 按输入、输出和缓存 token 数估算请求成本
- 对稳定的 prompt 前缀使用 Bedrock prompt 缓存
- 用检索数量限制、对话摘要和输出上限控制上下文
- 在质量允许时，使用更便宜的模型、服务等级和批量处理
- 对照每月预算检查成本计划

## 核心概念

任务 4.1 涵盖成本优化和资源效率。模型成本取决于 token：输入 token 包括系统 prompt、工具、检索上下文、历史和用户消息，输出 token 的单价通常更高。如果每轮都发送 6,000 个 token 的系统 prompt 和全部对话历史，花费可能翻好几倍，质量却没有提升。

## 按请求计量

用 Converse API 返回的 `usage` 字段计算每次请求的费用，包括输入、输出 token 数，以及使用缓存时读写缓存的 token 数。像[第 31 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F31-genai-monitoring-and-observability)那样，在 CloudWatch 中按功能、租户和模型汇总。给资源打标签，用 AWS Cost Explorer 和 AWS Budgets 查看账户层面的费用并配置告警。

## prompt 缓存

Bedrock prompt 缓存会保存稳定的 prompt 前缀，例如很长的系统 prompt、工具定义或参考文档。后续请求如果以相同前缀开头，就能从缓存读取。读取缓存的费率较低，还能降低延迟。显式缓存需要在 prompt 的静态部分后面增加缓存检查点（Converse 的 `cachePoint`）。各模型对检查点有最低 token 数要求。缓存有生存时间（TTL），常见为五分钟，每次命中后重新计时，有些模型支持更长的 TTL。把稳定内容放前面，变量放最后；前缀发生任何变化都会导致未命中。首次写入前缀的费率高于普通输入费率，之后也只有检查点之前的 token 享受读取折扣。检查程序会将这两项都计入成本。

## 裁剪上下文

- 检索更少但质量更高的块。用[第 17 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)介绍的重排方法，发送 4 段强相关文本，而不是 15 段弱相关文本。
- 把较早的对话做成摘要，或只保留最近几轮加一份持续更新的记忆摘要。
- 如果本次请求不可能用到某个工具，就移除它的定义。
- 用 `maxTokens` 限制输出，并要求简洁的格式。冗长的回答费用更高，质量往往也更差。

## 选择成本更低的容量

通过动态路由（[第 12 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F12-dynamic-model-routing-and-switching)）或 Intelligent Prompt Routing 把简单请求交给小模型。按[第 25 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F25-model-deployment-and-capacity)的建议，非交互调用使用 Flex 等级，离线作业采用批量推理，只有稳定的大流量才考虑预置吞吐量。反复出现的问题可以缓存完整回答：用 DynamoDB 或 ElastiCache 做精确匹配，或按嵌入相似度做语义缓存。语义缓存要设置严格的相似度阈值，来源一变就使缓存失效。

## 预算保护

设置每次请求的 token 预算、每个租户的每日配额和 AWS Budgets 月度告警。对于 agent，按[第 21 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F21-safeguarded-agent-workflows)的方法限制迭代次数和 token 总量。每次优化都要通过原来的评测集。更便宜的设计如果让质量跌破门槛，就不算优化。

## 常见坑

- 把时间戳、用户名等变量放在静态 prompt 之前，导致缓存从不命中。
- 每轮都发送完整聊天历史。
- 切换到便宜的模型，却不重新运行评测。

## 交互实验

```figure
aws-32-token-and-cost-optimization
```

“成本调节因素”交互图可以切换场景。依次选择“改动”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

将参考 prompt 布局里的时间戳移到开头，运行检查。再把 `history_turns` 设为 50，查看新的月成本估算。最后把便宜模型的评测分数调到阈值以下，确认计划被拒绝。

## 交付产物

从 [`outputs/cost-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/32-token-and-cost-optimization/outputs/cost-plan.json) 开始。其中包含价格、流量、prompt 布局、缓存、上下文限制、路由与月度预算。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/32-token-and-cost-optimization
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会根据计划估算月度成本，并核对布局、各项上限和评测证据。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)按这个成本模型报告每轮费用，并为系统 prompt 和工具定义启用缓存。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock 的 prompt 缓存](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html)
- [Amazon Bedrock 定价](https://aws.amazon.com/bedrock/pricing/)
- [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
