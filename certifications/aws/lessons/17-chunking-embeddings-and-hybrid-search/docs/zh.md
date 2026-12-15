# 调优分块、嵌入与混合搜索

> 许多漏检早在查询开始前就已经埋下伏笔：你怎样切文档，又根据哪些信号排序？

**类型：** 构建
**语言：** Python
**前置要求：** [16](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)
**预计时间：** 约 65 分钟

## 学习目标

- 为语料选择固定大小、分层、语义或自定义分块
- 根据领域适配程度、成本和存储选择嵌入模型与维度
- 在混合搜索中结合关键词和向量分数
- 第一阶段排序接近正确但还不够准时，增加重排器
- 用答案已知的固定查询衡量分块调整的效果

## 核心概念

技能 1.5.1 至 1.5.4 涵盖文档切分、嵌入选型、向量搜索部署和高级搜索架构。每个选择都会改变最终进入 prompt 的段落。把这些选择当作可调参数，依据一批已标明相关段落的固定查询来调优，不要选一次默认值就再也不管。

## 分块

Amazon Bedrock Knowledge Bases 提供多种策略。默认分块尊重句子边界，每块约 300 个 token。固定大小分块可指定每块最大 token 数和重叠比例。分层分块创建大父块和小子块，搜索时精确匹配子块，返回父块补足上下文。语义分块用嵌入模型在含义变化的位置切开，摄取时要额外调用模型。若每个文件本身就是独立的检索单元，可以不切分。也可接入 Lambda 转换，实现按合同条款编号切分等自定义逻辑。

不同语料通常都能参考以下经验：

- 小块定位准，但容易丢掉周围语境；大块保留上下文，却会稀释向量表达的重点，增加每次 prompt 的 token 消耗。
- 重叠约 10%–20% 可以保住跨越边界的事实。过多则浪费存储，让结果重复。
- 优先看结构，再看大小。文档有标题、条款或问答对，就按这些边界切分。

## 嵌入向量

选嵌入模型看语言和领域适配、最大输入长度、输出维度与价格。Amazon Titan Text Embeddings V2 支持 256、512 或 1,024 维输出。降维能省存储、加快搜索，也可能损失精度。选择最小维度前先用自己的查询测试。Bedrock 上的 Cohere Embed 也是一种选择，多语言支持较好。所有文档块和查询必须使用相同的模型与维度；任一改变，都要为语料重算向量。大规模回填应采用批量推理或 Lambda 扇出，不要每个块都串行发一次同步请求。

## 混合搜索与重排

向量搜索能找出措辞不同但意思相近的段落。关键词搜索（BM25）则能精确匹配向量容易模糊掉的产品代码、错误编号和名称。混合搜索同时执行两种搜索，再对归一化分数加权求和，或按排名融合。Knowledge Bases 可在 OpenSearch Serverless 等受支持存储上执行混合搜索，OpenSearch Service 也能用归一化流水线支持混合查询。

重排器用一个同时读取查询和各段落的模型，重新排列第一阶段的候选列表。Amazon Bedrock 提供 Amazon Rerank 和 Cohere Rerank 等模型，可用于知识库检索。先比实际需要多召回一些，比如取 20 个，重排后留下前 5 个。重排会增加延迟和成本，若评测显示正确段落通常在前 20 却进不了前 3，就值得考虑。

## 用测量代替猜测

构建一个小型标注集，为每条查询列出能回答它的块 ID。每次改动后检查相关块能否进入前 k 名。生产中还应追踪前 k 命中率和平均倒数排名。实验在一份固定语料上用确定性的关键词加向量模拟器检查前 k 名中是否包含目标块，并打印排序后的 ID。

## 常见坑

- 表格逐行切分，结果数值始终不带表头。
- 查询和索引使用不同的嵌入维度。
- 查询主要由精确代码构成，却只用向量搜索。

## 交互实验

```figure
aws-17-chunking-embeddings-and-hybrid-search
```

“分块与混合搜索”交互图可以切换场景。依次选择“语料或查询”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考配置中的 `keyword_weight` 改成 0 并执行检查。权重规则会阻断方案，查询 `q4` 也会漏掉目标块。缺少关键词信号后，“refund”（退款）一词把向量排序引向政策块，而不是解释错误代码 `CLM-4471` 的块。再加一条只有关键词搜索才能答对的查询，标明对应块，调整权重，直到所有查询都通过。

## 交付产物

从 [`outputs/retrieval-config.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/17-chunking-embeddings-and-hybrid-search/outputs/retrieval-config.json) 开始。其中包含分块、嵌入与混合设置，以及固定语料和带标注的查询。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/17-chunking-embeddings-and-hybrid-search
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会切分样例语料，用混合打分器排序，并检查每条标注查询。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的检索工具会用到你在本课调好的配置。保留这些标注查询，它们会成为评测集的一部分。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [知识库分块策略](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-chunking.html)
- [Amazon Titan Text Embeddings](https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html)
- [Amazon Bedrock 中的重排模型](https://docs.aws.amazon.com/bedrock/latest/userguide/rerank.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
