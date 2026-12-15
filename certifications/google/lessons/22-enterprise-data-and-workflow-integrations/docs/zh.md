# 在 Google Cloud 上集成企业数据与工作流

> 让每次查询都能找到可靠依据：按调用者权限筛选检索结果，用类型明确的接口连接数据源。

**类型：** 动手构建
**语言：** Python
**前置要求：** [用 Workflow Builder 和 CX Agent Studio 设计低代码 agent](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F21-low-code-agent-design)
**预计时间：** ~125 分钟

## 学习目标

- 根据需求选用 Agent Search、Agent Retrieval、Vector Search、RAG Engine、BigQuery、Cloud SQL 或 Firestore，为 agent 提供事实依据
- 查询时按调用者身份执行访问控制列表（ACL），不靠 prompt 隐藏数据
- 设计含文档切块、元数据过滤、混合相似度打分与重排的 RAG 流程
- 通过 Agent Registry 注册托管数据库、内部 API 和 SaaS 连接器
- 检查企业数据集成清单，验证数据新鲜度、来源和权限过滤

## 问题背景

内部财务 agent 要读 Cloud Storage 的 PDF、BigQuery 的季度数据和 Cloud SQL 的未结工单。团队把所有文档放进同一个向量库，给共享服务账号授予覆盖范围很广的 `roles/bigquery.dataViewer` 和 `roles/storage.objectViewer` 权限。

测试时，一位实习生询问工资发放政策，结果拿到了同一存储桶里高管薪酬备忘录的片段。后来，agent 又引用了半年前的采购政策，因为原始 PDF 更新后没人刷新向量索引。集成层也没要求按分区过滤，一次 BigQuery 查询就扫了 4 TB。

让 agent 接入企业数据，首先要解决谁能看、数据有多新、查询范围有多大，然后才轮到 prompt。

## 核心概念

### 根据查询方式选择存储和检索服务

Professional Agentic Architect 考试指南第 1.2 和 3.2 节同时覆盖 Gemini Enterprise 托管连接器与自建 RAG 流程：

```mermaid
flowchart LR
    U["用户与调用者身份"] --> G["agent 与集成层"]
    G --> S["Agent Search<br/>（托管企业搜索）"]
    G --> R["Agent Retrieval 与<br/>Vector Search / RAG Engine"]
    G --> B["BigQuery / Cloud SQL /<br/>Firestore（类型化工具）"]
    S --> F["ACL 过滤和重排"]
    R --> F
    B --> F
    F --> C["带来源 URI 和时间戳的<br/>上下文"]
```

选择 Google Cloud 服务时，先看数据形态，再看谁来负责运维：

- **Agent Search（原 Vertex AI Search）**：面向非结构化文档、网站和结构化目录的托管企业搜索。内置切块、索引和 ACL 检查，可为 Gemini Enterprise 提供有出处的内容。
- **Agent Retrieval（原 Vector Search 2.0）和 Vector Search**：适合低延迟、大规模的向量和元数据混合检索。团队可以自行选择嵌入模型，定制切块、相似度打分和重排策略。
- **RAG Engine**：在 Gemini Enterprise Agent Platform 上托管文档摄取、切块、建索引和检索流程，适合需要 RAG 组件但不想直接维护索引基础设施的团队。
- **BigQuery**：用 SQL 分析 PB 级数据。给 agent 的工具要明确参数并限制分区，不允许随意生成和执行 SQL。
- **Cloud SQL 和 Firestore**：分别适合事务型业务记录和低延迟文档状态。通过参数类型明确的读写 API 访问，显式限定行或租户。
- **Cloud Storage**：保存 PDF、图像、音频和视频等原始文件。用对象的固定版本号和 URI 追溯来源。

### 在检索结果返回前按权限过滤

不要把受限片段送进上下文再让系统指令隐藏它们。间接 prompt 注入可能绕过要求，摘要也可能泄露敏感事实。

应该在**查询时按权限过滤**：

