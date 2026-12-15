# 来源核验：AWS 认证 DevOps 工程师专业级

上游于 2026 年 12 月 13 日通过 Exa 对照 AWS 官方指南与考试页面核验。网页指南题为 **DOP-C02**，对应 PDF 的页脚标明 **1.6 版**。AWS 还保留了旧的 1.0 版 PDF。本路线以当前网页指南为考试范围依据，以 1.6 版 PDF 确认修订号。

| 官方来源 | 核验依据 |
|---|---|
| [DOP-C02 网页指南](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html) | 考试代码和大纲权重；65 道计分题以及 10 道不标明的不计分题；量表分数 100–1,000 分，最低通过分为 750 分；建议具备两年以上 AWS 运维经验，并熟悉软件开发生命周期和脚本编写。 |
| [DOP-C02 考试指南 PDF](https://d1.awsstatic.com/training-and-certification/docs-devops-pro/AWS-Certified-DevOps-Engineer-Professional_Exam-Guide.pdf) | 页脚标明版本为 1.6，考试代码为 DOP-C02。 |
| [AWS 认证及预约页面](https://aws.amazon.com/certification/certified-devops-engineer-professional/) | 75 题、180 分钟，标价 300 美元，Pearson VUE 考试中心或在线考试，有效期三年。该页另列有服务简称表。 |
| [领域 1：软件开发生命周期自动化](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain1.html) | 22%。任务 1.1–1.4：流水线、自动化测试、产物和部署策略。 |
| [领域 2：配置管理与基础设施即代码](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain2.html) | 17%。任务 2.1–2.3：基础设施生命周期、账户接入和治理、大规模自动化。 |
| [领域 3：弹性云解决方案](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain3.html) | 15%。任务 3.1–3.3：高可用、可扩展方案、按恢复时间目标（RTO）和恢复点目标（RPO）自动恢复。 |
| [领域 4：监控和日志](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain4.html) | 15%。任务 4.1–4.3：采集与保留、日志和指标分析、监控自动化。 |
| [领域 5：事故和事件响应](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain5.html) | 14%。任务 5.1–5.3：事件源和路由、事件驱动变更、故障排查。 |
| [领域 6：安全与合规](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain6.html) | 17%。任务 6.1–6.3：大规模 IAM、自动化安全控制和数据保护、安全监控与审计。 |
| [考试范围内的 AWS 服务](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/dop-02-in-scope-services.html) | 本路线服务术语表所依据的 AWS 范围清单。课程只选取部分服务，确切名称请参考官方清单和考试帮助。 |

上游在 2026 年 12 月 13 日通过 Exa 查阅 AWS 文档核对了下列工作负载示例。它们是运维场景，不是 DOP-C02 新增考点。

| 官方来源 | 场景核验 |
|---|---|
| [SageMaker AI 部署防护措施](https://docs.aws.amazon.com/sagemaker/latest/dg/deployment-guardrails.html) | 符合条件的推理端点支持蓝绿部署中的金丝雀和线性流量切换。 |
| [Bedrock 知识库](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html) | 客户管理的知识库可以选用 OpenSearch Serverless 作为向量存储。 |
| [基于 SQS 的 EC2 自动扩缩容](https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html) | 跟踪目标可以选用每个实例的积压量，而不必使用原始的队列深度。 |
| [Bedrock 的 CloudWatch 指标](https://docs.aws.amazon.com/bedrock/latest/userguide/monitoring-cw.html)、[SageMaker AI 的 CloudWatch 指标](https://docs.aws.amazon.com/sagemaker/latest/dg/monitoring-cloudwatch.html) | Bedrock 报告词元数；SageMaker AI 的 GPU 端点会报告 GPU 利用率。 |

路线清单保留了指南中公开的任务说明作为学习目标。全真模拟考试按领域 1–6 分别设置 17、13、11、11、10、13 道原创题目，共 75 题，近似匹配 AWS 计分内容的权重。练习中每题均计分，课程原始得分率不是 AWS 量表分数。课程多选题采用四个选项，AWS 指南说明正式多选题提供五个或更多选项。
