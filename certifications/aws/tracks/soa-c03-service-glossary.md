# SOA-C03 服务名称速查

上游于 2026 年 12 月 13 日核对了 [SOA-C03 涉及的 AWS 服务清单](https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/soa-03-in-scope-services.html)。下表用于辅助学习，未列出所有可能考查的服务。请先想清楚运维人员要解决的问题。

| 简称 | 官方名称 | 运维决策 |
|---|---|---|
| CloudWatch | Amazon CloudWatch | 衡量工作负载信号、排查日志、评估阈值和告警状态。 |
| CloudTrail | AWS CloudTrail | 确定受支持的 API 操作发生的时间、执行主体和涉及的资源。 |
| EventBridge | Amazon EventBridge | 筛选事件并路由到修复或审批工作流。 |
| SSM | AWS Systems Manager | 在托管节点上运行命令、分阶段打补丁，或编排运维手册。 |
| EC2 | Amazon Elastic Compute Cloud | 运维实例，区分单台实例的限制与挂载卷的限制。 |
| EBS | Amazon Elastic Block Store | 衡量卷延迟、每秒输入输出次数（IOPS）和吞吐量，管理快照与恢复。 |
| Auto Scaling | Amazon EC2 Auto Scaling （适用于 EC2 实例组） | 根据负载调整期望容量，同时检查预热、配额及资源放置。 |
| ELB | Elastic Load Balancing | 把流量发送到健康目标，确认协议和就绪条件。 |
| RDS | Amazon Relational Database Service | 区分故障转移、读取扩展和时间点恢复；根据连接负载判断是否适用 RDS Proxy。 |
| Backup | AWS Backup | 制定保护计划并留存副本，在目标账户和区域中试恢复。 |
| CloudFormation | AWS CloudFormation | 预览资源操作，识别支持检测的配置漂移，检查删除或替换策略。 |
| ECS / EKS / ECR | Amazon Elastic Container Service / Amazon Elastic Kubernetes Service / Amazon Elastic Container Registry | 区分部署与就绪故障，以及镜像仓库访问或镜像本身的问题。 |
| Config | AWS Config | 将受支持且有记录的资源配置与规则比较。 |
| IAM Access Analyzer | AWS Identity and Access Management Access Analyzer | 根据所定义的信任区域审查分析出的访问权限。 |
| GuardDuty / Inspector / Macie | Amazon GuardDuty / Amazon Inspector / Amazon Macie | 区分威胁发现、工作负载漏洞评估和 S3 敏感数据发现。 |
| KMS | AWS Key Management Service | 确认密钥状态及目标加解密操作的授权。 |
| ACM | AWS Certificate Manager | 管理符合条件的证书，确认 TLS 连接在哪个端点终止。 |
| S3 | Amazon Simple Storage Service | 管理对象，保护对桶及其数据的访问。 |
| VPC | Amazon Virtual Private Cloud | 检查子网路由、有状态安全组和无状态网络访问控制列表。 |
| PrivateLink | AWS PrivateLink | 通过恰当的端点私下连接到受支持的服务。 |
| Route 53 | Amazon Route 53 | 检查 DNS 权威来源、托管区域范围、健康评估和缓存的应答。 |
| CloudFront | Amazon CloudFront | 比较边缘和源站的行为，检查缓存键与源站授权。 |

SOA-C03 对应云运维工程师助理级（CloudOps Engineer - Associate），此前的名称为 SysOps Administrator - Associate。请以 SOA-C03 预约页面和指南为准，别把 SOA-C02 的服务清单当成当前版本。
