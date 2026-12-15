# 为基础模型输出构建评测系统

> 一套评测要有固定的问题集、可信的评分方法，以及不达标就阻止发布的门槛。

**类型：** 构建
**语言：** Python
**前置要求：** [07](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F07-model-selection)、[19](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F19-prompt-management-and-governance)、[27](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F27-bedrock-guardrails)
**预计时间：** 约 65 分钟

## 学习目标

- 针对质量问题选择程序评分、LLM 评委或人工评测
- 用 Amazon Bedrock Evaluations 的内置和自定义指标评测模型及 RAG
- 构建覆盖常规任务、边界情况和安全案例的黄金数据集
- 信任评委模型前先对照人工标签校准
- 根据各项指标的阈值和相对基线的退化情况决定是否发布

## 核心概念

任务 5.1 涵盖评测系统的实现。专业级场景题会问：怎么知道一个模型、prompt、检索变更或 agent 已经好到可以上线？如何发现退化？答案是可重复的评测，配好数据集、指标、评分方法和阈值，并将它们接入[第 26 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F26-enterprise-integration-architecture)介绍的发布流水线。

## 评分方法

**程序化指标**采用精确匹配、F1、BLEU、ROUGE 或结构有效性等方法对照参考标准检查输出。成本低、结果确定，但当措辞不同时，可能无法辨认相同的含义。

**LLM 评委**让一个能力足够强的模型按评分细则逐条评价回答，例如正确性、完整性、有用性、忠实度或有害性。它能理解语义，也容易扩大评测规模。但它可能偏爱更长的回答或自己的写作风格，所以需要校准。

**人工评测**由评审者按细则打分。对于主观质量，它最值得信赖，但也最慢、最贵。适合给校准集做标注，以及抽查模型评委做出的判断。

## Amazon Bedrock Evaluations

Bedrock Evaluations 可以运行评测作业，不用自建评测框架。模型评测支持对内置或自定义数据集计算自动指标，使用 LLM 评委衡量正确性、完整性、忠实度和有害性等，也可以由自己的团队人工评测。RAG 评测作业可检查 Bedrock 知识库或自有 RAG 系统的输出。仅检索的作业衡量上下文相关性与覆盖度；检索加生成的作业还可检查正确性、完整性、忠实度、引用精确率和引用覆盖率。还可以自带推理结果，让同类作业给 Bedrock 之外的模型打分，或用自己的评委 prompt 定义自选指标。

## 数据集

黄金数据集不能只求规模，还要保证覆盖：

- 常见任务，比例贴近真实流量。
- 边界案例，包括模糊问题、信息缺失、长输入和其他语言。
- 安全案例，包括[第 28 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F28-prompt-injection-and-output-validation)介绍的攻击场景和必须拒绝的请求。
- 用于[第 30 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F30-ai-governance-and-responsible-ai)中公平性检查的切片。

给数据集管理版本。生产环境每修复一次故障，就把对应案例加入数据集。保留一部分不供 prompt 作者调优的留出数据，免得分数只反映过拟合程度。

## 校准评委

信任模型评委之前，先让它给 50 到 100 个已有人工标注的样例打分，测量判断一致率。如果一致率低，就改进评分细则、提供评分示例，或换一个评委模型。条件允许时，评委和受测模型尽量分属不同家族，并检查评委是否偏爱冗长回答。

## 发布关卡

逐指标设置阈值，而非合成一个总分。有用性的提升不能掩盖忠实度的下降。与当前生产基线比较，退化超出容差就阻断发布。按切片报告结果，保存每次运行的数据集版本、模型、prompt 和分数，以便复现。

## 常见坑

- 只用一个汇总分数，让安全性或忠实度的退化被掩盖。
- 从未把评委判断与人工标签对照。
- 用全部数据集调整 prompt，没有保留独立的留出集。

## 交互实验

```figure
aws-35-genai-evaluation-systems
```

“评测关卡”交互图可以切换场景。依次选择“结果”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考评测中候选的忠实度降至基线容差以下，运行检查。再删去数据集中的安全案例，查看结果。最后把评委一致率降到 0.6，想一想你会做哪些调整。

## 交付产物

从 [`outputs/evaluation-run.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/35-genai-evaluation-systems/outputs/evaluation-run.json) 开始。其中记录了数据集构成、评委校准、各指标阈值、基线与候选分数。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/35-genai-evaluation-systems
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会应用覆盖率、校准、阈值和退化检查，并打印发布决定。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)必须在自己的数据集上运行评测，全部通过这些关卡后才能交付。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock Evaluations](https://aws.amazon.com/bedrock/evaluations/)
- [RAG 评测指标](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base-evaluation-metrics.html)
- [模型评测作业](https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
