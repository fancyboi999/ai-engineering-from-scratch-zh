# DEA-C01 考试大纲与服务术语表

> 用考试大纲决定练习重点，不要用它猜及格百分比。

**类型：** 动手构建
**语言：** Python
**前置要求：** 无
**预计时间：** ~45 分钟

## 学习目标

- 区分计分题数和实际作答题数
- 按照四个领域的权重分配练习量
- 根据职责识别各项服务
- 预约前查看最新版指南

## 制定决策

AWS 认证数据工程师（助理级，DEA-C01）考试为时 130 分钟，有 65 道单选和多选题。其中 50 题计分，另有 15 题不计分，考试时不会标明哪些题不计分。AWS 标示的考试费为 150 美元，证书有效期为三年。上游在 2026 年 12 月 13 日核对了英文版[考试指南](https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01.html)与[修订记录](https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/dea-01-revisions.html)，其中修订版 1.2 发布于 2026 年 11 月 26 日。在 [AWS 预约页面](https://aws.amazon.com/certification/certified-data-engineer-associate/)确认当地价格、语言和考试方式。指南的发布日期并不等于承诺的生效日期。

在计分内容中，数据摄取与转换占 34%，数据存储管理占 26%，数据运维与支持占 22%，数据安全与治理占 18%。按 50 道计分题估算，四个领域分别对应 17、13、11、9 题。这只是安排练习的例子，不能用它来辨认哪些题不计分。本课程的模拟考试会对每道题评分。AWS 使用换算分数，分值范围为 100 至 1,000 分，最低通过分数为 720 分。无论是 72% 还是本地测出的其他正确率，都不是官方的及格线。

用内部客服助手作为贯穿练习的场景：捕捉语料库里的文档编辑；规范化输入以便生成嵌入向量；验证新索引是否可以发布；证明仅限员工查看的段落不会出现在面向公众的 prompt 里。分配练习时间之前，先把这四项决策对应到 DEA 的四个领域。

### 服务名称速查表

AWS 说明，英文考试会使用部分服务的简称，并在帮助页面提供名称列表。可以通过下表回忆不同服务的职责。请查阅[考试范围内的服务列表](https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/dea-01-in-scope-services.html)了解当前范围，注意该列表并非穷举。

| 简称 | AWS 服务及其在本课中的职责 |
|---|---|
| S3 | Amazon Simple Storage Service：基于对象存储的数据湖，保存原始和整理过的数据 |
| Glue、Data Catalog | AWS Glue 运行集成作业，AWS Glue Data Catalog 保存表的元数据 |
| Lake Formation | AWS Lake Formation：管理已注册的数据湖中数据的访问授权 |
| Athena、Redshift | Amazon Athena 可以用 SQL 查询数据，无需管理服务器；Amazon Redshift 是托管分析型数据仓库 |
| EMR | Amazon EMR：提供包括 Spark 在内的托管大数据处理平台 |
| Kinesis Data Streams、Firehose | Amazon Kinesis Data Streams 保留可重放的记录；Amazon Data Firehose 缓冲数据并投递到目的地 |
| MSK、Flink | Amazon Managed Streaming for Apache Kafka 和 Amazon Managed Service for Apache Flink，分别托管 Kafka 和 Flink |
| DMS | AWS Database Migration Service：提供全量加载及受支持的变更数据捕获 |
| MWAA、Step Functions | Amazon Managed Workflows for Apache Airflow 托管工作流；AWS Step Functions 编排状态机 |
| CloudWatch、CloudTrail | Amazon CloudWatch 采集运维遥测数据；AWS CloudTrail 记录 API 活动 |
| IAM、KMS、Macie | AWS Identity and Access Management 管理身份与访问；AWS Key Management Service 管理密钥；Amazon Macie 发现 S3 中的敏感数据 |
| RDS、Aurora、DynamoDB | Amazon Relational Database Service 关系数据库服务、Amazon Aurora 关系数据库引擎系列，以及 Amazon DynamoDB 键值和文档数据库 |
| Bedrock | Amazon Bedrock 托管基础模型能力；本路线只在本地准备检索输入 |

### 模型边界

分配器只模拟学习预算。它不假设每场考试都抽取相同的任务，不推断 AWS 怎样让不同试卷的分数可比，也不会通过随意排除答错的题目抬高分数。指南涵盖向量概念，但实际执行机器学习训练和推理不在范围内。

示例只用合成数据和 Python 标准库，无需 AWS 账号、SDK、凭据或网络连接。这是社区独立编写的课程，不隶属于 AWS，也未获其认可、赞助或授权。服务的具体行为请查阅文中链接的公开文档。下面的模型用于练习决策规则，并不复现托管服务的内部实现。

## 交互实验

```figure
aws-175-dea-exam-blueprint
```

选择场景前，先预测各自的结果。指出决定结果的输入，再与实践实验中的样例对照。选择器显示的是固定样例的观测结果，修改本地样例只会影响 Python 实验，不会改变这里的图。

- **全套练习卷：** `[65]` → `[22,17,14,12]`。按最大余数法分配剩下的两个题位。
- **计分题示例：** `[50]` → `[17,13,11,9]`。各领域的分配结果恰好都是整数。
- **十次 RAG 练习：** `[10]` → `[3,3,2,2]`。按余数大小，存储和治理领域优先获得剩余名额。

## 实践实验

在本课目录下运行：

```bash
python3 code/main.py
```

分别为 10、50 和 65 个题位运行分配器。再将预算改为 25，独立核对总数。解释为什么对每个格子分别四舍五入，不能替代对总数的核对。为每个领域找出一条指南中的任务描述，并指出在本路线的哪一课练习它。

编辑样例前，先写下预期结果。如果实际结果不同，找出你的理解与程序实现第一次出现分歧的输入或判断条件。然后为新场景补充测试，这样以后修改实现的学员要么保留这条规则，要么明确修订它。

## 交付产物

将[决策记录](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/175-dea-exam-blueprint/outputs/decision-record.md)复制到 `learning-artifacts/aws/175-dea-exam-blueprint-decision-record.md`。记录原始实验和你运行的变体。保存输入、预期决策与实际决策，还要写清哪项假设一旦不成立，对决策的影响最大。只在产物中使用合成值，不要写入账号标识、真实记录内容或私有数据。

用四行列出计划，写明预算份额、指南中的任务编号，以及你准备用来证明技能的产物。在安排考试前，另定一个日期重新检查考试指南。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

样例会保持题数总和不变，并覆盖余数相等和预算很小的情况。传入预算必须是非负整数。补充无效输入测试时，要把非法预算和题位为零的有效计划区分开。

将默认用例与图中的结果对照，并保存新增变体的输出。如果检查失败，把差异记在决策记录中，不要为迎合当前实现而修改预期值。测试只能证明离线模型的行为，无法验证云配置、权限、吞吐量或费用，也不能证明方案已经满足生产要求。

## 综合项目关联

用综合项目分别证明四项能力：可安全重放的摄取、受治理的存储布局、可测量的质量检查，以及确认合法访问确实获准的授权测试。跑通一条流水线并不代表四个领域的准备程度完全相同。
