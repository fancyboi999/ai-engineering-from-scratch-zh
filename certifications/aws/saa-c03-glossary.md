# SAA-C03 服务名称速查

考试指南版本为 SAA-C03，上游于 2026 年 12 月 13 日核验。AWS 在试题里可能使用服务简称。对比新版或改名的认证前，先读[官方服务名称说明](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/saa-service-mentions.html)和共享基础课[考试指南与版本](lessons/00-exam-guides-and-versions/docs/zh.md)。

| 简称 | 全称 | 需要分清的概念 |
|---|---|---|
| IAM | AWS Identity and Access Management | 信任策略决定谁能担任角色，权限策略决定角色能做什么。 |
| STS | AWS Security Token Service | 签发临时凭证，不创建永久访问密钥。 |
| Identity Center | AWS IAM Identity Center | 员工访问身份与应用运行时身份相互独立。 |
| Organizations / SCP | AWS Organizations / service control policy | SCP 限定可用权限的上界，不授予权限。 |
| KMS | AWS Key Management Service | 密钥授权和对象授权是两回事。 |
| VPC | Amazon Virtual Private Cloud | 路由、防火墙和服务权限分别决定不同的访问条件。 |
| PrivateLink | AWS PrivateLink | 无须打通两个 VPC 的全部路由，就能私下连接服务。 |
| S3 | Amazon Simple Storage Service | 提供对象存储，不是挂载式 POSIX 文件系统。 |
| EBS | Amazon Elastic Block Store | 在单个可用区内为挂载它的工作负载提供块存储。 |
| EFS | Amazon Elastic File System | 为 Linux 工作负载提供共享文件访问。 |
| ALB / NLB | Application Load Balancer / Network Load Balancer | 前者支持 HTTP 路由，后者面向传输层场景。 |
| WAF / Shield | AWS WAF / AWS Shield | 请求过滤和 DDoS 防护应对不同问题。 |
| CloudFront | Amazon CloudFront | 分发内容并在边缘缓存，区别于 Global Accelerator。 |
| Route 53 | Amazon Route 53 | 路由更改后，DNS 响应仍可能被缓存。 |
| Global Accelerator | AWS Global Accelerator | 提供静态入口地址和路由，不缓存内容。 |
| Transit Gateway | AWS Transit Gateway | 采用中心辐射式路由；VPC 对等连接是点对点的，路由不可传递。 |
| EC2 / Auto Scaling | Amazon Elastic Compute Cloud / Amazon EC2 Auto Scaling | 前者提供计算实例，后者通过策略调整实例群容量。 |
| Lambda | AWS Lambda | 用于执行函数；预留并发和预置并发不是一回事。 |
| ECS / Fargate | Amazon Elastic Container Service / AWS Fargate | ECS 编排任务，Fargate 提供托管的无服务器计算容量。 |
| SQS / SNS | Amazon Simple Queue Service / Amazon Simple Notification Service | 前者是工作队列，后者按发布订阅模式分发消息。 |
| EventBridge / Step Functions | Amazon EventBridge / AWS Step Functions | 分别负责事件路由和有状态的工作流协调。 |
| RDS / Aurora | Amazon Relational Database Service / Amazon Aurora | 核实数据库引擎、写入节点、只读副本和故障转移拓扑。 |
| RDS Proxy | Amazon RDS Proxy | 提供连接池，不为查询建立索引。 |
| DynamoDB / GSI | Amazon DynamoDB / global secondary index | 按键值访问模式设计；GSI 读取采用最终一致性。 |
| Kinesis Data Streams / Firehose | Amazon Kinesis Data Streams / Amazon Data Firehose | 前者保留数据供回放，后者先缓冲再投递。 |
| Glue / Athena | AWS Glue / Amazon Athena | 分别负责数据集成，以及在受支持的数据源上运行查询。 |
| CloudWatch / CloudTrail | Amazon CloudWatch / AWS CloudTrail | 分别记录工作负载遥测数据和 AWS API 活动。 |
| Budgets | AWS Budgets | 费用通知不会立即强制停止工作负载。 |

还要区分 **AZ**（可用区）、**RPO**（可接受的数据丢失时间窗口）和 **RTO**（可接受的恢复时长）。SAP-C02 更新至 C03、DVA-C02 更新至 C03、MLA-C01 更新至 C02、CloudOps 认证更名和机器学习专项停考等信息，见[版本核验记录](research/source-verification-ledger.md)。
