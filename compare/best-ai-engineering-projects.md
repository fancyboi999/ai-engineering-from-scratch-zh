---
slug: best-ai-engineering-projects
type: comparison
group: courses
title: "2026 年最适合放进作品集的 AI 工程项目"
description: "五份已发布清单都认同的 AI 工程作品集项目、每个项目证明什么，以及我们的 79 份评分项目简报中哪些能构建它们。"
phrase: "ai engineering projects"
searches: 110
difficulty: 20
searches_date: 2026-12-09
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-09 via treg; data last updated 2026-11-17. The same pull measured 'ai engineer portfolio projects' at 10 searches, with no difficulty score."
updated: 2026-12-09
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/11-llm-engineering/03-structured-outputs
  - phases/11-llm-engineering/09-function-calling
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/11-llm-engineering/10-evaluation
  - phases/14-agent-engineering/30-eval-driven-agent-development
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/11-llm-engineering/08-fine-tuning-lora
  - phases/11-llm-engineering/13-production-app
  - phases/19-capstone-projects/08-production-rag-chatbot
  - phases/19-capstone-projects/03-realtime-voice-assistant
  - phases/19-capstone-projects/07-end-to-end-fine-tuning-pipeline
  - phases/19-capstone-projects/13-mcp-server-with-registry
sources:
  - https://github.com/landedjobs/ai-engineer-portfolio-projects
  - https://www.dataquest.io/blog/ai-projects/
  - https://careery.pro/blog/ai-careers/ai-engineer-project-ideas
  - https://labs.codersarts.com/blog/portfolio-projects/ai-engineer-portfolio-projects
  - https://dev.to/klement_gunndu/5-ai-portfolio-projects-that-actually-get-you-hired-in-2026-5bpl
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/projects
faq:
  - q: "最适合放进作品集的 AI 工程项目是什么？"
    a: "我们读过的五份清单在两个项目上意见一致：一个在真实文档上做检索（RAG）、能引用来源的系统，和一个在设定限制内调用工具的 agent。大多数清单还提到带校验的结构化抽取、部署在 API 后面的服务，以及评估 harness。先做前两个，再按你想要的工作加上其余中合适的。"
  - q: "AI 工程作品集应该有几个项目？"
    a: "比大多数人做的少。Dataquest 说三个选得好的项目就够了，Careery 建议从不同难度层级各选一个、共三个。Landed 的清单说，四到六个做过评估的项目有深度，胜过一长串克隆。每个项目都需要 README、评估得出的数字，以及一份诚实的失败模式清单。"
  - q: "带引导的或教程式项目值得放进作品集吗？"
    a: "改过之后才值得。Codersarts 把教程式项目列为作品集拿不到面试的头号原因，Landed 把复制粘贴的 demo 称为危险信号。带引导的项目教你机制。换上你自己的数据、测一测、部署它、写下哪里坏了，它就变成你的作品。"
  - q: "做这些项目需要 GPU 或付费模型 API 吗？"
    a: "本课程的 79 个评分项目不需要。它们的核心测试用本地 fixture，不需要模型凭据；真实模型是可选的。综合项目简报，比如微调一个 8B 级别的模型，在评分集之外，会注明自己的要求。其他清单要看每个项目的技术栈，因为好几个假设有托管的模型 API。"
  - q: "在这里完成一个项目能拿到证书吗？"
    a: "可以下载一张，但它是自我声明的。当你自己的评分报告显示每个阶段都通过时，项目页面会生成一张可打印的结业证书。它是本地社区记录，不是监考或厂商的凭据，所以仓库和它的评估数字才是评审者眼里真正的证明。"
---

最适合放进作品集的 AI 工程项目，是一个能引用来源、能测量自身错误的检索（RAG）系统，和一个在设定限制内工作的工具调用 agent。我们读过的五份项目清单都提到了两者，大多数还加上结构化抽取、部署好的 API 和评估 harness。本文由 AI Engineering from Scratch（中文版）的维护者发布，我们的 79 份评分项目简报是下面对比的六个来源之一。

## 项目点子一览

