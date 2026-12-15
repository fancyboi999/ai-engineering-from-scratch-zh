# 优化检索和流水线性能

> 检索经常是最慢却最少被测量的阶段。要用数据来调索引、查询和过滤方式。

**类型：** 构建
**语言：** Python
**前置要求：** [16](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)、[17](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)、[33](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F33-latency-and-throughput-optimization)
**预计时间：** 约 50 分钟

## 学习目标

- 用带标注的查询集测量检索延迟和前 k 召回率
- 调整近似最近邻参数，权衡召回率与延迟
- 通过元数据预过滤缩小搜索空间
- 对重复查询缓存向量和检索结果
- 根据实测瓶颈决定怎样调整索引和容量

## 核心概念

任务 4.2 包括检索性能和基础模型增强流水线的优化。对上百万个向量做精确搜索太慢，所以向量搜索常采用近似最近邻（ANN）索引。ANN 用少量召回损失换来很大的速度提升，具体取舍由参数决定。用自己的标注查询调参，不要直接接受默认值。

## HNSW 参数

包括 OpenSearch 和 pgvector 在内的许多向量引擎都提供 HNSW（分层可导航小世界）图。重点关注三个参数：

- **m**：每个节点的连接数。值越高，召回率和内存占用通常越高。
- **ef_construction**：构建时的候选列表大小。值越高，建图质量越好，耗时也越长。
- **ef_search**：查询时的候选列表大小。值越高，召回率和查询延迟都会增加。

逐步提高 `ef_search`，直到前 k 召回率达标就停止。继续调高往往只换来很小的收益，却要付出更多延迟。IVF 类索引也有类似参数，如倒排列表数量和探测列表数量。量化为字节向量或二进制向量可降低内存占用、加快搜索，但会损失部分召回。[第 17 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)介绍的嵌入降维也有类似效果。

## 先过滤

按租户、领域、日期或访问标签过滤元数据，能减少候选数量。在 ANN 搜索过程中就应用过滤的引擎可以兼顾速度和召回；先取前 k 项再过滤，遇到很严格的条件可能剩不下几条结果。核实你的存储如何应用过滤条件，并针对严格过滤专门测试。

## 缓存

重复查询可以缓存查询向量。检索结果则以规范化的查询和过滤条件为键缓存，设较短的生存时间（TTL），索引同步时让它失效。查询热度经常呈长尾分布，小型缓存就能承接相当大的流量。

## 扩展存储

负载上升时若延迟很高，要检查存储本身的指标。OpenSearch Serverless 按 OpenSearch 计算单元扩展算力；托管 OpenSearch 域需要合适的分片大小和足量数据节点，参见[第 16 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)；搭配 pgvector 的 Aurora 依赖实例内存容纳索引。增加副本能提高读取吞吐量。差异很大的内容可以分到独立索引，让每条查询只搜索必要的内容。

## 先测量，只改一项，再测量

固定一套带标注的查询。每次改动都记录前 k 召回率和 p95 延迟。只接受两种结果：召回率仍然达标且延迟降低，或在[第 33 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F33-latency-and-throughput-optimization)规定的延迟预算内提高了召回率。

## 实例分析

参考实验中，`ef_search` 取 64 时速度快，召回率却没达到 0.95 的要求。取 128 时召回率为 0.96，耗时 81 毫秒，在 120 毫秒的预算内。取 256 时，召回率只增加一个百分点，耗时却达 140 毫秒，已经超支。因此检查程序选择 128。语料大幅增加后要重新遍历参数，因为图变大时，同一配置的召回率往往会下降。

## 常见坑

- 无限调高 `ef_search`，用大量延迟换取微小的召回增益。
- 对严格筛选条件采用后过滤，结果一条也没剩下。
- 使用不像真实流量的合成查询来调参。

## 交互实验

```figure
aws-34-retrieval-and-pipeline-performance
```

“ANN 调优”交互图可以切换场景。依次选择“ef_search 设置”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考实验中添加 `ef_search` 为 512 的一组配置，运行检查，查看它未被选中的原因。接着把过滤模式改成后过滤，观察哪条查询返回的结果太少。

## 交付产物

从 [`outputs/retrieval-tuning.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/34-retrieval-and-pipeline-performance/outputs/retrieval-tuning.json) 开始。其中列出各组参数对应的实测召回率和延迟，以及选定配置、过滤模式与缓存设置。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/34-retrieval-and-pipeline-performance
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会选出延迟不超预算且召回达标的最小参数值，并与你的选择比较。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的检索工具采用这里选定的参数，调参实验结果也是证据包的一部分。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon OpenSearch Service 的 k-NN 搜索](https://docs.aws.amazon.com/opensearch-service/latest/developerguide/knn.html)
- [OpenSearch Serverless 向量搜索集合](https://docs.aws.amazon.com/opensearch-service/latest/developerguide/serverless-vector-search.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
