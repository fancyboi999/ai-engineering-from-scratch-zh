# MLA-C02 的 AWS 服务名称速查表

[MLA-C02 指南](https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/mla-02-service-mentions.html)说明，部分 AWS 服务会用简称出现。要结合上下文理解，弄清服务的技术作用比记品牌更重要。本表涵盖路线中的主要服务，其他服务请查阅[官方考试范围清单](https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/mla-02-in-scope-services.html)。

| 看到的名称 | 全称或含义 | 为什么要区分 |
|---|---|---|
| S3、S3 Glacier | Amazon Simple Storage Service；S3 归档存储类或指南列出的归档服务 | 将原始对象和整理后的数据集分开保存，并检查取回归档记录的要求。 |
| Kinesis、Data Firehose、Managed Service for Apache Flink | Kinesis 流服务、托管投递、托管有状态流处理 | 可重放的持久数据流、先缓冲再向目的地投递、带状态的窗口计算分别解决不同问题。 |
| Glue、Glue Data Quality、Athena、Lake Formation | 编目和数据集成、数据质量规则、SQL 查询、数据湖治理 | 数据结构、验证、查询和访问策略是不同的职责。 |
| OpenSearch Service、搭配 pgvector 的 RDS | Amazon OpenSearch Service；使用 pgvector 扩展且受支持的 Amazon RDS for PostgreSQL 部署 | 比较搜索和过滤与关系数据访问模式的区别。原始对象仍需权威存储。 |
| SageMaker AI | Amazon SageMaker AI | 区分机器学习开发与托管服务和具体功能，如 Processing、Feature Store、Model Registry、Pipelines、Model Monitor。 |
| Bedrock | Amazon Bedrock | 托管的基础模型访问、支持的定制能力、Knowledge Bases、Guardrails 和 Prompt Management 各有用途，不能互相替代。 |
| AgentCore | Amazon Bedrock AgentCore | Runtime 托管执行，Gateway 连接支持的工具，Memory 按配置管理状态。agent 状态不能用于授予权限。 |
| EventBridge、Step Functions、MWAA | Amazon EventBridge、AWS Step Functions、Amazon Managed Workflows for Apache Airflow | 区分事件路由和调度、执行托管工作流，以及运行已有的 Airflow 有向无环图。 |
| Lambda、ECR、ECS、EKS | AWS Lambda、Amazon Elastic Container Registry、Amazon Elastic Container Service、Amazon Elastic Kubernetes Service | 分别对应函数、容器镜像仓库、容器编排和托管 Kubernetes。 |
| CodeBuild、CodePipeline、CodeDeploy | AWS CodeBuild、AWS CodePipeline、AWS CodeDeploy | 执行构建、编排发布和部署到支持的目标是不同阶段。 |
| CloudWatch、CloudTrail、X-Ray | Amazon CloudWatch、AWS CloudTrail、AWS X-Ray | 运维遥测、API 审计历史和分布式追踪分别回答不同的事故排查问题。 |
| IAM、KMS、VPC | AWS Identity and Access Management、AWS Key Management Service、Amazon Virtual Private Cloud | 调用授权、密钥授权和网络路由需要独立判断。 |
| Secrets Manager、Inspector、Macie | AWS Secrets Manager、Amazon Inspector、Amazon Macie | 分别用于保护凭证、检测受支持工作负载中的漏洞，以及发现受支持 S3 来源中的敏感数据。 |
| Budgets、Cost Explorer | AWS Budgets、AWS Cost Explorer | 前者设置预算监控或动作，后者分析支出模式，两者都不能证明伸缩策略可满足推理时限。 |

先在 [AWS 共享服务速查课](lessons/01-aws-service-glossary/docs/zh.md)中了解基本术语。[MLA-C02 路线](tracks/mla-c02.json)会把这些名称放到具体决策和测试中练习。