| 项目点子 | 向评审者展示什么 | 提到它的清单（共 5 份） | 本站的评分项目 | 本站的级别、语言和时长 |
|---|---|---|---|---|
| 在真实文档上做 RAG，带引用 | 检索、答案有据可依，以及知道答案不在文档里 | 5 | Document QA With Citations and LangChain；Retrieval Evaluation Lab；RAG Freshness Pipeline | 级别 2、2 和 3；Python；每个约 8 小时 |
| 带限制的工具调用 agent | 循环设计、工具权限、根据证据或预算停止 | 5 | Tiny Coding Agent；Research Report Agent；Tool Call Firewall | 级别 1，Python，8 小时；级别 2，Rust、Python 和 TypeScript，7 个阶段，20 小时；级别 4，Rust，8 小时 |
| 带校验的结构化抽取 | 类型化输出、来源片段、不确定字段的复核 | 4 | Document Extraction Review Desk；Meeting Notes to Actions；JSON Schema Output Guard | 级别 2、2 和 1；Python 和 TypeScript；每个约 8 小时 |
| 部署在 API 后面的服务 | 你能交付软件，而不只是 notebook | 3 | 无；每个评分项目都在本地运行 | 只有一节课和综合项目简报 |
| 评估或回归 harness | golden set、发布门禁、版本对比 | 3 | Prompt Regression Tester；Local Model Evaluation Harness；Report Judge | 级别 1、2 和 3；Python；每个约 8 小时 |
| 数据分析师或 text-to-SQL | 安全的查询生成，以及运行过什么的记录 | 4 | CSV Question Workbench | 级别 2，Python，约 8 小时 |
| 语音助手 | 音频处理、流式传输和延迟 | 3 | Voice Note Transcriber Pipeline，它处理录好的语音笔记，不是实时对话。它的离线 demo 跑在提供的 transcript fixture 上；识别你自己的音频需要你提供转写端点 | 级别 3，Python，约 8 小时 |
| 代码评审 agent | 读 diff、组合多个评审者 | 2 | Multi-Agent Code Review Panel；PR Review Reporter | 级别 3，TypeScript；级别 2，Python 和 TypeScript |
| 微调一个小模型 | 训练数据、LoRA、与基础模型对比 | 1 | 无；只有综合项目简报 | 不评分 |
| MCP server | 工具发现和标准协议边界 | 1 | MCP Tool Discovery Workbench；Persistent Memory Server | 级别 4，Python 和 TypeScript，约 10 小时；级别 3，TypeScript 和 Rust |

五份清单是 Landed 的 GitHub 目录、Dataquest、Careery、Codersarts 和一篇 DEV Community 文章，每份读取日期为 2026 年 12 月 9 日，链接在本页的来源中。「提到它的清单」是我们数出的五份中有几份包含这类项目；Landed 在它的十个主题或构建指南之一匹配时计入。最后两列来自本仓库同一天的 `projects/` 文件夹。

## 六个来源对比

| 来源 | 给你什么 | 规模 | 时长估算 | 发布者 |
|---|---|---|---|---|
| Landed，ai-engineer-portfolio-projects | 按主题分组的目录，带参考资料，另有 10 份分步构建指南和 README、评估报告模板 | 10 个主题 86 个项目 | 难度标签，不是小时数 | Landed，一家招聘公司；MIT 许可证免费；链接到它自己的免费课程 |
| Dataquest，Best AI Projects to Build in 2026 | 从入门到可放进作品集的顺序，附该做哪三个的建议 | 10 个项目 | 每个 1 个周末到 4 周 | Dataquest，日期为 2026 年 7 月 4 日；链接到它的 AI Engineering in Python 职业路径 |
| Careery，project ideas for AI engineers | 按难度排名，每个项目带一个 Cursor prompt | 8 个项目 | 1 到 2 天至 2 到 4 周 | Careery，发布于 2026 年 2 月 12 日；页面还宣传 Premium 计划 |
| Codersarts，AI engineer portfolio projects | 每个点子的业务问题、架构和技术栈 | 10 个项目 | 每个 2 到 6 周 | Codersarts，日期为 2026 年 7 月 15 日；结尾推销它的导师项目 |
| 一篇 DEV Community 文章 | 每个项目的简短代码，用 LangChain、LangGraph、DeepEval 和 FastAPI | 5 个项目 | 未注明 | 一位 DEV 个人作者；发布于 2026 年 3 月 7 日 |
| AI Engineering from Scratch 项目（本站） | 每个项目一份起始工作区、累进的阶段测试和参考解 | 79 个就绪，另有 25 个计划中 | 大多数约 8 小时；少数 10 到 20 小时 | 本课程的维护者；免费 |

前五份是点子清单：告诉你做什么，构建留给你自己。我们的是一套评分简报：你在自己的工作区实现每个阶段，本地评分器对你的代码跑测试。这个区别就是选哪一种的理由。

## 如何选择

