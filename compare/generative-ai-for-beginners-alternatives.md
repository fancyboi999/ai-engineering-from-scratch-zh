---
slug: generative-ai-for-beginners-alternatives
type: comparison
group: courses
title: "Microsoft Generative AI for Beginners：8 个替代选择"
description: "Microsoft Generative AI for Beginners 的八个替代选择，按费用、编程要求、时长、平台绑定和证书对比。"
phrase: "generative ai for beginners microsoft"
searches: 70
difficulty: 52
searches_date: 2026-12-09
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-09 via treg; data last updated 2026-11-12."
updated: 2026-12-09
lessons:
  - phases/08-generative-ai/01-generative-models-taxonomy-history
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/03-structured-outputs
  - phases/11-llm-engineering/04-embeddings
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/09-function-calling
  - phases/11-llm-engineering/08-fine-tuning-lora
  - phases/11-llm-engineering/12-guardrails
  - phases/11-llm-engineering/10-evaluation
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/10-llms-from-scratch/14-open-models-architecture-walkthroughs
sources:
  - https://github.com/microsoft/generative-ai-for-beginners
  - https://www.deeplearning.ai/courses/generative-ai-for-everyone/
  - https://www.deeplearning.ai/membership/
  - https://huggingface.co/learn/llm-course/chapter1/1
  - https://huggingface.co/learn/agents-course/unit0/introduction
  - https://www.skills.google/paths/118
  - https://github.com/microsoft/ai-agents-for-beginners
  - https://www.elementsofai.com/
  - https://github.com/anthropics/courses
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh
faq:
  - q: "Microsoft 的 Generative AI for Beginners 免费吗？"
    a: "这门课免费，在 GitHub 上采用 MIT 许可证。Build 课程要调用模型，README 列了四种运行方式：Azure OpenAI Service、Microsoft Foundry Models、OpenAI API，或 Foundry Local，后者在你自己的设备上离线运行模型，不需要云订阅。README 没有说明云端选项要花多少钱。"
  - q: "Generative AI for Beginners 给证书吗？"
    a: "我们于 2026-12-09 读取的 README 没有提到证书。如果你想在相近主题上拿免费证书，Hugging Face Agents Course 免费发两张。Generative AI for Everyone 在 DeepLearning.AI 的 Pro 计划上给证书。"
  - q: "不会编程的话，好的替代选择是什么？"
    a: "DeepLearning.AI 的 Generative AI for Everyone 说它不需要编程技能，也不需要 AI 先验知识，列出约 5 小时视频、3 周学完。Elements of AI 的第一部分 Introduction to AI 不需要复杂的数学或编程。Google 的 Beginner: Introduction to Generative AI 路径是四个以概念为主的短活动。"
  - q: "Generative AI for Beginners 之后该学什么？"
    a: "Microsoft 自己的 AI Agents for Beginners 是直接的后续；它的 README 让第一次做 agent 的人先回去学 Generative AI for Beginners。Hugging Face LLM Course 在开放模型和微调上讲得更深。想弄懂模型内部如何工作，用 Karpathy 的 Zero to Hero 这类从零构建的课程，或本课程的 LLM 阶段。"
  - q: "学 Generative AI for Beginners 需要 Azure 吗？"
    a: "不需要。README 把 OpenAI API 和 Foundry Local 与 Azure OpenAI、Microsoft Foundry 并列为选项。讲 agent 的第 17 节课不同：它要求一个 Microsoft Foundry 项目和 Microsoft Entra ID 登录。它的配套课程 AI Agents for Beginners 说，其云端示例需要 Azure 订阅。"
---

Microsoft 的 Generative AI for Beginners 是一门很强的免费课程，所以选替代课程要有具体理由。如果你想要同样的免费、先写代码的风格，但不想用 Microsoft 的模型平台，学 Hugging Face LLM Course 或 Agents Course。如果你不写代码，学 DeepLearning.AI 的 Generative AI for Everyone 或 Google 的 Introduction to Generative AI 路径。如果你学完了 Microsoft 的课程、想学 agent，它的姊妹课程 AI Agents for Beginners 直接接上。

本页由 AI Engineering from Scratch 中文版的维护者撰写。

## Microsoft 这门课是什么

