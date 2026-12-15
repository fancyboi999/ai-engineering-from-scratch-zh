# 用外部依据和 RAG 让回答有据可查

> Grounding 让模型在回答时连接可核验的外部来源，把流畅的猜测变成有最新企业数据或公开信息支撑、可以追溯的回答。

**类型：** 学习
**语言：** Python
**前置要求：** [分清生成式 AI 的能力与基础模型的局限](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F00-generative-ai-and-model-limits)、[通过 prompt 设计、上下文和采样控制模型行为](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F02-prompts-and-context)
**预计时间：** ~60 分钟

## 学习目标

- 定义大语言模型中的 grounding，解释检索增强生成（RAG）如何减少幻觉、绕过知识截止日期的限制。
- 区分用企业自有数据、第三方数据和公开世界数据提供依据的方式。
- 在 Google Cloud 的三种服务之间选择：Agent Search 预建 RAG、RAG API 和借助 Google 搜索提供依据。
- 比较 RAG 和微调，避免在需要动态事实或引用时误去重新训练模型。
- 为企业检索数据存储设计引用、时效性和访问控制检查。
- 对照来源类别、时效性 SLA 和引用要求验证架构记录。

## 问题背景

一家医疗保险公司为客服部署福利问答助手。试点时，客服询问三周前新设的网络外物理治疗自付额，以及昨天刚更新的一条联邦结算规定。

模型只凭预训练权重回答，引用了去年的自付额表，漏掉昨天的监管通知。更糟的是，过时的答案写得简洁肯定，却没有链接到作为依据的政策文档。

政策每改一次就重训或微调基础模型，既慢又贵，仍然无法证明答案源自哪一段。引入外部依据和检索增强生成，可以在运行时直接解决时效性和可验证性问题。

## 核心概念

### 引入依据与 RAG 的作用

**引入依据（grounding）**是把模型回答与可核验的权威数据源关联起来，不再只靠预训练权重记住的信息。**检索增强生成（RAG）**通过三步实现这一点：

1. **检索：** 按调用方权限，从已建索引的数据存储或实时搜索引擎中查找与用户问题相关的段落。
2. **增强：** 将检索到的段落及其来源元数据放入模型的 prompt 上下文。
3. **生成并引用：** 要求模型严格根据检索段落综合作答，附上指向确切来源的引用。

```mermaid
flowchart LR
    Q["用户查询"] --> R["检索相关段落"]
    S["获准访问的数据存储或搜索服务"] --> R
    R --> A["增强 prompt 上下文"]
    A --> M["Gemini 基础模型"]
    M --> O["有依据的回答与引用"]
```

### 三类依据来源

Generative AI Leader 考试指南第 3.3 节区分了三种证据来源：

| 数据类别 | 示例 | 主要治理问题 |
|---|---|---|
| **企业自有数据** | 内部人事手册、商品目录、CRM 记录、BigQuery 表、SharePoint 或 Drive 文档 | 访问控制列表（ACL）、数据时效性、个人身份信息保护和文档归属 |
| **第三方数据** | 授权使用的法律数据库、临床参考资料、市场研究数据流、行业标准 | 许可条款、署名义务和同步频率 |
| **公开世界数据** | 公开网页、突发新闻、现行法规、竞争对手的公开公告 | 来源可信度、时效性和公开说法的核验 |

### Google Cloud 提供的三种方案

根据数据归谁所有，以及工程团队需要多大程度地控制流水线来选择：

1. **Agent Search 预建 RAG**（Gemini Enterprise Agent Platform 上的 Agent Search，原 Vertex AI Search）：面向企业自有的非结构化文档、网站和结构化记录，提供开箱即用的托管搜索与 RAG。适合想尽快交付、需要内置索引、权限过滤和引用，又不想自建分块或向量流水线的团队。
2. **RAG API**（Gemini Enterprise Agent Platform 上的 RAG Engine）：用模块化 API 定制数据采集、分块策略、嵌入模型、向量检索（如 Vector Search 或 Agent Retrieval）和排序。开发者需要细致控制解析、混合检索或应用和 agent 内部编排时，选这类方案。
3. **借助 Google 搜索提供依据（Grounding with Google Search）：** 让 Gemini 直接访问实时公开网页搜索结果，并附上来源元数据和引用。适合回答依赖企业私有系统之外的最新事实、公开市场新闻或实时事件的问题。

### RAG 与微调

考试常考的是分清**知识**和**行为**：

- 事实频繁变化、存在按用户分配权限的私有系统里，或需要可核实的来源引用时，选 **RAG 或引入外部依据**。
- 需要统一的行业文风、专门的输出结构或特定任务的推理模式，单靠 prompt 无法实现时，选**微调**。
- 受监管的领域*既*要求专门格式或术语，*又*要求引用最新事实时，**两者结合**。

## 动手构建

为以下三个企业场景制作依据来源的架构决策表：

