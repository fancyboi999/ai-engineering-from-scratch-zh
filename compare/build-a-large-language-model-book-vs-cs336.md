---
slug: build-a-large-language-model-book-vs-cs336
type: comparison
group: courses
title: "CS336 vs《Build a Large Language Model From Scratch》（2026）"
description: "对比斯坦福 CS336、Raschka 的《Build a Large Language Model (From Scratch)》和 AI Engineering from Scratch：费用、前置要求、范围和硬件。"
phrase: "cs336"
searches: 3600
difficulty: 39
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04 via treg; data last updated 2026-11-19. The book's title phrase (1,300 searches) is reserved for a separate guide, so this page targets the course name."
updated: 2026-12-09
lessons:
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/07-transformers-deep-dive/07-gpt-causal-language-modeling
  - phases/07-transformers-deep-dive/12-kv-cache-flash-attention
  - phases/07-transformers-deep-dive/13-scaling-laws
  - phases/10-llms-from-scratch/02-building-a-tokenizer
  - phases/10-llms-from-scratch/03-data-pipelines
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/10-llms-from-scratch/05-scaling-distributed
  - phases/10-llms-from-scratch/06-instruction-tuning-sft
  - phases/10-llms-from-scratch/08-dpo
  - phases/10-llms-from-scratch/10-evaluation
  - phases/11-llm-engineering/08-fine-tuning-lora
sources:
  - https://cs336.stanford.edu/
  - https://www.manning.com/books/build-a-large-language-model-from-scratch
  - https://github.com/rasbt/LLMs-from-scratch
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh
faq:
  - q: "斯坦福 CS336 可以免费跟着学吗？"
    a: "课程网站没有标价。它公开讲义材料，链接了 YouTube 录像播放列表和作业代码，还有一节专门讲在家跟学时的 GPU 算力。据我们对网站的理解，通过 Gradescope 提交评分、答疑时间和五个学分，是留给在读斯坦福学生的。"
  - q: "《Build a Large Language Model (From Scratch)》多少钱？"
    a: "2026 年 12 月 4 日，Manning 页面上的标价是电子书 54.99 美元，纸质版 59.99 美元（含电子书）。当天页面显示 35% 折扣，订阅 Manning 也能读到这本书。GitHub 上的代码仓库是公开的。"
  - q: "学 CS336 或这本书需要 GPU 吗？"
    a: "这本书不需要：它的仓库说，正文章节的代码设计为在普通笔记本上运行。CS336 的一部分需要。课程建议先在 CPU 上调试，再用 GPU 跑作业 1、4、5 的训练，以及作业 2 的基准测试。"
  - q: "CS336 和这本书哪个更难？"
    a: "CS336 的要求高得多。它要求熟练掌握 Python，有深度学习和系统优化经验，学过大学微积分、线性代数、概率和一门机器学习课，并且说明学生拿到的脚手架很少。这本书的仓库要求扎实的 Python 基础，Manning 页面补充说要懂一些机器学习，附录会介绍 PyTorch。"
  - q: "三样可以一起用吗？"
    a: "可以。一个可行的顺序是：先读这本书，在笔记本上做出一个完整的小模型；再做 CS336 的作业，用更高难度练系统、数据和 scaling 方面的功夫。发布本页的 AI Engineering from Scratch 的课，可以当作单个主题的文字参考，也是你转去做应用时的下一步。"
---

想要一个能在笔记本上跑完的、有人带着做的完整项目，读 Sebastian Raschka 的《Build a Large Language Model (From Scratch)》。已经懂深度学习，想做研究生水平、脚手架很少的作业（包括系统和数据方面），就跟斯坦福 CS336。AI Engineering from Scratch 用免费的文字课程覆盖同一个核心，并继续讲到应用。

本页由 AI Engineering from Scratch 的维护者撰写。

## CS336 vs 这本书 vs AI Engineering from Scratch：一览

