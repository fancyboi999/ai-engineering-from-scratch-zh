---
slug: ai-engineer-interview-prep-resources
type: comparison
group: courses
title: "AI 工程师面试题：9 个备考资源对比"
description: "9 个 AI 工程师面试题资源，按规模、答案、费用和公司覆盖面对比。本文由其中一家发布，我们把自己排在第四。"
phrase: "ai engineer interview questions"
searches: 390
difficulty: 3
searches_date: 2026-12-09
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-09 via treg; data last updated 2026-11-16"
updated: 2026-12-09
lessons:
  - phases/03-deep-learning-core/03-backpropagation
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/10-llms-from-scratch/01-tokenizers
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/11-llm-engineering/10-evaluation
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/14-agent-engineering/26-failure-modes-agentic
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/10-llms-from-scratch/11-quantization
  - phases/17-infrastructure-and-production/06-sglang-radixattention
sources:
  - https://github.com/ombharatiya/AI-Engineer-Interview-Questions
  - https://github.com/landedjobs/awesome-ai-engineer-interview
  - https://github.com/JustInCache/awesome-ai-interviews
  - https://igotanoffer.com/en/advice/ai-engineer-interview
  - https://www.interviewquery.com/p/ai-engineer-interview-questions
  - https://www.oreilly.com/library/view/ai-engineering-interviews/9798341623521/
  - https://codebasics.io/blog/how-to-prepare-for-ai-engineering-interviews-in-30-days
  - https://neetcode.io/
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/interviews
faq:
  - q: "AI 工程师面试题最好的免费资源是什么？"
    a: "如果只选一个免费来源，我们读过的里面最大的是 GitHub 上的 AI-Engineer-Interview-Questions 仓库，有 1,254 道带完整解答的题目，以及 33 家公司的题集。Landed 的 awesome-ai-engineer-interview 规模小一些，但把面试流程的每一轮都梳理了出来。两者都聚焦 AI 主题，所以通用算法轮还要再配一个刷题网站。"
  - q: "2026 年 AI 工程师面试会问什么？"
    a: "Landed 的指南和最大的那个题库都覆盖五个方面：语言模型如何工作、检索（RAG）、agent 与工具使用、评估，以及 AI 产品的系统设计。多数面试流程还保留一轮编程和一轮行为面试。Landed 的流程图还加了一道 take-home，其中评估部分是评分重点。"
  - q: "AI 工程师面试包含 LeetCode 式的编程题吗？"
    a: "有的有，有的没有。Landed 的流程图建议练基本功，比如凭记忆写出注意力、分词器或 LoRA，而不是刷难题；它还提到第二轮编程考的是限流器这类应用系统。如果职位描述里列了通用编程轮，NeetCode 这类网站能覆盖；AI 题库则不能。"
  - q: "准备 AI 工程师面试需要多久？"
    a: "取决于你已经会多少。AI-Engineer-Interview-Questions 仓库给出了从几天到八周不等的计划。Interview Query 有一个 7 到 14 天的快速入门。Codebasics 排了 30 天，并说明 30 天可能不足以从零学会 AI 工程，只能把已经会的东西整理好。"
  - q: "能免费练 AI 工程师模拟面试吗？"
    a: "可以，但有限制。可以请同行免费面你，不过 IGotAnOffer 指出，同行的反馈未必可信。本课程带一个 interview-prep skill，编程 agent 用它来一次问一道题、等你作答、再对照题库评分。它是练习工具，不是真人面试官。"
---

用一个带完整解答的免费题库、一份讲清各轮面试的指南，再单独练编程；没有哪个资源能覆盖每一轮。我们读过的最大的免费题库是 GitHub 上的 AI-Engineer-Interview-Questions 仓库，有 1,254 道题和 33 家公司的题集；Landed 的仓库则把面试流程的每一轮都梳理了出来。本文由 AI Engineering from Scratch（中文版）的维护者发布，我们把自己的面试题库排在第四。

## 9 个资源一览

