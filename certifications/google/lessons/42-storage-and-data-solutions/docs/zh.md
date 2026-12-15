# 规划并部署存储与数据服务

> 根据访问模式选择数据服务，并证明数据能按计划落地和恢复。

**类型：** 动手构建
**语言：** Python
**前置要求：** [40](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F40-projects-billing-and-quotas)
**预计时间：** ~55 分钟

## 学习目标

- 按访问模式选择对象、文件、关系型、文档、分析或宽列服务
- 根据访问和保留方式选择 Cloud Storage 存储类别
- 规划批量加载、事件传输与流处理
- 检查冗余、恢复证据和位置兼容性

## 核心概念

政策助手要做三种读取：按对象键取回原文、按日期扫描评估运行记录、查找语义相关的政策片段。原文放在 Cloud Storage，评估仓库用 BigQuery。向量搜索服务层另行选择，并保留来源 ID 和版本，以便删除已撤回的片段。

先按访问模式归类，再选具体的 SKU。Cloud Storage 存对象，Filestore 提供托管 NFS，托管 Lustre 适合受支持的高吞吐并行文件负载。常规关系型业务可用 Cloud SQL；要求较高且需要兼容 PostgreSQL 时可选 AlloyDB；需要水平扩展和强一致性的关系型系统可用 Spanner。Firestore 处理文档，Bigtable 支持按键高吞吐访问，BigQuery 用于分析扫描，Memorystore 缓存状态。

常读对象优先考虑 Standard。Nearline、Coldline 和 Archive 存储单价较低，但要考虑检索费和最低存储时长。Cloud Storage 可以承接导出文件或在加载前暂存数据，大规模迁移可能需要 Storage Transfer Service。Pub/Sub 和托管 Kafka 传递事件，Dataflow 处理事件。冗余部署保障可用性，不能代替时间点恢复。可靠的方案需要独立的恢复机制和实际还原记录。

样例模拟将暂存数据加载到 BigQuery，源和目标配置在同一位置。为暂存文件设置 Cloud Storage 存储类别，对比最低存储时长与计划保留期。实际部署涉及不同区域或多区域时，先查清产品对位置组合的具体要求。

## 复制数据前先设计采集路径

零售商每晚交付文件，希望每小时分析一次近期销售情况。另一个 API 每次请求只读一条客户记录。先看访问方式和时延要求，不要硬把两者都塞进数据仓库。对分析任务，先暂存文件，校验表结构和分区字段，再导入 BigQuery。保留可供审计的作业 ID，记录并比对源端和目标端的记录数。对 API，先判断这条记录是一份文档，还是多个关系实体关联的结果，再选择适配的服务。

批量导入和持续消费的数据流有不同的故障模式。长时间运行的批处理作业可能因为一列类型变化拒收整个文件。流式流水线可能遭遇投递重试，或跟不上生产者的速度。跟踪被拒收的记录，明确重试策略。分析依赖唯一记录时，要防止同一事件被重复计数。传输请求提交成功不等于加载完成。查看接收端作业状态，逐行检查，再确认预期数据确实能查到。

### 区分保留与恢复

根据读取频率、实际保留时长和最低存储时长评估存储类别。每天都要检查的压缩档案，与偶尔才调阅的审计证据不同。若访问量逐渐下降，可考虑借助生命周期规则切换存储类别，但需核实保留要求和提前删除费用。对于私有数据，明确谁能查看或恢复；使用客户管理的密钥时，还要记录 KMS 权限。

区分基础设施故障和操作失误。备用副本能在某处中断时维持服务，也可能迅速同步一次误删。备份能将对象或数据库恢复到过去的状态，但恢复耗时可能超过服务的容忍范围。分别记录恢复点目标和恢复时间目标。在隔离环境里试恢复，既能端到端验证权限、密钥和恢复流程，又不必覆盖主库。

先只改仓库样例的暂存位置，单独验证源与目标的位置是否兼容。选对服务也无法弥补源位置不合规的问题。接着恢复兼容的位置组合，改变保留期假设。实际设计中，写明源和目标的确切位置、产品限制，以及能重复成功导入的证据。

## 交互实验

```figure
google-42-data-placement
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

用仓库样例模拟评估结果先暂存再导出的流程。把很少读取的评估快照建模为对象，选取符合保留期和读取频率的存储类别。最后故意让原仓库方案的位置不匹配，记录结果。

## 交付产物

以 [`outputs/data-placement.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/42-storage-and-data-solutions/outputs/data-placement.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/42-storage-and-data-solutions
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

在 [Cloud Run MCP 综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F46-cloud-run-mcp-service-capstone)中提交数据放置的验证材料。单项检查通过并不意味着获准发布。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Google Cloud 文档](https://cloud.google.com/storage/docs/storage-classes)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
