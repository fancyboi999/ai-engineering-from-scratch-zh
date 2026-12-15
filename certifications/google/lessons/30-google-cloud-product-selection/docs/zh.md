# 选择合适的 Google Cloud 生成式 AI 产品层级

> 按业务需求选择集成 Gemini 的 Google Workspace、NotebookLM、Gemini Enterprise、预训练 API 或 Gemini Enterprise Agent Platform，避免过度建设。

**类型：** 学习
**语言：** Python
**前置要求：** [根据工作负载选择合适的 Google 基础模型](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F01-gemini-models-and-model-selection)、[用外部依据和 RAG 让回答有据可查](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F03-grounding-and-retrieval)
**预计时间：** ~35 分钟

## 学习目标
- 给日常办公、调研、企业搜索和定制开发场景匹配合适的 Google Cloud 生成式 AI 产品
- 区分开箱即用的 SaaS 应用、无代码与低代码构建器、预训练 API 和定制平台开发
- 解释集成 Gemini 的 Google Workspace、NotebookLM、Gemini Enterprise 和 Gemini Enterprise Agent Platform 在企业架构中的位置
- 在架构评审中把 Vertex AI 的旧产品名对应到当前 Gemini Enterprise Agent Platform 的术语
- 验证产品选型矩阵能否兼顾定制需求、工程能力和治理要求

## 为什么产品选型是考试中占比最大的领域

Google Cloud 的生成式 AI 产品是 Generative AI Leader 考试中占比最大的一节，约占 35%。现实中，许多失败并非因为模型弱，而是选错了**产品层级**：明明成品工具就能解决，却自己开发一套流水线；或者想把个人办公应用硬改成受治理的生产级 API。

```mermaid
flowchart TD
    Req["业务需求"] --> Q1{"个人或团队的<br/>办公提效？"}
    Q1 -->|是| WS["Google Workspace with Gemini<br/>（Docs、Gmail、Sheets、Meet、Vids）"]
    Q1 -->|否| Q2{"根据上传的文档<br/>做有依据的调研？"}
    Q2 -->|是| NB["NotebookLM / NotebookLM Plus"]
    Q2 -->|否| Q3{"企业搜索与<br/>跨应用无代码 agent？"}
    Q3 -->|是| GE["Gemini Enterprise<br/>（企业搜索和 agent）"]
    Q3 -->|否| Q4{"标准视觉、语音、<br/>翻译或文档解析？"}
    Q4 -->|是| API["Google Cloud 预训练 API<br/>（Document AI、Vision、Speech、Translation）"]
    Q4 -->|否| AP["Gemini Enterprise Agent Platform<br/>（Agent Studio、Model Garden、RAG API、Agent Runtime）"]
```

## Google Cloud 生成式 AI 产品层级

| 层级 | 产品 | 最适合的场景 | 工程投入 |
|---|---|---|---|
| **办公 SaaS** | 集成 Gemini 的 Google Workspace（Docs、Sheets、Slides、Gmail、Meet、Vids） | 在现有办公工具内起草文稿、总结会议、编写表格公式、整理邮件 | 极少（管理员启用） |
| **基于指定来源的调研** | NotebookLM / NotebookLM Plus | 严格依据用户上传的材料，整合简报、政策、学习课件并生成音频概览 | 极少 |
| **企业搜索和无代码 agent** | Gemini Enterprise（原 Agentspace） | 全公司多模态搜索、跨 SaaS 连接器获取有依据的回答、按 ACL 控制访问的无代码企业 agent | 较少（配置连接器和 IAM） |
| **预训练领域 API** | Document AI、Cloud Vision、Speech-to-Text、Translation、Natural Language | 大批量结构化抽取、OCR、转写或翻译，无需设计 prompt | 少到中等（API 集成） |
| **定制 AI 平台** | Gemini Enterprise Agent Platform（原 Vertex AI Platform，含 Model Garden、Agent Studio、Agent Search、RAG API、Agent Runtime） | 定制多模态应用、微调、专用 RAG、受治理的生产 API 和定制多 agent 系统 | 高（软件和机器学习工程） |
| **数据与计算基础** | BigQuery ML、Cloud Run、GKE、Cloud TPU 和 GPU | 在仓库内用 SQL 做机器学习、无服务器应用托管、自定义模型训练或自行托管开放权重模型（Gemma） | 高（基础设施和机器学习运维） |

## 在架构评审中对照新旧名称

2026 年，Google 将 Vertex AI Platform 的产品名称调整为 **Gemini Enterprise Agent Platform** 体系（[Vertex AI 名称变更](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)，2026 年 12 月 11 日核验）：

- **Vertex AI Platform** -> **Gemini Enterprise Agent Platform**（Agent Platform）
- **Vertex AI Model Garden** -> Gemini Enterprise Agent Platform 的 **Model Garden**
- **Vertex AI Studio** -> Gemini Enterprise Agent Platform 的 **Agent Studio**
- **Vertex AI Search** -> Gemini Enterprise Agent Platform 的 **Agent Search**
- **Vertex AI Agent Engine** -> Gemini Enterprise Agent Platform 的 **Agent Runtime**

管理者要认得两套名称。旧幻灯片、供应商方案和备考笔记可能还写着 Vertex AI，当前 Google Cloud 控制台和文档则使用新名称。

## 交互实验

调整定制需求与工程能力，观察哪个 Google Cloud 生成式 AI 产品层级既能通过治理检查，又能最大限度地避免过度开发。

```figure
google-30-product-selection
```

## 实践实验

阅读 `code/main.py` 和 `outputs/product-selection-plan.json`。检查器会逐一对照业务场景的定制程度、工程能力和部署边界，判断产品层级是否合适。它既会拒绝为 SaaS 就能解决的问题自建复杂技术栈，也会拒绝拿治理不足的个人工具提供生产 API。

```bash
python3 certifications/google/lessons/30-google-cloud-product-selection/code/main.py
```

## 交付产物

- `outputs/product-selection-plan.json`：可复用的四场景选型矩阵，将办公、企业搜索、文档抽取和定制 API 工作负载映射到适合的 Google Cloud 产品。

## 验证

运行确定性单元测试套件，验证产品层级分配、过度开发检测、治理不足检测和汇总计数：

```bash
python3 -m unittest discover -s certifications/google/lessons/30-google-cloud-product-selection/code/tests -v
```

## 综合项目关联

在 Generative AI Leader 综合项目（`34-leader-rollout-strategy-capstone`）中，你要为管理层编制推广蓝图。每个拟议项目都必须先论证为什么选择该 Google Cloud 产品层级，才能申请预算批准。

## 官方资料

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf) (checked 2026-12-11)
- [Vertex AI 名称变更](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes) (checked 2026-12-11)
