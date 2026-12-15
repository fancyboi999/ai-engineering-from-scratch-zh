# 选择模型部署方式与容量方案

> 按需调用、不同服务等级、预置吞吐量、批量推理和 SageMaker 端点，在成本、延迟与用量承诺方面各有取舍。

**类型：** 构建
**语言：** Python
**前置要求：** [07](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F07-model-selection)、[14](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F14-custom-model-lifecycle)、[24](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)
**预计时间：** 约 55 分钟

## 学习目标

- 比较 Bedrock 按需调用、Priority 和 Flex 等级、批量推理与预置吞吐量
- 判断定制模型何时需要预置吞吐量或 SageMaker AI 托管
- 按流量分布规划容量并选择承诺期限
- 为延迟敏感路径部署较小的模型或蒸馏模型
- 对照流量、延迟和预算检查容量计划

## 核心概念

任务 2.2 涵盖模型部署策略。考试要求你读懂流量和延迟特征，选出满足条件且成本最低的方式，也要能判断什么时候不该继续按 token 付费。

## Amazon Bedrock 的选项

**按需调用，Standard 等级。** 按输入与输出 token 付费，无须承诺用量，适合大部分新负载和变化较大的负载。吞吐量受账户在各模型、各区域的配额限制。可像[第 13 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F13-cross-region-resilience)那样使用跨区域推理配置，提高实际可用容量。

**Priority 和 Flex 等级。** Bedrock 对受支持的模型提供不同服务等级。Priority 价格较高，可获得优先处理，适合对延迟敏感的客户请求。Flex 价格较低，需接受更长延迟，适合评测、摘要和无人实时等待的 agent 步骤。各等级都采用同步调用，可按请求选择。

**批量推理。** 在 S3 提交 JSONL 文件，稍后收取结果。对受支持的模型，价格比按需调用低，适合能等上几小时的大型离线作业。

**预置吞吐量。** 购买模型单元，为指定模型获得固定吞吐量。可选无承诺、一个月或六个月，承诺期越长，每小时价格越低。买了就要付费，哪怕没用上，所以适合高流量、需求稳定且需要容量保障的负载。Bedrock 中许多定制模型，例如微调或继续预训练后的模型，通过预置吞吐量提供服务。部分定制类型也支持按需推理，请查看目标模型的最新文档。

## SageMaker AI 的选项

托管开放权重或自行训练的模型时，SageMaker AI 实时端点可以控制实例类型、自动伸缩和容器。无服务器推理适合允许冷启动的间歇性流量。异步推理为大请求或耗时长的任务排队。推理组件可让多个模型共享同一端点的实例。若需要 Bedrock 不提供的模型、定制推理栈或 GPU 级控制，可选 SageMaker AI，代价是自己承担更多运维工作。

## 规划容量

先看流量特征：每分钟请求数的平均值和峰值、每次请求的 token 数、一天里繁忙时段占多少。若流量尖峰明显且长时间空闲，按 token 计费通常更划算。若大部分时间流量高且稳定，就计算盈亏平衡点，比较预置小时价乘以每月小时数和相同用量下的按需 token 成本。还要给峰值留余量。预置容量如果平时就用满，第一次突增就会限流。

## 用小模型降低延迟

不是每个步骤都需要最大的模型。分类、路由和提取通常可交给较小模型或蒸馏模型，延迟和成本更低。Bedrock Model Distillation 用大教师模型针对你的 prompt 生成的输出训练较小的学生模型。切换前要像[第 07 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F07-model-selection)那样，在同一套评测集上验证小模型。

## 常见坑

- 试点的流量尚不可预测，就购买预置吞吐量。
- 后台作业使用 Priority 等级，多花钱却没有用户受益。
- 只按平均值购买预置容量，导致峰值被限流。

## 交互实验

```figure
aws-25-model-deployment-and-capacity
```

“容量选择”交互图可以切换场景。依次选择“流量特征”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考计划中的 `support-chat` 工作负载改成每天只有四个繁忙小时，再运行检查，读一读为什么预置吞吐量已不划算。然后加入一个定制的微调模型，选择为它提供服务的方式。

## 交付产物

从 [`outputs/capacity-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/25-model-deployment-and-capacity/outputs/capacity-plan.json) 开始。其中列出了各工作负载的流量、延迟需求、部署选项和承诺期限。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/25-model-deployment-and-capacity
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会为每项工作负载推荐方案，检查预置容量余量，并比较费用。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)记录每一步使用的服务等级：用户对话用 Standard，离线评测用 Flex。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock 服务等级](https://aws.amazon.com/bedrock/service-tiers/)
- [Amazon Bedrock 预置吞吐量](https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html)
- [SageMaker AI 推理选项](https://docs.aws.amazon.com/sagemaker/latest/dg/deploy-model.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