1. 把核验过的调用者身份或限定范围的 OAuth 2.0 / Agent Identity token 传给检索服务。
2. 给每个索引片段或数据库视图附上 ACL 元数据，包括租户、用户组和密级。
3. 检索连接器按调用者的 ACL 筛选候选项，**先过滤，再重排，最后才把文本返回给模型**。
4. 每个片段都附上结构化来源信息（`source_uri`、`updated_at`、`acl_scope`），便于下游校验器剔除过期或未经验证的说法。

### 在 Agent Registry 注册可复用的集成层

接入托管数据库、内部 REST/gRPC API 或第三方 SaaS 工具时，先在 **Agent Registry** 注册类型明确的集成接口，例如 Google Cloud MCP 服务器或审核过的连接器。集中注册能避免团队在 agent 代码里随手写入凭据，也便于要求各个工具统一校验参数、限制查询规模并记录审计日志。

## 交互实验

```figure
google-22-enterprise-data
```

调节上方选择器中的知识时效要求和数据访问限制，比较 Agent Search、使用 Agent Retrieval 的自建 RAG 和类型化 SQL/API 连接器各适合什么场景。

## 实践实验

写一份企业集成契约，接入三种 Google Cloud 数据源：用 Agent Search 搜索 Cloud Storage 政策文件，用 Agent Retrieval 检索产品向量，用参数化 BigQuery 工具分析账单。明确查询时的 ACL、重排方式、新鲜度服务等级协议和扫描量上限。

## 交付产物

完整的 [`outputs/data-integration-manifest.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/22-enterprise-data-and-workflow-integrations/outputs/data-integration-manifest.json) 记录三个受控连接器的 Agent Registry ID、查询时的 ACL 检查、重排配置、有效时间窗口和来源要求。

## 验证

在本地运行清单校验器和单元测试：

```bash
cd certifications/google/lessons/22-enterprise-data-and-workflow-integrations
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

关闭任意数据源的 `query_time_acl`，或让 BigQuery 连接器接受未经参数化的原始 SQL，确认校验器拒绝这份清单。

## 综合项目关联

第 38 课综合项目把 ADK agent 连接到 MCP 数据服务器。同样要按调用者的 ACL 过滤，限制查询预算，并为返回的每条记录提供结构化来源。

## 考试决策思路

- 企业希望少写自定义代码，直接用托管文档检索提供依据时，选 **Agent Search（原 Vertex AI Search）**。
- 检索需要领域专用切块、混合打分或严格控制延迟时，选 **Agent Retrieval（原 Vector Search 2.0）/ Vector Search**，自行配置嵌入和重排。
- 用参数化工具封装 **BigQuery 和 Cloud SQL**，限制分区或行数，在 **Agent Registry** 中注册，不让 agent 随意运行查询。
- **在检索层按权限过滤**，不要指望 LLM 自觉忽略机密片段。

## 常见误区

### 共享服务账号的权限过大

用同一个读取账号给公开文件夹和保密文件夹建索引，却不区分调用者权限，用户检索时就可能跨租户读到数据。

### 忽略索引时效

原始文档每周更新，索引却靠手动导入。即使向量检索召回率很高，线上答案也可能已经过期。

### 分析查询不设上限

允许 agent 直接执行 BigQuery SQL，却不设 `maximum_bytes_billed` 或分区过滤，容易扫完整张表，费用也难控制。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Agent Search | 文档版 Google 搜索 | Gemini Enterprise Agent Platform 上托管的企业搜索与事实依据服务，原名 Vertex AI Search |
| Agent Retrieval | 第二代向量库 | 平台托管的向量和混合检索服务，原名 Vector Search 2.0 |
| RAG Engine | 托管 RAG | 管理文档导入、切块、索引和检索生命周期的平台服务 |
| Permission trimming | 查权限 | 按调用者身份和 ACL 过滤候选文档，防止越权片段进入模型上下文 |
| Reranking | 结果排序 | 对首轮候选再次使用交叉编码器或相关性模型打分，提高前排结果的准确率 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 1.2、3.2 节）
- [Vertex AI 更名为 Gemini Enterprise Agent Platform 的说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- 选读：`phases/11-llm-engineering/07-advanced-rag`
