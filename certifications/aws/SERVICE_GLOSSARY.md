# AIF-C01 服务术语表

配合官方[考试范围内的服务清单](https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/aif-01-in-scope-services.html)使用。下列简称是阅读提示，不保证一定会考到。真实实验前应核实相应区域当前支持的功能与价格。

| 简称 | 官方名称 | 识别要点 |
| --- | --- | --- |
| Bedrock | Amazon Bedrock | 提供托管的基础模型访问方式和构建生成式 AI 应用的工具。 |
| Knowledge Bases | Amazon Bedrock Knowledge Bases | 托管检索，帮助用外部资料为回答提供依据。 |
| Guardrails | Amazon Bedrock Guardrails | 为模型输入和输出配置防护，不是 IAM，也不是合规认证。 |
| Prompt Management | Amazon Bedrock Prompt Management | 保存、比较 prompt 并管理版本。 |
| AgentCore | Amazon Bedrock AgentCore | 用于部署和运行 AI agent；AIF-C01 的安全领域提及身份与策略能力。 |
| SageMaker AI | Amazon SageMaker AI | 构建、训练和部署机器学习模型。旧资料可能将这些功能称为 SageMaker。 |
| Clarify | Amazon SageMaker Clarify | 分析偏差和模型可解释性。 |
| Quick | Amazon Quick (产品页面称为 AWS Quick) | 在托管 AI 工作区中，利用接入的资料开展调研、编写报告等工作。 |
| Kiro | Kiro | AI 辅助开发环境。 |
| Strands | Strands Agents | 构建 agent 的 SDK。 |
| JumpStart | Amazon SageMaker JumpStart | 在 SageMaker AI 中查找并部署受支持的预训练模型。 |
| Textract | Amazon Textract | 从文档中提取文本和结构化信息。 |
| Transcribe | Amazon Transcribe | 把录音中的语音转写为文字。 |
| Polly | Amazon Polly | 将文字合成为语音。 |
| Comprehend | Amazon Comprehend | 从文本中分析情感、实体等信息。 |
| Translate | Amazon Translate | 在受支持的语言之间翻译文本。 |
| Rekognition | Amazon Rekognition | 分析图像和视频。 |
| S3 | Amazon Simple Storage Service | 存储对象，包括获批的文档和数据文件。 |
| EC2 | Amazon Elastic Compute Cloud | 配置虚拟机。 |
| Lambda | AWS Lambda | 运行事件驱动的函数，无须管理服务器。 |
| IAM | AWS Identity and Access Management | 通过身份、角色与策略控制访问。 |
| KMS | AWS Key Management Service | 管理加密密钥。 |
| PrivateLink | AWS PrivateLink | 从 VPC 通过私有网络访问受支持的服务。 |
| Macie | Amazon Macie | 发现存储在 S3 中的敏感数据。 |
| CloudTrail | AWS CloudTrail | 记录受支持的 AWS 活动，供审计使用。 |
| CloudWatch | Amazon CloudWatch | 查看运行指标、日志和告警。 |
| Config | AWS Config | 跟踪受支持的资源配置并评估规则。 |
| Artifact | AWS Artifact | 查阅符合条件的 AWS 合规报告和协议。 |
| Budgets | AWS Budgets | 对照预算监控成本或用量，并配置告警。 |
| Cost Explorer | AWS Cost Explorer | 查看和分析 AWS 成本与使用情况。 |

## 考试版本速查

考试代码不是服务名称。本路线采用 **AIF-C01，指南 1.2 版**。使用其他路线的旧版第三方资料前，请核对相应 AWS 考试页面。解决方案架构师专业级于 2026 年 11 月 17 日从 SAP-C02 过渡到 SAP-C03；开发者助理级于 2026 年 12 月 1 日从 DVA-C02 过渡到 DVA-C03。机器学习工程师助理级 MLA-C02 接替 MLA-C01，截至 2026 年 12 月 13 日仍处于测试版，计划于 2027 年初开放正式考试。系统运维管理员助理级已改名为云运维工程师助理级。机器学习专项于 2026 年 3 月 31 日停考。旧考试的题目未必适用于新大纲。

AWS 的版本对比和过渡公告见[共享来源核验记录](research/source-verification-ledger.md)。
