# 无需重新部署，动态路由和切换基础模型

> 把模型选择写进配置。每个请求交给满足质量要求且成本最低的模型，切换时无须发布代码。

**类型：** 构建
**语言：** Python
**前置要求：** [07](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F07-model-selection)、[11](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F11-genai-solution-design)
**预计时间：** 约 60 分钟

## 学习目标

- 根据基准测试和具体任务评测选择候选基础模型
- 用 AWS AppConfig 或参数存储将模型标识从代码中抽离
- 建立路由表，把每个级别的请求交给合格模型中最便宜的一个
- 比较自建路由与 Amazon Bedrock Intelligent Prompt Routing
- 检查各级路由是否都有评测证据和回退方案

## 核心概念

任务 1.2 要求选择和配置基础模型。实践中最重要的是两项能力。第一，依据证据挑选候选模型，包括任务专用评测结果、上下文窗口、模态、延迟、每千 token 价格、区域可用性，以及是否支持工具调用、prompt 缓存等所需功能。第二，为变化做好设计。旧版本会退役，新模型几乎每月都出现；最适合一类请求的模型用于另一类可能大材小用。若把模型 ID 写死在 Lambda 代码里，每次改动都得重新部署。

## 在配置中选择模型

把路由表存到 AWS AppConfig，简单场景也可以用 AWS Systems Manager Parameter Store。AppConfig 还提供验证器、分阶段部署策略，以及 CloudWatch 告警触发的自动回滚。一次配置改动可能改变应用的每个回答，这些保护很重要。应用通过 AppConfig agent 或 SDK 读取并缓存配置，于是新模型通过有监控的渐进发布进入生产环境，不必发布代码。

一条路由记录除了模型 ID，还需要这些信息：

| 字段 | 用途 |
|---|---|
| `tier` | 请求类别，如 `simple`、`standard`、`complex` |
| `model_id` 或推理配置文件 ID | Converse API 调用目标 |
| `quality` | 模型在本级评测集上的分数 |
| `cost_per_1k_tokens` | 用于成本预测的输入与输出混合单价 |
| `eval_run` | 支持这条记录的评测运行标识 |
| `fallback` | 主模型被限流或不可用时接管的模型 |

### 按级别路由

一个简单分类器（常用规则加小模型）为请求分级，并指定最低质量要求。路由器从实测质量达标的记录里选择最便宜的一项。简短的常见问题交给小模型，多文档分析交给大模型。如果系统先尝试便宜模型，置信度低时再升级，这叫模型级联。本实验只演示按请求分级选模型，不会根据首轮答案再次调用模型。想比较路由选择和其他节省 token 成本的方法，参见[第 32 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization)。

### 托管替代方案

Amazon Bedrock Intelligent Prompt Routing 可按每条 prompt 在同一家族的模型中选择，兼顾质量与成本。若支持的模型组合满足需求，又不需要定制分级，它就很合适。需要混用不同提供商、实施租户专属规则，或按托管路由无法获知的业务逻辑分流时，则适合自建。考试若要求开发工作量最小，且支持的模型符合约束，应优先选托管路由。

### 抽象提供商接口

用一个内部接口封装调用，通常是调用 Bedrock Converse API 的 Lambda 函数或程序库。它统一请求和响应格式、记录 token 用量、执行防护策略并读取路由配置。在函数前放置 API Gateway，其他团队就有了稳定的端点。路由表改变时，调用方看到的契约不变。

### 晋级前先看证据

新记录应引用一次使用相同数据集的评测，才能和被替换的记录比较。公开基准分数更高的模型，在你的领域里也可能落败。通过 AppConfig 逐步上线，监控质量和错误指标并配置告警，让糟糕的变更自动回滚。

## 常见坑

- 只选公开排行榜第一的模型，不在自己的数据上测试。
- 把模型 ID 存入一改就要重新部署的环境变量。
- 把请求路由到数据驻留规则要求的区域内不可用的模型。

## 交互实验

```figure
aws-12-dynamic-model-routing-and-switching
```

“模型路由表”交互图可以切换场景。依次选择“请求级别”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

增加第四级 `extraction`，用于提取结构化字段，最低质量为 0.9。指定候选模型和对应的评测运行。执行检查，再删除 `eval_run` 的值，确认检查程序会拒绝让未经评测的条目晋级。

## 交付产物

从 [`outputs/routing-config.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/12-dynamic-model-routing-and-switching/outputs/routing-config.json) 开始。它的结构类似模型路由器的 AppConfig 自由格式配置文件。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/12-dynamic-model-routing-and-switching
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证路由表，并打印每条样例请求将选用的模型。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 会从这种配置读取模型选择。切换模型就变成了带告警的配置发布。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock 智能 prompt 路由](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-routing.html)
- [AWS AppConfig](https://docs.aws.amazon.com/appconfig/latest/userguide/what-is-appconfig.html)
- [Amazon Bedrock Converse API](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
