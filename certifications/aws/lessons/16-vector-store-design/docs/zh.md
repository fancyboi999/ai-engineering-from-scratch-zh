# 为检索设计和维护向量存储

> 检索效果取决于每个向量旁边还保存了什么，以及来源发生变化后索引多久才能跟上。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[15](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F15-data-validation-and-multimodal-inputs)
**预计时间：** 约 60 分钟

## 学习目标

- 在 Knowledge Bases 托管存储、OpenSearch、Aurora pgvector 和 S3 Vectors 之间选择
- 设计支持按时间、作者、领域和访问权限过滤的元数据结构
- 规划 OpenSearch 分片大小，按领域拆分索引以支持扩展
- 通过增量同步和变更检测及时更新向量存储
- 验证向量存储设计是否满足时效和过滤要求

## 核心概念

任务 1.4 涵盖向量存储方案，包括架构、每个向量附带的元数据、大规模下的性能、连接源系统的连接器和日常维护。向量存储好不好用，取决于能不能正确过滤、及时更新。去年的政策哪怕向量表示再精确，如果谁都能检索出来，反而是个隐患。

## 选择存储

Amazon Bedrock Knowledge Bases 管理摄取流水线，负责解析、分块、生成嵌入向量和写入。它可以帮你创建向量存储，也能接入自有存储。支持的选择包括 Amazon OpenSearch Serverless、OpenSearch Service 托管集群、搭配 pgvector 的 Amazon Aurora PostgreSQL、Amazon Neptune Analytics、Amazon S3 Vectors 和多个第三方存储。根据其他要求选择：

| 需求 | 合适的方案 |
|---|---|
| 运维开销最小，提供托管检索 API | 知识库配合 OpenSearch Serverless 或 S3 Vectors |
| 关键词与向量混合搜索、自定义分析器、规模极大 | OpenSearch Service |
| 向量和关系数据、事务放在一起 | 搭配 pgvector 的 Aurora PostgreSQL |
| 大规模、低频查询向量集的低成本存储 | S3 Vectors |
| 按键在毫秒级查找条目元数据 | 在向量存储旁搭配 DynamoDB |

安装神经搜索插件的 OpenSearch Service 可在摄取和搜索时调用 Bedrock 嵌入模型，让集群直接把文本转换成向量。

## 元数据让搜索更精准

给每个块配上文档 ID、源系统、上次修改时间戳、作者、领域或产品线、语言和访问标签。在知识库里，可以把 `<file>.metadata.json` 附属文件放在 S3 对象旁，再在查询时按条件过滤，例如 `domain = "claims" AND year >= 2025`。过滤可以在排序前减少噪声并落实访问边界。多租户数据至少要在每次查询时按租户或群组属性过滤。为每个租户单独设置索引或数据源，隔离更强。

### 扩展规模

OpenSearch 把一个索引分布在多个主分片上。按 AWS 的容量建议，搜索负载的每个分片约为 10–30 GiB。小分片过多会浪费内存，分片太大会拖慢恢复。差异很大的领域可分成独立索引，各自拥有映射、刷新间隔和容量，必要时通过别名联合查询。分层索引在文档层放摘要，下面再挂文本块，让查询先找到合适的文档，再找到相应段落。

## 保持内容最新

源系统会发生变化。文档到达 S3 时，事件通知可以启动知识库摄取作业。同步只处理新增、修改和删除的文件，不必为整个语料库重新生成向量。没有事件的来源则用 EventBridge Scheduler 定时刷新。跟踪从来源变化到检索可见的间隔，作为时效指标，超过要求就告警。删除的文档也要同步从索引移除，否则用户还会看到已撤回的内容。

连接器可以从文档管理系统和维基导入内容。Knowledge Bases 支持 S3、网页爬虫、Confluence、SharePoint 和 Salesforce 等来源；其他系统可用 Lambda 或 Glue 作业先将内容写入 S3。

## 常见坑

- 只存向量不存访问元数据，导致检索环节无法落实权限。
- 明明增量同步只需更新变更部分，却每晚为全部内容重新生成向量。
- 把映射冲突、毫不相关的领域塞进同一个巨型索引。

## 交互实验

```figure
aws-16-vector-store-design
```

“向量存储选型”交互图可以切换场景。依次选择“需求”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考设计中加入第二个领域：人事政策。为它设立独立索引，并添加仅限员工访问的标签。接着把同步模式改为 `full-nightly`，确认检查程序会提示不满足时效要求。

## 交付产物

从 [`outputs/vector-store-design.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/16-vector-store-design/outputs/vector-store-design.json) 开始。其中记录了存储选型、元数据结构、索引布局、分片大小和维护计划。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/16-vector-store-design
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证过滤条件、分片大小、时效和删除处理。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的检索工具从按此方案设计的存储读取数据，每次查询都强制检查访问元数据。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock Knowledge Bases 向量存储](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base-setup.html)
- [知识库元数据过滤](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-test-config.html)
- [OpenSearch Service 分片大小规划](https://docs.aws.amazon.com/opensearch-service/latest/developerguide/bp-sharding.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