1. **员工内部政策助手（企业自有数据，开箱即用）：** 选 Agent Search 预建 RAG，执行文档 ACL，每天同步索引，要求行内引用。
2. **定制财务申报文件分析器（自有加第三方数据，定制解析）：** 选 RAG API（RAG Engine），使用能识别表格的自定义分块方式，提供可核验的页码引用。
3. **市场新闻与法规跟踪器（公开世界数据，实时）：** 选 Grounding with Google Search，检查时效性并附来源链接。

## 交互实验

按「企业私有数据」和「定制流水线需求」的顺序，分别试 80/20、80/80、20/20 三组练习分数，比较 Agent Search 预建 RAG、RAG API 与 Google 搜索的适用场景。私有数据不能送入公开搜索，评分不能豁免访问控制。

```figure
google-03-grounding-rag
```

## 实践实验

用本地检查器验证随课提供的三个场景架构，再故意引入错误：给私有人事政策选用公开 Google 搜索；在受监管的工作流中取消强制引用；或在数据需要每天动态更新时选微调。

## 交付产物

`outputs/grounding-architecture.json` 包含已验证的设计规范，将三个工作负载分别映射到数据类别、Google Cloud 服务、时效性 SLA、ACL 执行要求与引用契约。

## 验证

运行确定性检查器和单元测试：

```bash
cd certifications/google/lessons/03-grounding-and-retrieval/code
python3 main.py
python3 -m unittest discover tests -v
```

在第一个场景里只改 `offering`，重跑 `python3 main.py`。对比错误信息和分类规则，最后恢复原值。

样例中的 `benefits-policy-search` 应选 `prebuilt-rag-agent-search`。改成 `grounding-google-search` 会因私有资料不能使用公开搜索而失败。检查器还要求开启引用，并将 `freshnessHours` 限定为 1 至 168 的整数；它不会测量实际数据的新鲜度。

## 综合项目关联

在 Generative AI Leader 路线中，引入依据是提高输出质量（第 3 节）和选择 Google Cloud 产品（第 2 节）的核心。在 Professional Agentic Architect 路线中，Agent Search 和 RAG API 会成为由 ADK agent 和 MCP 服务器调用、受治理的检索工具。

## 实际使用

给 AI 助手接入检索前，先回答五个问题：

```text
1. 来源类别：企业自有、第三方授权，还是公开世界数据？
2. 服务：Agent Search 预建 RAG、RAG API，还是 Grounding with Google Search？
3. 时效性 SLA：实时、每小时、每天，还是每周刷新索引？
4. 访问控制：检索时是否必须逐个用户检查文档 ACL？
5. 验证规则：是否必须提供行内引用，并在找不到证据时启用“未找到”的后备回答？
```

## 考试中的决策规律

- 需要以最少工程投入快速为内部文档接入托管 RAG，考虑 **Agent Search 预建 RAG**。
- 需要自定义分块、嵌入或检索流水线，考虑 **RAG API**（RAG Engine）。
- 需要最新的公开网页事实和突发新闻，考虑 **Grounding with Google Search**。
- 商品目录或政策快速变化，在微调和 RAG 之间应该选 **RAG**。

## 常见陷阱

- 每天都通过微调基础模型来追赶政策或库存变化。
- 对保密的企业自有文档使用 Grounding with Google Search。
- 给内部文档建立索引时没有保留每个用户的访问权限，导致数据泄露。
- 返回有依据的回答却不附引用，或没有要求模型在检索不到相关证据时拒答。

## 练习

1. 将所在组织的三种信息来源归为企业自有、第三方或公开世界数据，并分别选择一种 Google Cloud 依据来源服务。
2. 说明医院政策助手为什么需要 RAG 而不是微调，并举出一个微调能补充 RAG 的子任务。
3. 给 Agent Search 数据存储设计一份检查清单，覆盖检索时效性和过期文档下架。
4. 追踪检索器没有返回任何相关片段时 RAG 流水线的行为，并写出后备 prompt 指令。

## 关键术语

| 术语 | 含义 |
|---|---|
| 引入依据（grounding） | 将 LLM 回答关联到可核验的外部来源，提高准确性和可追溯性 |
| 检索增强生成（RAG） | 查询时检索相关外部段落，放入上下文供模型据此生成 |
| Agent Search | Gemini Enterprise Agent Platform 上预建的企业搜索与 RAG 服务，原 Vertex AI Search |
| RAG API | 用于自建企业 RAG 流水线的模块化检索、分块和依据关联 API（RAG Engine） |
| Grounding with Google Search | 基于实时公开网页搜索结果生成回答，带可核验的引用 |
| 企业自有数据 | 组织拥有的内部专有文档、数据库和记录 |

## 延伸阅读

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf)
- [Google Cloud 引入外部依据概览](https://cloud.google.com/vertex-ai/generative-ai/docs/grounding/overview)
- [Vertex AI 更名为 Gemini Enterprise Agent Platform 的说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- [深入学习 RAG 流水线](https://aieng-zh.cn/lessons/11-llm-engineering/06-rag/)
