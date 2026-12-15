# 组织日志记录与排查

> 检测能否奏效取决于日志是否到位。先设计投递路径，再逐环节验证。

**类型：** 动手构建
**语言：** Python
**前置要求：** 240 SCS-C03 考纲与学习计划、02 账户与区域
**预计时间：** 约 45 分钟

## 学习目标

- 设计带完整性和加密控制的全组织 CloudTrail 跟踪
- 判断哪些敏感资源除了管理事件还需要记录数据事件
- 按固定顺序检查投递路径，排查日志缺失
- 对照证据要求检查保留期
- 列出 SCS-C03 要求关联的日志来源

## 如何做决策

一个源文件消失后，客服助手的索引开始返回过时政策。调查人员需要证据，弄清哪个主体在什么时候删除了对象。要为相应语料库存储桶启用 S3 对象数据事件，别把记录对象访问的 CloudTrail 证据和模型调用日志混为一谈，也别默认任何事件流都应该保留原始提示词。

安全团队接手了一个有 12 个账户的组织。审计人员要求证明上季度是谁从政策语料库存储桶删除了对象。团队只在一个账户中找到一条单区域 CloudTrail 跟踪，既无摘要文件也没记录数据事件。它只记录管理事件，但 S3 对象删除属于数据事件。团队只能回答“我们无法证明”。SCS-C03 任务 1.2 要求设计并实施日志记录方案，任务 1.3 要求排查问题。本课用一个模拟检查程序练习这两项技能。

### 为整个组织统一设计跟踪

通过管理账户或委派管理员账户创建[组织跟踪](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html)，记录各成员账户的事件。使用多区域跟踪，即使是不常用的区域，活动也能留下记录。开启[日志文件完整性验证](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-validation-intro.html)后，CloudTrail 会写入摘要文件，以便证明日志文件在投递后是否遭到修改或删除。需要独立控制谁有权解密时，使用客户管理的 AWS KMS 密钥加密日志对象。将其存入专用日志归档账户，不让工作负载管理员删除。

管理事件记录控制面操作，例如创建角色或更改存储桶策略。数据事件记录对资源的操作，例如读取或删除 S3 对象、调用 Lambda 函数。数据事件默认不记录，启用后会增加费用，应为保存敏感数据或证据的资源有选择地开启。实验的 `data_event_gaps` 会对比敏感存储桶和跟踪选中的存储桶。

### 认识其他来源

SCS-C03 任务 1.2 不只涉及 CloudTrail。VPC 流日志和中转网关流日志记录 IP 流量元数据，不记录数据包正文。Route 53 Resolver 查询日志记录从 VPC 发出的 DNS 查询。CloudWatch Logs 保存应用和服务日志，支持通过订阅筛选器进行流式传输。[Amazon Security Lake](https://docs.aws.amazon.com/security-lake/latest/userguide/what-is-security-lake.html) 将安全数据集中到基于 S3 的数据湖，并按开放网络安全架构框架（OCSF）规范化，方便 Athena 或 OpenSearch 按公共字段名关联多个来源。指南还列出了用于可视化的 Amazon Managed Grafana。要清楚各个来源能回答什么问题：谁调用了 API，哪些 IP 有过通信，解析过哪些域名，或应用执行了哪些操作。

### 按投递顺序排查

日志停止到达时，按顺序检查投递路径，在第一个出错环节停下。实验中的 `diagnose_missing_logs` 采用以下顺序：

1. 跟踪是否启用了日志记录？
2. 目标存储桶策略是否允许 CloudTrail 服务主体写入？
3. 如果跟踪使用 KMS 密钥，密钥策略是否允许 CloudTrail 使用该密钥？
4. 是否实际选中了所需事件类型，如数据事件？
5. 最后再查看时间窗口和区域。

这样能避免常见误区：明明是密钥策略的问题，却扩大了存储桶策略的权限。每次修复都应附上反向测试，证明改动没有让其他人获得读写日志的权限。

### 保留期要看需求，不能照搬默认值

每个日志来源都有自己的保留设置：跟踪对象使用 S3 生命周期规则，CloudWatch Logs 按日志组设置，Security Lake 也有自己的设置。先明确证据要求，例如审计需要保留一年，再逐项核对。实验中的 `retention_days_short` 列出实际保留期短于要求的来源。即便 CloudTrail 日志还在，流日志保留期太短也会让关联分析无从做起。

## 交互实验

```figure
aws-241-organization-logging-and-log-troubleshooting
```

依次选择日志缺失的症状，在查看结果前预测首个失败的检查。对比跟踪停止、存储桶策略缺口和密钥策略缺口。图中只使用模拟状态，不查询 AWS 账户。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例报告一处跟踪缺口、一个未记录数据事件的敏感存储桶和一次密钥策略失败。依次做三处修改，每次都先预测结果：将 `log_file_validation` 设为 true，将 `policy-corpus` 加入数据事件列表，将 `key_policy_allows_service` 设为 true。接着将 `bucket_policy_allows_service` 设为 false，确认诊断结果转到更早的环节。

写下这个顺序为什么对语料库删除调查很重要。如果日志记录中断了一周，之后再怎么修复也找不回当时的事件。

## 交付产物

将[日志覆盖检查表](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/241-organization-logging-and-log-troubleshooting/outputs/logging-coverage-checklist.md)复制到 `learning-artifacts/aws/`，以一个模拟组织为例填写完整。

- 各来源的覆盖范围、目标、加密、保留期和完整性证据
- 批准各日志路径变更的负责人
- 一个日志缺失诊断，包括首个失败的检查和反向测试

账户 ID、存储桶名和密钥一律使用模拟数据。保持仓库内的检查表原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查完整跟踪是否没有缺口、是否指出缺失的验证设置、是否找到数据事件缺口、诊断是否遵循投递顺序，以及是否列出了保留期过短的来源。还可以补一个测试：跟踪覆盖多个区域，却不是组织跟踪。

## 综合项目关联

综合项目的证据包需要包含日志部分。复用检查表，展示组织跟踪设置、证据存储桶的数据事件选择，以及满足要求的保留期。下一课的检测工作以这些日志已经生成并集中送达为前提。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