| | Build a Large Language Model (From Scratch) | Stanford CS336: Language Modeling from Scratch | AI Engineering from Scratch |
|---|---|---|---|
| 适合 | 第一次完整构建 LLM，自己一个人在笔记本上做 | 有深度学习经验、想做高难度开放式作业的工程师 | 想学 LLM 核心，以及之后的应用工作的读者 |
| 它是什么 | Sebastian Raschka 的一本 368 页的书（Manning，2024 年 9 月），带公开代码仓库 | 斯坦福 5 学分课程；2026 年春季学期列出 19 讲和 5 个作业 | 一套文字课程：20 个阶段、542 节课，其中 LLMs from Scratch 阶段有 24 节 |
| 价格 | 标价电子书 54.99 美元，纸质版 59.99 美元（含电子书）。代码仓库公开 | 未标明。讲义材料、录像和作业代码公开链接 | 免费 |
| 前置要求 | 扎实的 Python 基础（仓库）；Manning 页面补充要懂一些机器学习。PyTorch 基础有用但非必需 | 熟练的 Python、深度学习和系统经验、微积分、线性代数、概率、一门机器学习课 | 会写代码；懂 Python 更好 |
| 范围 | 文本数据、注意力、GPT 模型、预训练、分类微调和指令微调；附录讲 LoRA | 分词器、模型和优化器；性能剖析和 Triton 版 FlashAttention2；scaling laws；Common Crawl 数据过滤；微调和面向推理的强化学习 | 分词器、数据管线、预训练小型 GPT、分布式训练、指令微调、RLHF、DPO、评估、量化、推理 |
| 硬件 | 正文章节代码可在普通笔记本上运行 | 部分作业需要 GPU；网站列出单张 B200 的云端价格为每小时 4.99 到 7.49 美元 | 没有统一要求；因课而异 |
| 视频 | 配套 17 小时 15 分钟的视频课程 | YouTube 播放列表里的讲课录像 | 无 |
| 练习 | 每章有练习和答案；另有免费的 170 页 Test Yourself PDF | 五个脚手架很少的作业 | 每课有可运行代码，多数课带简短测验（2026 年 12 月 4 日为 542 节中的 392 节） |
| 学分或证书 | 未标明 | 5 学分；据我们对网站的理解，面向在读斯坦福学生 | 没有课程证书。每个评分项目在你本地评分器报告通过全部阶段后，可下载一份完成证书；这是自我声明，没有监考，也没有独立核验 |
| 语言和库 | Python 和 PyTorch，不用外部 LLM 库 | 主要是 Python，使用 PyTorch | Python 配 NumPy 和 PyTorch；很多课还有 TypeScript 版，部分有 Rust、Julia 或 Go |

书和课程一侧的内容来自它们各自的页面（列在本页 sources 中），读取于 2026-12-04。当天 Manning 显示 35% 折扣，所以你看到的价格可能更低。GPU 价格是 CS336 网站列出的 2026 年 3 月 28 日公开价格。本页由 AI Engineering from Scratch 的维护者撰写，所以第三列请当作出版方对自家作品的描述来读。

## 怎么选

### 选这本书，当你

- 想从第一页到最后一页只做一个项目。Manning 的描述是：先写一个基础模型，把它改成文本分类器，再改成能遵循指令的聊天机器人。
- 手头只有一台笔记本。仓库说主要章节设计为能在笔记本上于合理时间内跑完。
- 想要作者统一的叙述和固定的文本。仓库说它的主代码与纸质书保持一致。
- 想自测。每章有带答案的练习，Manning 还提供免费 PDF，每章约 30 道测验题。
- 刚接触 PyTorch。附录 A 是它的入门介绍。

### 选 CS336，当你