Generative AI for Beginners 现在是第三版，是 Microsoft Cloud Advocates 做的一门免费 GitHub 课程。它有 21 节课加一节搭建课。"Learn"课程讲解概念；"Build"课程加 Python 和 TypeScript 代码，agent 那节课用 Python 和 .NET，另外还有一个单独的 .NET 版。每节课有一段短视频、README 里的文字课程、代码示例和延伸学习链接，不过我们读的时候有几段视频还标着"coming soon"。

课程从 LLM 是什么讲起，经过 prompt 工程、聊天与搜索应用、function calling、RAG、Hugging Face 上的开放模型、agent 和微调，讲到 UX 设计、安全和 LLM 应用生命周期。它采用 MIT 许可证，2026-12-09 有 125.1k stars，有 Discord 服务器和许多译本，2026 年 11 月还有提交。

## Generative AI for Beginners 替代选择一览

| 课程 | 最适合 | 编程要求 | 费用 | 时长 | 平台绑定 | 证书 |
|---|---|---|---|---|---|---|
| Generative AI for Beginners (Microsoft) | 一次免费的、先写代码的 GenAI 应用构建之旅 | 有基础 Python 或 TypeScript 有帮助 | 课程免费；模型费用取决于你选的提供方 | 21 节课加搭建 | Azure OpenAI、Microsoft Foundry、OpenAI API 或 Foundry Local | 未说明 |
| Generative AI for Everyone (DeepLearning.AI) | 不写代码理解 GenAI | 不需要 | 视频免费；批改作业和证书需要 Pro，按年付费每月 $25 | 5h1m，32 节视频课；每周 1 到 2 小时、3 周 | 未说明 | Pro 计划有 |
| Hugging Face LLM Course | 开放模型、Transformers 和微调 | 要求 Python 功底好 | 免费，无广告 | 12 章，每周一章，约 6 到 8 小时 | Hugging Face 的库和 Hub | 据其 FAQ，暂时没有 |
| Hugging Face Agents Course | 用开源框架构建 agent | 基础 Python 和基础 LLM 知识 | 免费，包括认证 | 每单元约每周 3 到 4 小时，另有 3 个加分单元 | smolagents、LlamaIndex、LangGraph；Hugging Face Spaces | 两张，都免费，无截止日期 |
| Google: Beginner: Introduction to Generative AI | Google Cloud 的短概念概览 | 未说明 | 路径页面未说明 | 4 个活动 | Google Cloud 工具 | 一个活动给技能徽章 |
| AI Agents for Beginners (Microsoft) | Microsoft 课程之后的下一步 | Python notebook | 未标价格；云端示例需要 Azure 订阅 | 18 节课 | Microsoft Agent Framework 和 Microsoft Foundry | 未说明 |
| Elements of AI (University of Helsinki and MinnaLearn) | 面向所有人的 AI 基础 | Part 1 不需要；Part 2 建议有基础 Python | 免费 | 主页未说明 | 无 | 主页未说明 |
| Anthropic courses (GitHub) | 用一个 API 学 prompting、评估和工具使用 | Python notebook | 免费；API 调用要花钱，所以课程倾向于用低成本模型 | 5 门课 | Anthropic 的 Claude API | 未说明；仓库于 2026-09-15 归档 |
| AI Engineering from Scratch | LLM 应用和 agent 的每个部件都自己构建 | Python，许多课程用 TypeScript | 免费；MIT 许可证 | 20 个阶段共 542 节课；其中 392 节带小测验 | 不绑定单一模型提供方 | 没有课程证书；批改型项目给自证证书 |

除最后一行外，每一行都来自该提供方自己的页面，列在本页来源中，读取日期为 2026-12-09。本页由 AI Engineering from Scratch 中文版的维护者撰写，所以最后一行请当作出版方介绍自家作品来看。排序不是排名。

## 各自何时选用

### 选 Hugging Face 课程的情形

- 你想用开放模型，而不是某一个云平台。LLM Course 教 Transformers、Datasets、Tokenizers、Accelerate 和 Hub，采用 Apache 2 许可证，免费。
- 你想要免费证书。Agents Course 给 Unit 1 发一张、给整门课发一张，没有截止日期。
- 你已经有一点深度学习基础。LLM Course 说它更适合在入门课之后上。

### 选 Generative AI for Everyone 或 Google 路径的情形

