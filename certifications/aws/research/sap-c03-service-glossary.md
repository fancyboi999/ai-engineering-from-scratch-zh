# SAP-C03 服务名称速查表

学习 [SAP-C03 案例](../tracks/sap-c03.json) 时可在此查询简称。正式范围请参阅 [AWS 服务清单](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-in-scope-services.html)，该清单并非穷举。账户、安全和成本术语请先看 [AWS 公共术语课](../lessons/01-aws-service-glossary/docs/zh.md)。

| 简称 | AWS 服务或功能名称 | 选择依据 |
|---|---|---|
| SQS / SNS | Amazon Simple Queue Service / Amazon Simple Notification Service | 将任务持久化入队供消费者处理，或将一条通知扇出给多个订阅者。 |
| Kinesis / EventBridge | Amazon Kinesis Data Streams / Amazon EventBridge | 需要保留和回放数据流，还是按规则路由事件？ |
| Lambda / Step Functions | AWS Lambda / AWS Step Functions | 前者运行代码，后者协调持久化工作流和审批。 |
| ECS / EKS / ECR | Amazon Elastic Container Service / Amazon Elastic Kubernetes Service / Amazon Elastic Container Registry | 前两者用于运行容器或 Kubernetes，后者存储和扫描镜像制品。 |
| ALB / NLB | Application Load Balancer / Network Load Balancer | 分别按 HTTP 请求或传输层连接路由。 |
| VPC Lattice / Service Connect | Amazon VPC Lattice / Amazon ECS Service Connect | 跨受支持的边界建立应用网络，或为 ECS 提供服务发现和连接。 |
| Bedrock / Knowledge Bases / Guardrails | Amazon Bedrock and its Knowledge Bases and Guardrails capabilities | 托管模型推理、编排检索、筛查内容是三种不同的功能。 |
| AgentCore | Amazon Bedrock AgentCore | Runtime 托管 agent，Gateway 提供工具入口，Identity 支持凭据与身份流程。 |
| SageMaker AI | Amazon SageMaker AI | 训练和托管机器学习模型。已部署的预测模型应使用受支持的推理端点。 |
| IAM / STS / KMS | AWS Identity and Access Management / AWS Security Token Service / AWS Key Management Service | 分别控制操作授权、临时会话签发和密码学操作。 |
| Organizations / Control Tower | AWS Organizations / AWS Control Tower | 对账户分组并施加组织级控制，或治理多账户基础环境并纳管账户。 |
| SCP / RCP | Service control policy / resource control policy | 前者限制相关主体的权限上限，后者限制受支持资源的权限上限，两者都不授予访问权。 |
| CloudTrail / Config | AWS CloudTrail / AWS Config | 记录 API 活动，或跟踪受支持资源的配置并评估规则。 |
| WAF / Verified Access / Verified Permissions | AWS WAF / AWS Verified Access / Amazon Verified Permissions | 分别用于过滤 HTTP 流量、评估进入应用时的上下文、授权应用内操作。 |
| Direct Connect / TGW / Cloud WAN / PrivateLink | AWS Direct Connect / AWS Transit Gateway / AWS Cloud WAN / AWS PrivateLink | 分别提供专线连接、区域内中转、托管广域网连接和范围受限的私有服务访问。 |
| S3 / EBS / EFS | Amazon Simple Storage Service / Amazon Elastic Block Store / Amazon Elastic File System | 对象、块和共享文件接口不能互换。 |
| Aurora / DynamoDB | Amazon Aurora / Amazon DynamoDB | 托管关系数据库，或面向键的访问和条件写入。 |
| Glue / Athena / Lake Formation | AWS Glue / Amazon Athena / AWS Lake Formation | 编目和转换、查询数据，或管理受支持的数据湖访问。 |
| DMS / DataSync / Transform MGN | AWS Database Migration Service / AWS DataSync / AWS Transform MGN | 分别用于迁移兼容的数据库、移动文件和对象、原样迁移服务器。Transform MGN 的旧称是 AWS Application Migration Service。 |
| DRS / ARC / FIS | AWS Elastic Disaster Recovery / Amazon Application Recovery Controller / AWS Fault Injection Service | 分别用于复制受支持的服务器、协调流量恢复、在受控条件下测试故障。 |
| IaC / CDK / StackSets | Infrastructure as code / AWS Cloud Development Kit / AWS CloudFormation StackSets | 定义期望的资源、生成模板，或跨账户和区域部署栈。 |
| CloudWatch / X-Ray / Systems Manager | Amazon CloudWatch / AWS X-Ray / AWS Systems Manager | 分别用于观测运行信号、追踪请求和执行受控的运维任务。 |

**版本说明：** SAP-C02 使用至 2026 年 11 月 16 日。SAP-C03 从 2026 年 11 月 17 日开始使用，参阅[官方版本对比](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-comparison.html)。
