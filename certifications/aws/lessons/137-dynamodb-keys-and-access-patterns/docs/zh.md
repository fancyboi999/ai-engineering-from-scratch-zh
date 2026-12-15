# 选择数据存储并按键查询 DynamoDB

> 在 DynamoDB 中，选择什么键决定了哪些查询成本低。

**类型：** 动手构建
**语言：** Python
**前置要求：** 130 读懂 DVA-C03 开发者考试大纲
**预计时间：** 约 45 分钟

## 学习目标

- 根据访问模式选择 DynamoDB、RDS 或 Aurora、S3、ElastiCache
- 判断何时使用 GetItem、Query、二级索引或 Scan
- 解释强一致读取与最终一致读取的差别和容量成本
- 用条件写入避免更新丢失

## 如何做决策

RAG 助手要保存对话历史，并提供三类查询：按会话和时间戳找某一轮、取最近几轮来恢复模型上下文、找出用户评价为 `DOWN` 的回答供评测团队分析。此外还有原始文档、账单报表与缓存答案。写代码前，先逐项明确数据如何访问，再决定哪些适合 DynamoDB，以及怎样避免扫描整张表。

### 按访问模式选择存储

| 访问模式 | 存储 |
| --- | --- |
| 按键或键范围取会话记录和 prompt 元数据，要求延迟可预测 | Amazon DynamoDB |
| 需要跨表连接和临时 SQL 的 token 账单报表 | Amazon RDS 或 Amazon Aurora |
| 原始 PDF、文档分块文件和评测数据集 | Amazon S3 |
| 亚毫秒级读取缓存答案和会话状态 | Amazon ElastiCache |

考试不要求从头设计数据库模式，但会给出访问模式，让你选存储、配置表。向量相似度搜索是另一类问题，要考虑支持向量的存储。本课只处理 AI 应用同样离不开的按键查找。

### 键与操作

DynamoDB 表有分区键，也可以有排序键。`GetItem` 必须给完整主键，只返回一项。`Query` 要给出分区键等值条件，还能用排序键限制日期范围。`Scan` 先读取再过滤，即使最后丢掉大部分数据也得为读取付费。

全局二级索引（GSI）有自己的分区键和可选排序键，让你按 `feedback` 等其他属性查询。本地二级索引（LSI）和主表共用分区键，改用另一排序键，必须在建表时创建。

会话 ID 取值多，容易分散流量。若 `feedback` 只有 `UP` 与 `DOWN` 两种值，负载就可能过于集中。在高流量 GSI 上使用低基数分区键前，先阅读[分区键设计建议](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html)。

### 一致性与容量

默认读取是最终一致的，刚写入的内容可能稍后才可见。强一致读取能看到最新提交的写入，但 GSI 不支持强一致。

预置容量模式下，一项不超过 4 KB 的数据，每个读取容量单位（RCU）支持每秒一次强一致读取或两次最终一致读取。更大的项按 4 KB 逐档计费。把检索上下文或很长的答案全文都塞进每轮记录，会提高每次读取的开销。

### 条件写入

两名工程师同时读到版本 3 的 prompt 模板。一个批准上线，另一个准备停用。无条件写入会让第二次更新覆盖第一次，助手可能用到没人真正批准的版本。写入时附带 `version = :expected` 条件并递增版本号，第二次更新会报 `ConditionalCheckFailedException`，客户端要重新读取后再决定是否重试。这就是乐观锁。

### 模型的限制

模拟器只按属性名称规划读取，未模拟过滤表达式、分页、事务、单项大小限制或按需容量计价。

## 交互实验

```figure
aws-137-dynamodb-keys-and-access-patterns
```

先为每个查询选操作，再查看模拟器的计划。假设表中有一百万条记录，说明改用 Scan 会多读取多少无关数据。

## 实践实验

进入本课目录，在本地运行演示：

```bash
python3 code/main.py
```

演示为四类访问需求选择存储，在模拟会话表上安排三种读取，给 6 KB 的记录计算容量，并拒绝过时的模板更新。增加以 `conversationId` 和 `tokenCount` 为键的 LSI，规划按 token 数量筛选的强一致查询。

所有实验都在本地完成。改动参数前，写下输入、预期结果和判断依据。运行后把实际结果与预测对照。如果两者不同，先判断是自己理解有误，还是简化模型没有覆盖这种情况。这里使用固定的合成样例，相同输入再次运行应得到相同结果。

## 交付产物

把[访问模式表模板](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/137-dynamodb-keys-and-access-patterns/outputs/access-pattern-table.md)复制到 `learning-artifacts/aws/dva/`，另选一个模拟场景填写，不要照抄默认演示。记录以下信息：

- 用一句话写出各访问模式和对应存储
- 各 DynamoDB 查询使用的操作和索引
- 需要的一致性及相应的容量
- 保护每次更新的条件表达式

把填好的文件交给同伴，不做口头说明。请对方仅凭书面输入复现一个结果，指出哪些假设不得不靠猜测，再把这些假设补进文件。不要包含账号标识、凭据、客户数据或从真实考试复制的内容。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

四种存储依次为 DynamoDB、Aurora、S3、ElastiCache。三种读取依次为 GetItem、Query 和 GSI 查询。每秒强一致读取两项 6 KB 的记录需要 4 RCU，过时写入被拒。测试还覆盖 GSI 的一致性限制和退回 Scan 的条件。

如果输出不符，先恢复原始样例，再逐个修改字段，直到找到改变结果的输入。完成本课测验，选出最容易误选的一项，在交付记录旁用一句话解释它为什么不合适。

## 综合项目关联

综合项目按 `conversationId` 与 `turnAt` 保存对话轮次。列出 API 要支持的查询，逐一确认不需要 Scan。

本地模型只能验证你的推理，不能证明云端部署的行为完全相同。若以后要做可选的线上实验，请先核对最新 AWS 文档，另行取得授权、设好支出上限并规划好资源清理步骤，再创建资源。

## 考纲对应

本课练习 [DVA-C03 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) 中的以下公开技能：

- 技能 1.3.2：按访问模式选择 AWS 数据存储
- 技能 1.3.4：配置 DynamoDB 键、一致性、查询与扫描操作和索引

本课程由社区独立编写，与 AWS 无隶属关系，也未获其背书、赞助或授权。