- 已经满足它的前置要求：深度学习、PyTorch，以及内存层次这类系统概念。
- 想学小型构建会跳过的部分：性能剖析、自定义 attention kernel、分布式训练、拟合 scaling law，以及把原始 Common Crawl 数据变成训练数据。
- 想要难度。课程网站说，学生写的代码量至少比其他课程多一个数量级。
- 想听斯坦福教师的讲课。2026 年春季学期的授课人是 Tatsunori Hashimoto 和 Percy Liang。
- 是斯坦福学生，想要学分。

### 选 AI Engineering from Scratch，当你

- 想要免费、在浏览器里就能读的材料，不用买。
- 想查某一个主题，比如 byte pair encoding 或 DPO，而不必承诺啃完整本书或上一个学期。
- 还需要模型做出来之后的内容：检索、工具调用、agent、评估和推理服务在同一套课程里各有独立阶段。
- 想要一部分用 Python 之外语言写的代码。

## 本课程的短板

- **单一构建的深度。** 这本书用 368 页讲一个模型，从头到尾保持同一份代码。这里把同样的内容拆成了独立的课。
- **大规模系统工作。** CS336 的作业要你写 Triton 版 FlashAttention2、搭分布式训练、处理 Common Crawl 数据。本课程有这些主题的课，但没有这个规模的作业。
- **没有讲课视频。** 这本书有配套视频课程，CS336 有讲课录像。本课程都没有。
- **没有学分，也没有纸质书。** 没有学分，没有课程证书，没有实体书。评分项目只提供自我声明的完成证书，没有监考，也没有独立核验。
- **没有批改。** CS336 会给在读学生的作业打分。这里是你自己跑代码、做简短测验，没人批改。
- **作者来源。** 书出自一位署名作者，CS336 出自大学课程团队。本课程由一位维护者和社区贡献者撰写。

## 三者如何对应

书和 CS336 起点相同：分词器、注意力、transformer 语言模型、训练循环。区别在之后。书接着讲为两个任务微调一个小模型。CS336 接着讲系统、scaling、数据和对齐。本课程的 LLMs from Scratch 阶段用单课的篇幅覆盖类似的清单，然后交给讲应用的阶段。想看同一领域的视频课程，见 [Karpathy Zero to Hero vs fast.ai](/compare/karpathy-zero-to-hero-vs-fastai)。

{{faq}}

## 边做边学

本课程中的这些课，覆盖与书的章节和课程作业相同的主题：

1. [Building a Tokenizer from Scratch](/learn/llms-from-scratch/building-a-tokenizer)：书第 2 章；CS336 作业 1。
2. [Self-Attention from Scratch](/learn/transformers-deep-dive/self-attention-from-scratch)：书第 3 章。
3. [GPT — Causal Language Modeling](/learn/transformers-deep-dive/gpt-causal-language-modeling)：书第 4 章。
4. [Pre-Training a Mini GPT (124M Parameters)](/learn/llms-from-scratch/pre-training-mini-gpt)：书第 5 章；CS336 作业 1。
5. [KV Cache, Flash Attention & Inference Optimization](/learn/transformers-deep-dive/kv-cache-flash-attention) 和 [Scaling: Distributed Training, FSDP, DeepSpeed](/learn/llms-from-scratch/scaling-distributed)：CS336 作业 2 的主题。
6. [Scaling Laws](/learn/transformers-deep-dive/scaling-laws)：CS336 作业 3。
7. [Data Pipelines for Pre-Training](/learn/llms-from-scratch/data-pipelines)：CS336 作业 4。
8. [Instruction Tuning (SFT)](/learn/llms-from-scratch/instruction-tuning-sft) 和 [DPO: Direct Preference Optimization](/learn/llms-from-scratch/dpo)：书第 7 章；CS336 作业 5。
9. [Fine-Tuning with LoRA & QLoRA](/learn/llm-engineering/fine-tuning-lora)：书附录 E。
10. [Evaluation: Benchmarks, Evals, LM Harness](/learn/llms-from-scratch/evaluation)：CS336 一讲的主题。
