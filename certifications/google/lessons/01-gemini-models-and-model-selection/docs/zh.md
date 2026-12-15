# 根据工作负载选择合适的 Google 基础模型

> 选基础模型要权衡模态、上下文窗口、成本、时延、定制能力和数据治理，不是挑最大的旗舰模型。

**类型：** 学习
**语言：** Python
**前置要求：** [分清生成式 AI 的能力与基础模型的局限](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F00-generative-ai-and-model-limits)
**预计时间：** ~60 分钟

## 学习目标

- 为业务场景匹配 Google 的四个基础模型系列：Gemini、Gemma、Imagen 和 Veo。
- 从模态、上下文窗口、安全性、可用性与可靠性、成本、性能、微调和定制能力八方面评估候选基础模型。
- 解释 Gemini Enterprise Agent Platform 上的 Model Garden 如何支持 Google Cloud 同时提供自研、开放和合作伙伴模型。
- 根据时延、数据驻留和控制权约束，区分调用托管 API 与自行托管开放权重模型。
- 将 Vertex AI 旧版模型托管名称与当前 Gemini Enterprise Agent Platform 名称对应起来，读懂不同版本的考题。
- 用注明核验日期的官方文档和实测基准验收条件验证模型选型矩阵。

## 问题背景

一家经营媒体和电商业务的公司想在同一季度推出三项 AI 功能：能看商品照片、读供应商长篇 PDF 的多模态目录助手；用于制作季节性活动主视觉和社交平台短视频的创意工具；以及必须在受限区域环境中离线运行、成本可预测的仓库扫描器分类器。

产品团队最初想让所有功能都调用同一个旗舰 Gemini 模型。问题马上就出现了：以文本为主的聊天模型无法代替品牌活动所需的专业高清图像和视频生成器；而将大量离线边缘扫描数据送往托管的旗舰端点，也会让时延和成本双双超标。

Google Cloud 认证考试要看的是你能否依据明确标准，为每项负载选择合适的模型系列和托管方式，而非凭品牌熟悉度做决定。

## 核心概念

### Google 的四个基础模型系列

Generative AI Leader 考试指南第 1.4 节重点介绍四个 Google 自研模型系列。各自适用的模态和运行条件不同：

| 模型系列 | 主要模态和作用 | 适用场景 |
|---|---|---|
| **Gemini** | 多模态基础模型系列，支持文本、代码、图像、音频、视频和长上下文 | 推理、文档与视频分析、总结、编程、agent 编排和企业聊天 |
| **Gemma** | 源自 Gemini 研究成果的轻量级开放权重模型系列 | 需要自行控制权重和托管方式的自托管、定制、边缘或严格隔离部署 |
| **Imagen** | 高保真图像生成与编辑模型系列 | 营销视觉、产品概念图、保持品牌风格的图片编辑和创意素材制作 |
| **Veo** | 高清视频生成模型系列 | 宣传短片、故事板、视觉特效原型和创意媒体工作流 |

Gemini 系列也分能力档位。例如 Flash 侧重速度和低成本，Pro 侧重深度推理与复杂的多模态综合处理。确切型号、价格和上下文上限会变化。选型时可以把档位分工作为长期架构原则，具体模型 ID 则要查最新官方文档。

### 基础模型选型的八项标准

考试指南列出了为业务场景选择基础模型的八项具体因素：

1. **模态：** 需要文本、代码、图像、音频、视频，还是需要在多种格式间联合推理？
2. **上下文窗口：** 单次请求要容纳多少源材料？是长合同、整个代码库，还是数小时的音频或视频？
3. **安全性：** 对数据驻留、加密、VPC 控制与零数据保留有什么要求？
4. **可用性与可靠性：** 是否需要企业级服务水平协议（SLA）、多区域故障切换和预配吞吐量？
5. **成本：** 在预期生产用量下，计入输入缓存或批处理后，每次请求或每个 token 多少钱？
6. **性能：** 用代表性样本实测，准确率、推理质量和时延是否达标？
7. **微调：** 要保持风格、格式或专业术语一致，是否需要用领域样本做监督微调？
8. **定制能力：** 团队是否需要 Gemma 这类开放权重模型，以便自行修改、量化或托管到定制运行时？

### Model Garden 和 Google Cloud 的开放路线

企业很少永久只用一个模型。**Gemini Enterprise Agent Platform 上的 Model Garden**（原 Vertex AI Model Garden）提供统一的模型发现、评估和部署目录，涵盖以下类别：

- **Google 自研模型：** Gemini、Imagen、Veo 及 Google 的专用模型。
- **开放模型：** Gemma 和社区开放权重模型，团队可以在托管或自管基础设施上调优和部署。
- **第三方合作伙伴模型：** 通过托管 API 提供 Anthropic Claude 等外部模型，仍在客户的 Google Cloud 结算、IAM 和日志管理范围内。

```mermaid
flowchart LR
    W["工作负载要求"] --> M{"主要模态？"}
    M -->|"文本、代码或多模态"| G{"需要开放权重或自托管？"}
    M -->|"生成或编辑图片"| I["Imagen"]
    M -->|"生成视频"| V["Veo"]
    G -->|"是"| GM["通过 Model Garden 使用 Gemma"]
    G -->|"否"| GE{"更看重时延和成本，还是复杂推理？"}
    GE -->|"高吞吐、低时延"| GF["Gemini Flash 档"]
    GE -->|"深度推理、复杂任务"| GP["Gemini Pro 档"]
```

### 产品名称对照（2026 年 12 月 11 日核验）

Google 将多项 Vertex AI 功能更名并归入 **Gemini Enterprise Agent Platform**（考试指南中常简称 **Agent Platform**）。记住新旧名称对应关系，既能理解旧资料，也能读懂当前文档：