### 选点子清单的情形

- 你已经知道如何构建机制，需要一个目标。Dataquest 的顺序和 Landed 的打磨清单（架构图、干净克隆搭建、demo、带三个或更多指标的评估表、成本、失败模式）是最有用的部分。
- 你想从第一天起就用流行框架。DEV 文章的代码用 LangChain、LangGraph、DeepEval 和 FastAPI。

### 选评分简报的情形

- 你还不知道检索打分、agent 的停止条件或发布门禁内部如何工作，想让测试告诉你什么时候做对了。
- 你没有 GPU，也没有 API 预算。核心测试跑在本地 fixture 上。
- 你想在写它之前先看到测量。比如 Retrieval Evaluation Lab 计算 k 处的 precision 和 recall，并逐个查询对比两个系统。

### 选你的三个

如果做三个，覆盖 RAG、agent 和评估。在我们的目录里可以是 Document QA With Citations，然后 Tiny Coding Agent 或 Research Report Agent，再 Prompt Regression Tester。想做更长的，[Production RAG Chatbot 综合项目](/lessons/19-capstone-projects/08-production-rag-chatbot/)用约 30 小时描述完整的生产形态，它是简报而非评分项目。

## 这个目录弱在哪里

- **项目是带引导的。** 评审者打开一份做完的简报，会看到你跟随了我们的阶段。Codersarts 和 Landed 都警告不要教程克隆。置顶之前，换掉数据、领域或界面。
- **什么都没有部署。** 每个评分项目都在你的机器上运行。Landed 和 Careery 都要求在线 demo 链接。我们的[生产应用课程](/lessons/11-llm-engineering/13-production-app/)覆盖服务侧；部署要你自己做。
- **fixture 是我们的。** 我们的项目 README 说，评估分数描述的是已发布的 fixture，并不确立生产表现。引用数字之前，先在你自己的文档上跑一遍。
- **目录的空白。** 没有评分的微调项目，也没有实时语音 agent。两者都只以综合项目简报形式存在：[微调流水线综合项目](/lessons/19-capstone-projects/07-end-to-end-fine-tuning-pipeline/)和[实时语音综合项目](/lessons/19-capstone-projects/03-realtime-voice-assistant/)。
- **证书是自我声明的。** 无监考、无独立验证。

## 把简报变成作品集项目

完成各阶段，然后做评审者会看的部分。把 fixture 换成你熟悉领域的文档集。写一个小的 golden set，报告一处改动前后的三个数字。把工具放在 API 后面，录一个简短 demo。写一份 README，包含问题、图、数字、成本和仍然失败的案例。上面的清单在证据的这个顺序上意见一致，即使它们在项目上意见不一。

MCP 项目方面，评分项目 MCP Tool Discovery Workbench 与 [MCP server 综合项目](/lessons/19-capstone-projects/13-mcp-server-with-registry/)配套，后者加上注册表、授权和审计。完整目录在[项目页面](/projects)，[面试题库](/interviews)有相同主题的题目，供评审者问你为什么这样选择时用。

{{faq}}

## 边做边学

上面的每个项目点子都建立在几节课之上。开始对应项目之前先读这些：

1. [RAG (Retrieval-Augmented Generation)](/lessons/11-llm-engineering/06-rag/)，然后 [Advanced RAG (Chunking, Reranking, Hybrid Search)](/lessons/11-llm-engineering/07-advanced-rag/)：RAG 项目。
2. [Structured Outputs: JSON, Schema Validation, Constrained Decoding](/lessons/11-llm-engineering/03-structured-outputs/)：抽取项目。
3. [Function Calling & Tool Use](/lessons/11-llm-engineering/09-function-calling/) 和 [The Agent Loop: Observe, Think, Act](/lessons/14-agent-engineering/01-the-agent-loop/)：agent 项目。
4. [Evaluation & Testing LLM Applications](/lessons/11-llm-engineering/10-evaluation/) 和 [Eval-Driven Agent Development](/lessons/14-agent-engineering/30-eval-driven-agent-development/)：评估 harness。
5. [Building an MCP Server: Stateless Python and TypeScript](/lessons/13-tools-and-protocols/07-building-an-mcp-server/)：MCP 项目。
6. [Fine-Tuning with LoRA & QLoRA](/lessons/11-llm-engineering/08-fine-tuning-lora/)：我们的评分项目都没覆盖的微调点子。
7. [Building a Production LLM Application](/lessons/11-llm-engineering/13-production-app/)：每份清单都要求的部署步骤。