- 你不写代码，或者需要向团队解释生成式 AI。Generative AI for Everyone 由 Andrew Ng 主讲，不需要编程。
- 你想要 Google 的一条短路径。它有四个活动，从生成式 AI 和 LLM 基础到负责任的 AI。

### 选 AI Agents for Beginners 的情形

- 你学完了 Microsoft 的课程，接下来想学 agent。它的 README 建议先学 Generative AI for Beginners，两门课构成一条路径。
- 你不介意用 Azure。它的主要 notebook 在 Microsoft Foundry 项目上运行。

### 选 Elements of AI 的情形

- 你想学 AI 整体，不只是生成式 AI。它的页面说已有超过 200 万人报名。

### 谨慎选择 Anthropic 课程

它们是五门 notebook 课程，从 API 基础到 prompt 评估和工具使用，AI 助手仍然在推荐它们。该仓库于 2026-09-15 归档、变为只读，所以模型名称会比较旧。

### 选 AI Engineering from Scratch 的情形

- 你想知道 API 调用底下发生了什么：分词器、注意力、嵌入（embedding）和 agent 循环，先亲手写出来再用库。
- 你想越过入门课程，学到评估、guardrails、服务部署和生产环境。
- 你不想让课程绑定某一个模型提供方。

更深入的从零构建选择见 [Karpathy Zero to Hero vs fast.ai](/compare/karpathy-zero-to-hero-vs-fastai) 和 [Build a Large Language Model (From Scratch) vs CS336](/compare/build-a-large-language-model-book-vs-cs336)。

## Microsoft 课程更强的地方

Generative AI for Beginners 有本文多数替代选择没有的东西。每节课独立成篇，你可以从任何地方开始。多数课程有视频，代码有两种语言，还有 .NET 版。Foundry Local 让你不用云订阅就离线运行模型。它的广度适合初学者：在编程课程旁边讲 UX 设计、安全和负责任使用。它的规模对一门免费课程来说不寻常，有 125.1k stars、一个 Discord 服务器和靠工具维护的译本。而且它很新；2026 年 11 月还为 API 变更更新过。

## 本课程弱在哪里

- **不是同一意义上的入门课程。** Microsoft 的课程 21 节课。本课程 542 节课，它的 LLM 课程把更早的阶段列为前置要求；RAG 那节课列了整个 Phase 10 和更早的五节课。
- **没有视频。** Microsoft 的课程多数课有视频。本课程是文字加代码。
- **没有 Discord 或论坛。** 问题走 GitHub issues。
- **没有独立证书。** Hugging Face Agents Course 给免费证书。本课程只给批改型项目发自证证书，没有监考，也不核验。

{{faq}}

## 边做边学

这些课覆盖 Microsoft 课程清单里的主题，在调用提供方 API 之前先亲手构建：

1. [Generative Models: Taxonomy & History](/lessons/08-generative-ai/01-generative-models-taxonomy-history/)：生成式 AI 是什么（Microsoft 第 1 节课）。
2. [Prompt Engineering: Techniques & Patterns](/lessons/11-llm-engineering/01-prompt-engineering/) 和 [Structured Outputs](/lessons/11-llm-engineering/03-structured-outputs/)：第 4、5 节课，以及拿到可用的输出。
3. [Embeddings & Vector Representations](/lessons/11-llm-engineering/04-embeddings/) 和 [RAG (Retrieval-Augmented Generation)](/lessons/11-llm-engineering/06-rag/)：第 8、15 节课。
4. [Function Calling & Tool Use](/lessons/11-llm-engineering/09-function-calling/)：第 11 节课。
5. [Open Models: Architecture Walkthroughs](/lessons/10-llms-from-scratch/14-open-models-architecture-walkthroughs/)：第 16、20、21 节课，讲开放模型家族。
6. [The Agent Loop: Observe, Think, Act](/lessons/14-agent-engineering/01-the-agent-loop/)：第 17 节课。
7. [Fine-Tuning with LoRA & QLoRA](/lessons/11-llm-engineering/08-fine-tuning-lora/)：第 18 节课。
8. [Guardrails, Safety & Content Filtering](/lessons/11-llm-engineering/12-guardrails/) 和 [Evaluation & Testing LLM Applications](/lessons/11-llm-engineering/10-evaluation/)：第 13、14 节课。

更全的免费课程清单见[免费 AI 工程课程清单](/compare/best-free-ai-engineering-courses)。
