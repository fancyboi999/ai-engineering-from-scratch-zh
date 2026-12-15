# 读懂 AIP-C01 考纲并规划备考路线

> 专业级考试考查你在五个权重不同的领域中作判断的能力。安排学习时间时，既要看权重，也要看自己的薄弱环节。

**类型：** 学习
**语言：** Python
**前置要求：** [00](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F00-exam-guides-and-versions)、[01](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F01-aws-service-glossary)
**预计时间：** 约 45 分钟

## 学习目标

- 说明影响 AIP-C01 备考的题量、时长、计分方式和题型
- 把五个内容领域及其权重对应到路线中的课程
- 区分考试范围内的集成工作与范围外的模型训练话题
- 根据领域权重和诊断结果分配学习时间
- 在个人计划中记录指南版本和核验日期

## 核心概念

AWS 认证生成式 AI 开发者专业级（考试代码 AIP-C01）检验开发者能否在 AWS 生产应用中使用基础模型（FM）。官方指南描述的考生大致有两年在 AWS 上或用开源技术构建生产应用的经验，接触过 AI、机器学习或数据工程，还至少有一年亲手实施生成式 AI 的经验。为什么要看这份画像？考试默认你已经了解 Lambda、IAM、API Gateway 和 CloudWatch，重点问如何将它们与 Amazon Bedrock、检索、agent 以及安全控制组合起来。

考试共 75 题，时长 180 分钟。65 题计分，另 10 题不计分，供 AWS 评估未来的考试内容。你无法分辨哪些题不计分，因此每道都要认真作答。单选题四选一，多选题从至少五个选项中选出两个或更多正确答案。量表分数范围为 100–1,000 分，750 分及格。考试采用补偿性计分，即按总分判断是否通过，不要求每个领域分别及格。专业级考试费用为 300 美元。

## 五个领域，一条路线

| 领域 | 权重 | 对应课程 |
|---|---:|---|
| 1. 基础模型集成、数据管理与合规 | 31% | 11–19 |
| 2. 实现与集成 | 26% | 20–26 |
| 3. AI 安全、防护与治理 | 20% | 27–30 |
| 4. 生成式 AI 应用的运行效率与优化 | 12% | 31–34 |
| 5. 测试、验证和故障排查 | 11% | 35–37 |

第 38 课串联各领域，讲场景题策略和模拟考试复盘。第 39 课是综合项目，把 Strands agent、MCP 工具、AgentCore 托管、Guardrails 和评测结果放进同一份证据包。

领域 1 比重最大，因为许多生产故障始于设计、选型、数据质量、检索或 prompt。领域 2 涵盖 agent、MCP 工具、部署、企业集成和 API 模式。领域 3 涵盖防护措施、隐私、治理与负责任的 AI。领域 4 和 5 占比较小，却常以约束条件出现。例如，一道检索题的关键可能是延迟，也可能是如何发现性能回退。

### 哪些内容不考

指南明确排除了模型开发与训练、高级机器学习技术、数据工程和特征工程。微调仍会出现，但它是生命周期决策，考的是何时定制、如何部署和回滚适配器，不是如何写训练循环。如果练习题带你去推导梯度，就已偏离考纲。

### 场景题怎么出

专业级题目很长。典型题干会给出业务目标、两三个硬约束（如数据驻留、延迟、成本上限、审计）和四个似乎都行得通的设计。先读约束，淘汰违反任何一项的设计，再按运维成本选择。若都满足约束，题中“运维开销最小”（with the LEAST operational overhead）通常意味着优先选用 Knowledge Bases、Guardrails、AgentCore 等托管能力，而非自己编写代码。

### 服务名称

全称包含缩写的服务，考试会用 Amazon SNS 等简称，考场帮助中可查对应关系。共享的[AWS 服务速查](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F01-aws-service-glossary)列出了本路线用到的名称。2026 年 3 月正式版接替测试版时，AWS 加入了 Amazon Bedrock AgentCore。因此早于 AgentCore 的备考资料并未完整覆盖考试内容。

## 按权重和差距规划

先做路线诊断测验。以各领域权重为起点分配时间，再给诊断分低的领域增加学时。任何领域分到的时间比例都不要远低于它的分值比例，因为补偿性考试也要从各部分得分。下面的实验会检查一份 JSON 计划是否符合这些规则。

## 交互实验

```figure
aws-10-aip-exam-blueprint-and-route
```

“AIP-C01 学时分配”交互图可以切换场景。依次选择“诊断结果”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

完成路线诊断后，复制参考计划，把每个 `diagnostic` 分数换成自己 0 到 1 之间的得分比例。调整 `hours`，直到通过检查。然后将 `total_hours` 减少三分之一，重新分配时间，记下会先保证哪个领域的学时以及理由。

## 交付产物

从 [`outputs/study-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/10-aip-exam-blueprint-and-route/outputs/study-plan.json) 开始。其中记录了核验过的考试信息、指南版本和各领域的学时分配。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/10-aip-exam-blueprint-and-route
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会核对考试信息，确认各项学时加起来符合总数，且没有薄弱领域被分到过少的时间。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

第 39 课的[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)要求提交证据包。把这份计划和证据包放在一起，就能说明每份证据对应哪些领域。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [AWS 认证生成式 AI 开发者专业级](https://aws.amazon.com/certification/certified-generative-ai-developer-professional/)
- [AWS 认证考试定价](https://aws.amazon.com/certification/policies/before-testing/)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
