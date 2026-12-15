# AWS 认证课程

十节共享基础课只需 Python 3，在本地即可完成。无须 AWS 账户、访问凭证、SDK，也不产生云端费用。考试范围请以 [AWS 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/examguides/Welcome.html) 为准。

本课程由社区独立编写，不隶属于 AWS，也未获 AWS 认可、赞助或授权。课程不颁发证书，不保证通过考试。所有练习题均为原创。

先读[学习指南](GETTING_STARTED.md)，也可使用 [AWS 导师 skill](../../skills/aws-certification/SKILL.md)。考试和产品信息的来源见[核验记录](research/source-verification-ledger.md)。

## 共享基础课

| 课号 | 学习重点 |
|---|---|
| 00 | [考试指南与版本](lessons/00-exam-guides-and-versions/docs/zh.md) |
| 01 | [AWS 服务速查](lessons/01-aws-service-glossary/docs/zh.md) |
| 02 | [账户与区域](lessons/02-accounts-and-regions/docs/zh.md) |
| 03 | [IAM 与临时凭证](lessons/03-iam-and-temporary-credentials/docs/zh.md) |
| 04 | [成本控制](lessons/04-cost-guardrails/docs/zh.md) |
| 05 | [资源清理与核验](lessons/05-teardown-and-evidence/docs/zh.md) |
| 06 | [Amazon Bedrock 基础](lessons/06-bedrock-fundamentals/docs/zh.md) |
| 07 | [模型选型](lessons/07-model-selection/docs/zh.md) |
| 08 | [离线模拟测试框架](lessons/08-offline-simulator-harness/docs/zh.md) |
| 09 | [责任共担](lessons/09-shared-responsibility/docs/zh.md) |

首次学习建议按表格顺序进行。程序可读取的课程依赖见 [prerequisites.json](prerequisites.json)。

## 备考路线