| # | 资源 | 最适合 | 费用 | 内容 | 公司专项 | 答案 |
|---|---|---|---|---|---|---|
| 1 | AI-Engineer-Interview-Questions（ombharatiya，GitHub） | 最大的免费题库，附按剩余时间划分的学习计划 | 免费；MIT 许可证 | 1,254 道题、10 个系统设计案例、19 个可运行的编程挑战、10 个岗位的指南 | 33 家公司的题集 | 完整解答 |
| 2 | awesome-ai-engineer-interview（Landed，GitHub） | 面试流程每一轮的地图，以及每轮怎么准备 | 免费；MIT 许可证 | 272 道题，每道标注来源，10 个完整系统设计 | 17 家公司的面试流程 | 完整解答和系统设计 |
| 3 | awesome-ai-interviews（JustInCache，GitHub） | 按岗位和经验水平浏览 | 免费；README 写的是 MIT，仓库侧边栏写的是 Apache-2.0 | 700+ 道题，覆盖 5 个岗位、3 个级别和 13 个主题页，另有速查表 | 4 家公司的风格指南 | 完整答案，如 README 所述 |
| 4 | AI Engineering from Scratch 面试题库（本站） | 调试轮和事故轮，以及与课程绑定的答案 | 免费 | 23 张卡片里 482 道题和 60 个事故场景，7 种岗位视图；另有 51 道编程练习题 | 无；题库不点名任何公司 | 简短答案、完整答案、追问和错误答案，折叠到你主动展开为止 |
| 5 | IGotAnOffer AI 工程师面试指南 | 面试官如何评判答案，附教练的意见 | 文章免费；同一网站的付费辅导收费 | 五个方面的示例题：LLM 与 RAG、ML 深度、系统设计、编程、行为面试 | 链接到部分公司的单独指南 | 示例答案 |
| 6 | Interview Query AI 工程师指南 | 流程的各个阶段和一个短期学习计划 | 文章免费；Premium、模拟面试和辅导收费，价格未注明 | 一篇长指南：按级别划分的题目、系统设计案例、工具类题单、薪资范围 | 链接到部分公司的单独指南 | 核心技术题的参考答案 |
| 7 | AI Engineering Interviews（O'Reilly 图书） | 一本从头读到尾的结构化图书 | O'Reilly 会员；页面未注明价格 | 300 道按难度组织的题 | 未注明 | 附常见坑和要点的参考答案 |
| 8 | Codebasics 30 天计划 | 按天排的日程表 | 文章免费 | 四周计划、按主题划分的常见题、练习项目点子 | 无 | 只有题单，没有答案 |
| 9 | NeetCode | 通用编程轮 | 学习计划免费；Pro 价格未注明 | 1,000+ 道题；Blind 75、NeetCode 150 和 NeetCode 250 题单，带视频讲解 | 按公司划分的题单 | 视频讲解 |

除第 4 行外，每一行都来自该资源自己的页面，列在本页的来源中，读取日期为 2026 年 12 月 9 日。第 4 行来自本仓库同一天的 `interviews/` 文件夹。题量是各发布方自己的数字；我们没有逐个去数。

## 这份清单的排序方式

顺序是我们对「准备 AI 工程师面试的软件工程师应该先看哪里」的判断。我们发布第 4 行，所以请据此权衡。这 9 个是我们从 2026 年 12 月 AI 助手针对这个问题提到的资源中选出来的，不是一次完整的调研。

第 1 到 3 行排在我们前面，有两个原因。它们都有公司专项材料，第 1、2 行还用学习计划或逐轮地图覆盖了整个流程。我们的完全没有公司材料。第 5 到 9 行排在后面是我们的判断：第 5、6、8 行是单篇文章，第 7 行需要付费会员，第 9 行只覆盖通用编程。它们各自仍然是其「最适合」一列所说的正确选择。

## 每一轮用哪个资源

| 轮次 | 在哪里练 | 本课程里有什么 |
|---|---|---|
| 通用编程（算法） | NeetCode | 未覆盖 |
| 从零写代码（注意力、分词器、优化器） | 第 1 行的 19 个挑战；Landed 的编程题 | 编程卡片（22 项）和 51 道带测试的练习题 |
| 模型与 LLM 深度 | 第 1 到 3 行和 O'Reilly 的书 | 19 张主题卡片，从数学到安全 |
| AI 系统设计 | 第 1 行的 10 个案例；Landed 的 10 个完整设计 | 系统设计卡片（22 项） |
| 调试线上系统 | 其他资源很少有专门章节 | 60 个带证据的事故场景 |
| 行为面试 | IGotAnOffer 和 Interview Query | 行为面试卡片（16 项） |
| 某家公司的具体流程 | 第 1、2、3 行 | 未覆盖 |