- Vertex AI Platform -> **Gemini Enterprise Agent Platform**（Agent Platform）
- Vertex AI Model Garden -> **Gemini Enterprise Agent Platform Model Garden**
- Vertex AI MaaS -> **Model as a Service on Gemini Enterprise Agent Platform**
- Vertex AI Studio -> **Agent Studio on Gemini Enterprise Agent Platform**

## 动手构建

为包含多种企业负载的项目组合建立模型选型矩阵。对每种负载：

1. 写明所需模态、最小上下文窗口、时延和预算上限，以及是否必须开放权重。
2. 从 Google 目录中至少选两个模型评分，可以是 Gemini、Gemma、Imagen、Veo，或 Model Garden 中的合作伙伴模型。
3. 先检查硬性条件，包括模态匹配、安全或开放权重要求，以及时延和成本上限。再从质量达标的模型中选成本最低的。
4. 针对每项可能变化的模型能力，记录核验日期和官方文档网址。

## 交互实验

比较「视觉与媒体需求」和「开放权重控制」两项练习分数。先都设为 20，再分别试 20/80、80/20，观察首选如何从 Gemini 变为 Gemma，再变为图像与视频生成模型。时延不在图里调，实际选型时用下方 JSON 的门槛筛选。

```figure
google-01-gemini-model-fit
```

## 实践实验

对随课提供的电商目录项目组合运行本地选型检查器，再测试几种失败情况：把视频任务的 `selectedModel` 从 `veo-managed` 改为只生成图像的 `imagen-managed`；选择上下文窗口小于需求的模型；为隔离的边缘负载漏填开放权重约束。

## 交付产物

`outputs/model-selection-matrix.json` 给出带日期的选型记录，覆盖多模态目录分析、季节性图片与视频制作、隔离仓库中的边缘分类三个工作负载，按全部八项考试标准为候选模型评分。

## 验证

运行确定性检查器与测试套件：

```bash
cd certifications/google/lessons/01-gemini-models-and-model-selection/code
python3 main.py
python3 -m unittest discover tests -v
```

将视频任务改选为图像模型后，重跑 `python3 main.py`，错误中会列出该选哪个候选。完成后还原样例。

默认三项结果依次是 `gemini-flash-tier`、`veo-managed` 和 `gemma-self-hosted`。程序先筛掉不满足模态、上下文、开放权重、质量、时延或预算要求的候选，再选成本最低的一个，成本相同时选时延更低的。它只检查来源列表中是否至少有两个 HTTPS 链接，不核验网页内容。

## 综合项目关联

在 Generative AI Leader 综合项目的推广提案中，模型选型直接影响产品适配度和单位经济效益。在 Professional Agentic Architect 中，ADK agent 内部如何选择快速路由模型和深度推理模型，会同时影响时延预算与成本控制。

## 实际使用

在设计里敲定模型前，先用这份简短清单过一遍：

```text
工作负载：
必需模态：
最小上下文窗口（token）：
是否要求开放权重或自托管（是/否）：
时延 SLA（毫秒）和质量门槛（%）：
评估过的候选模型：
选定的模型，以及更小或更便宜的模型未通过的原因：
官方文档核验日期：
```

## 考试中的决策规律

- 同一工作流要理解文本、代码、音频、图片或视频，考虑 **Gemini** 多模态模型。
- 需要轻量、可定制、开放权重、端侧或自托管执行，考虑 **Gemma**。
- 需要创作或编辑逼真的营销图片，考虑 **Imagen**。
- 根据文字或图片 prompt 生成视频片段或故事板，考虑 **Veo**。
- 希望在 Google Cloud 现有 IAM 和结算边界内选择多种模型，考虑 **Gemini Enterprise Agent Platform 上的 Model Garden**。

## 常见陷阱

- 高吞吐分类任务已有更快、更便宜的档位达到质量标准，却仍然选旗舰推理模型。
- 混淆 Gemma（开放权重模型系列）与 Gemini（Google 专有旗舰多模态系列）。
- 以为 Model Garden 只托管 Google 自研模型，忽略其中的开放模型和第三方合作伙伴模型。
- 把特定模型价格或预览版本号写死，上线前不查最新文档。

## 练习

1. 给团队的四个实际工作流分别匹配 Gemini、Gemma、Imagen 或 Veo，说明八项标准中哪些决定了你的选择。
2. 找出一个 Model Garden 第三方模型优于自研模型的场景，说明在 Google Cloud 内调用它对治理有什么好处。
3. 拿十条有代表性的 prompt 比较 Gemini 的快速档和深度推理档，记录准确率与成本差异。
4. 找一份旧架构文档，把五个 Vertex AI 旧功能名称换成当前 Gemini Enterprise Agent Platform 的对应名称。

## 关键术语

| 术语 | 含义 |
|---|---|
| Gemini | Google 旗舰多模态基础模型系列，可跨文本、代码、图片、音频和视频推理 |
| Gemma | Google 基于 Gemini 研究成果推出的轻量开放权重模型系列，适合定制和自托管 |
| Imagen | Google 的文本生成图像与图像编辑模型系列 |
| Veo | Google 的高清视频生成模型系列 |
| Model Garden | Gemini Enterprise Agent Platform 上发现、调优和部署自研、开放及合作伙伴模型的目录 |
| 上下文窗口 | 模型在一次请求中能处理的最大输入 token 数 |
| 微调 | 根据带标签的领域样例调整预训练基础模型的权重 |

## 延伸阅读

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf)
- [Gemini Enterprise Agent Platform 上的 Model Garden](https://cloud.google.com/model-garden)
- [Vertex AI 更名为 Gemini Enterprise Agent Platform 的说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- [Gemini models 文档](https://ai.google.dev/gemini-api/docs/models)