| 考试代码 | 认证 | 评测 | 官方指南 | 必修课程 |
|---|---|---|---|---|
| AIF-C01 | [AI 从业者](tracks/aif-c01.json) | 诊断测验（15 题）和全真模拟考试（65 题，90 分钟） | [AIF-C01 考试指南](https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html) | 15 课 |
| MLA-C02 | [机器学习工程师助理级](tracks/mla-c02.json) · [在线学习](https://aieng-zh.cn/certification?id=aws-mla-c02) | [诊断测验（24 题）](assessments/mla-c02/diagnostic.json) 和两套模拟考试（[卷一](assessments/mla-c02/mock-01.json)、[卷二](assessments/mla-c02/mock-02.json)，各 85 题，170 分钟） | [MLA-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html) | 35 课 |
| SCS-C03 | [安全专项](https://aieng-zh.cn/certification?id=aws-scs-c03) | [诊断测验（18 题）](assessments/scs-c03/diagnostic.json)和[全真模拟考试（65 题，170 分钟）](assessments/scs-c03/mock-01.json) | [SCS-C03 考试指南](https://docs.aws.amazon.com/aws-certification/latest/security-specialty-03/security-specialty-03.html) | 23 课 |
| AIB-C01 | [AI 商业策略师](https://aieng-zh.cn/certification?id=aws-aib-c01) | 诊断测验（13 题）和测试版模拟考试（85 题，170 分钟） | [AIB-C01 考试指南](https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html) | 10 课 |
| SAA-C03 | [解决方案架构师助理级](https://aieng-zh.cn/certification?id=aws-saa-c03) | 诊断测验（17 题）和全真模拟考试（65 题，130 分钟） | [SAA-C03 考试指南](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html) | 29 课 |
| DEA-C01 | [数据工程师助理级](https://aieng-zh.cn/certification?id=aws-dea-c01) | [诊断测验（16 题）](assessments/dea-c01/diagnostic.json)和[全真模拟考试（65 题，130 分钟）](assessments/dea-c01/mock-01.json) | [DEA-C01 考试指南](https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01.html) | 16 课 |
| DVA-C03 | [开发者助理级](https://aieng-zh.cn/certification?id=aws-dva-c03) | [诊断测验（12 题）](assessments/dva-c03/diagnostic.json)和[全真模拟考试（65 题，130 分钟）](assessments/dva-c03/mock-01.json) | [DVA-C03 考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) | 26 课 |
| SOA-C03 | [云运维工程师助理级](https://aieng-zh.cn/certification?id=aws-soa-c03) | 诊断测验（15 题）和全真模拟考试（65 题，130 分钟） | [SOA-C03 考试指南](https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/sysops-administrator-associate-03.html) | 12 课 |
| DOP-C02 | [DevOps 工程师专业级](https://aieng-zh.cn/certification?id=aws-dop-c02) | [诊断测验（20 题）](assessments/dop-c02/diagnostic.json)和[全真模拟考试（75 题，180 分钟）](assessments/dop-c02/mock-01.json) | [DOP-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html) | 21 课 |

### AI 从业者

1. 初次接触 AWS，可以先读选修的[云从业者衔接指南](CLOUD_PRACTITIONER_BRIDGE.md)。
2. 完成[诊断测验](assessments/aif-c01/diagnostic.json)，从[考试入门](lessons/40-exam-orientation/docs/zh.md)开始。
3. 依照[路线清单](tracks/aif-c01.json)学习必修课程，随时查阅[服务术语表](SERVICE_GLOSSARY.md)。
4. 完成[试点评审综合项目](lessons/54-ai-practitioner-capstone/docs/zh.md)，参加 [65 题全真模拟考试](assessments/aif-c01/mock-01.json)。

AIF-C01 采用 2026 年 10 月 29 日发布的 1.2 版指南，详见上游于 2026 年 12 月 13 日整理的[核验记录](research/aif-c01.md)。模拟考试时长 90 分钟，每题四个选项，65 道题都计分。正式考试则有 15 道未标明的不计分题，多选题至少有五个选项。练习正确率不能换算为官方量表分数，也不能用来预测能否通过。

所有实验均离线运行。如需在真实环境中验证某项决策，请先获得沙箱使用许可，选择区域，估算并审批总成本，设置支出告警。告警不会自动限制花费。只使用不敏感的样例数据，指定清理负责人，结束后核实已删除创建的资源、索引、日志存储，并撤销了临时授权。

### 机器学习工程师助理级（MLA-C02）

十节共享基础课之后，25 节专属课程（55–79）覆盖数据准备、模型开发、部署与编排，以及运维与安全。最后验证已有 SageMaker AI 与 Bedrock 工作流的发布和回滚证据。配合[服务名称速查表](mla-c02-service-glossary.md)阅读[官方指南](https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html)。

英文测试版为 **85 题，170 分钟，75 美元**。指南使用 **MLA-C02**，预约表显示 **ME1-C02**。[AWS 9 月公告](https://aws.amazon.com/blogs/training-and-certification/september-2026-new-offerings/)称正式版计划于 **2027 年 1 月 14 日**开考，但上游核验时[预约页](https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/)仍显示日期待定。预约前核实语言、日期和形式。AWS 助理级考试标准标价为 **150 美元**。

先做 **24 题的诊断测验**，综合项目完成后再做**两套各 85 题、170 分钟的模拟卷**。题量和时长对应测试版，不代表正式版安排。课程多选题有**四个选项**，AWS 则有**五个或更多**。练习成绩是原始得分百分比，并非 AWS 量表分数。详见[来源与范围核验记录](research/source-verification-ledger.md#mla-c02)。

### 安全专项

[SCS-C03 路线](tracks/scs-c03.json)包含六节共享基础课和 17 节安全课（240–256）。先做[18 题诊断测验](assessments/scs-c03/diagnostic.json)，最后完成[证据包综合项目](lessons/256-security-specialty-capstone/docs/zh.md)和[65 题全真模拟考试](assessments/scs-c03/mock-01.json)，模拟考试限时 170 分钟。

模拟卷用整数题量近似官方领域权重，检测、事件响应、基础设施安全、身份和访问管理、数据保护及治理分别有 10、9、12、13、12、9 题。模拟卷每题都计入原始分，正式考试有 15 道不计分题，还包含模拟卷未覆盖的排序和匹配题。

### AI 商业策略师

[AIB-C01 路线](tracks/aib-c01.json)从[第 80 课](lessons/80-aib-exam-and-decision-brief/docs/zh.md)开始，包含 13 题诊断测验、85 题原创测试版模拟考试和战略备忘录综合项目。这条路线面向业务工作，不要求先修 AWS 基础课或配置服务。测试版和正式考试的区别见[来源核验记录](research/aib-c01-source-verification.md)。

### 解决方案架构师助理级

[SAA-C03 路线](tracks/saa-c03.json)包括七节共享基础课和 22 节架构课（100–121），涵盖模型服务、RAG 数据摄取与检索、加速器成本决策。先完成[诊断测验](assessments/saa-c03/diagnostic.json)，对照[服务术语表](saa-c03-glossary.md)学习，再部署和移除本地 [MCP 检索服务](lessons/121-mcp-service-capstone/docs/zh.md)，最后参加[全真模拟考试](assessments/saa-c03/mock-01.json)。

模拟考试包含 20 道安全题、16 道韧性题、16 道性能题和 13 道成本优化题，近似对应官方大纲权重。模拟题全部计入原始练习分，正式考试则有 15 道不计分题。

### 云运维工程师助理级

准备 SOA-C03 时，先读[云运维工作流](lessons/200-cloudops-operator-workflow/docs/zh.md)，再结合[考试大纲](tracks/soa-c03.json)和[服务术语表](tracks/soa-c03-service-glossary.md)学习。

### DevOps 工程师专业级

[DOP-C02 路线](tracks/dop-c02.json)包括七节共享基础课和十四节专门课程（220–233），以 RAG 工作负载的发布与运维为主线。先读[服务速查](lessons/220-dop-orientation-and-glossary/docs/zh.md)，最后[演练推理服务的发布和恢复](lessons/233-devops-release-capstone/docs/zh.md)。

### 数据工程师助理级

[DEA-C01 路线](tracks/dea-c01.json)用 AI 数据流水线串联考点：捕获语料变更、准备模型特征与评估日志、核对加速器推理费用，最后发布受治理的 RAG 语料库。从[第 175 课](lessons/175-dea-exam-blueprint/docs/zh.md)起步，以[离线 RAG 综合项目](lessons/199-rag-data-pipeline-capstone/docs/zh.md)收尾。

### 开发者助理级（DVA-C03）

先完成共享基础课 00–03、06、08，再按下列顺序学习考试专项内容。所有实验都只在本地模拟 AWS 的行为。

- [130 · 读懂 DVA-C03 开发者考试大纲](lessons/130-dva-c03-exam-map/docs/zh.md)
- [131 · 用队列、主题和事件解耦组件](lessons/131-decoupling-and-event-patterns/docs/zh.md)
- [132 · 用退避和幂等机制安全重试 SDK 调用](lessons/132-sdk-retries-and-idempotency/docs/zh.md)
- [133 · 用 API Gateway 校验请求、转换数据和管理阶段](lessons/133-api-gateway-validation-and-stages/docs/zh.md)
- [134 · 用 Kinesis Data Streams 处理有序数据流](lessons/134-streaming-data-with-kinesis/docs/zh.md)
- [135 · 配置 Lambda 函数并访问私有资源](lessons/135-lambda-configuration-and-vpc/docs/zh.md)
- [136 · 按事件来源处理 Lambda 调用失败](lessons/136-lambda-event-sources-and-failures/docs/zh.md)
- [137 · 选择数据存储并按键查询 DynamoDB](lessons/137-dynamodb-keys-and-access-patterns/docs/zh.md)
- [138 · 缓存读取结果，规划数据过期时间](lessons/138-caching-and-data-lifecycle/docs/zh.md)
- [139 · 验证用户身份并授权调用 AWS](lessons/139-application-auth-and-federation/docs/zh.md)
- [140 · 加密数据，保护密钥和个人信息](lessons/140-encryption-and-sensitive-data/docs/zh.md)
- [141 · 保护调用托管 AI 服务的应用](lessons/141-securing-ai-service-integrations/docs/zh.md)
- [142 · 打包函数，按环境管理配置](lessons/142-packaging-and-environment-config/docs/zh.md)
- [143 · 用事件、模拟接口和 AI 辅助工具做测试](lessons/143-tests-events-and-ai-assisted-development/docs/zh.md)
- [144 · 构建容器镜像并部署到 ECS 和 EKS](lessons/144-container-images-and-orchestration/docs/zh.md)
- [145 · 用基础设施即代码与 CodePipeline 发布应用](lessons/145-iac-and-pipelines/docs/zh.md)
- [146 · 安全切换流量与自动回滚](lessons/146-deployment-strategies-and-rollback/docs/zh.md)
- [147 · 从日志、追踪和部署输出定位根因](lessons/147-root-cause-analysis/docs/zh.md)
- [148 · 接入日志、指标、追踪和健康检查](lessons/148-observability-and-alerts/docs/zh.md)
- [149 · 综合项目：调优并发与性能，验证上线准备](lessons/149-performance-and-readiness-capstone/docs/zh.md)