## 我们的面试题库包含什么

题库在[面试题页面](/interviews)，每道题一页。每道题先给出面试官会怎么问的题面，然后是简短答案、带推理和数字的完整答案、三到五个越来越难的追问、两到五个引用的错误答案及各自错在哪里的说明，以及一行指出讲这道题的课程。答案折叠到你主动展开为止，你可以先自己试。

482 道题按类型打了标签：131 道概念、88 道设计、84 道调试、75 道权衡、45 道读代码、34 道估算、25 道 take-home。按级别，68 道是筛选题，198 道是工作级别，153 道是高级，63 道是 staff 级别。

两条规则让它与众不同。第一，答案中每个不小于 10 的数字都必须来自仓库里的某个文件，通常是记录了真实测量的课程或手册章节。比如一道关于 prompt 布局的题，引用了一次运行：2,999-token 的 system prompt 开头放一个请求 ID，把首 token 中位延迟从 45.1 ms 拉高到 1255.3 ms；[prefix cache 课程](/lessons/17-infrastructure-and-production/06-sglang-radixattention/)讲了为什么。第二，60 个场景是基于真实日志构建的调试轮：你看到系统、变更和症状，然后逐段读证据。系统按版本命名，比如 SGLang 0.5.22，或在某块具名 GPU 上的 vLLM 0.31.0。

模拟面试方面，仓库带一个 interview-prep skill。编程 agent 问一道题或一个场景，等你作答，对照题库评分，逐个追问，并把每个缺口指向一节课。

## 这个题库弱在哪里

- **没有公司专项题。** 校验器会拒绝公司名，所以题库没法告诉你某家实验室问什么。第 1 到 3 行可以。
- **是写出来的，不是收集来的。** 维护者根据课程自己的内容和测量写了这些题。它们不是候选人的真实反馈；Landed 给它的 272 道题每道都标注了来源。
- **没有真人反馈。** interview-prep skill 是 agent 对照书面答案评分。它没法像教练或同行那样判断你的临场表现。
- **没有算法练习。** 那一轮请用 NeetCode 或同类网站。
- **深度不均。** 有些卡片还没达到计划规模；GPU 显存与量化卡片计划 15 项，目前只有 10 项。
- **只有文字。** 没有视频。

## 组合使用的计划

先读 Landed 的流程图，弄清有哪些轮次。拿第 1 行的 AI Engineer 75 题单，每道先出声作答再看答案。用我们按岗位划分的卡片和它们链接的课程补上暴露出的缺口。如果岗位要跑生产系统，做两三个我们的事故场景。如果职位描述列了编程轮，用 NeetCode 练。正式面试前，至少和真人做一次模拟面试。

你会被要求讲解的项目，见 [AI 工程作品集项目对比](/compare/best-ai-engineering-projects)。这些主题背后的学习顺序，见[学习路径](/learning-paths)。

{{faq}}

## 边做边学

这些课程讲上面每个题库都会出现的主题。每节都亲手构建机制，这样你能讲明白，而不是背下来：

1. [Backpropagation from Scratch](/lessons/03-deep-learning-core/03-backpropagation/)：深度学习深度轮。
2. [Self-Attention from Scratch](/lessons/07-transformers-deep-dive/02-self-attention-from-scratch/) 和 [Tokenizers: BPE, WordPiece, SentencePiece](/lessons/10-llms-from-scratch/01-tokenizers/)：两个最常见的从零写代码任务。
3. [RAG (Retrieval-Augmented Generation)](/lessons/11-llm-engineering/06-rag/) 和 [Advanced RAG (Chunking, Reranking, Hybrid Search)](/lessons/11-llm-engineering/07-advanced-rag/)：检索题和 RAG 系统设计。
4. [Evaluation & Testing LLM Applications](/lessons/11-llm-engineering/10-evaluation/)：上面每份指南都强调的评估题。
5. [The Agent Loop: Observe, Think, Act](/lessons/14-agent-engineering/01-the-agent-loop/)、[Failure Modes: Why Agents Break](/lessons/14-agent-engineering/26-failure-modes-agentic/) 和 [MCP Fundamentals: Stateless Requests and JSON-RPC](/lessons/13-tools-and-protocols/06-mcp-fundamentals/)：agent、工具和协议。
6. [Quantization: Making Models Fit](/lessons/10-llms-from-scratch/11-quantization/)：GPU 显存和推理成本。
