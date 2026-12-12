---
slug: best-llm-courses
type: comparison
group: courses
title: "2026 年最佳 LLM 课程：弄懂 LLM 如何工作"
description: "八门从零讲清 LLM 如何工作的课程，按费用、时长、前置要求和要构建的东西对比。本文由其中一门的维护者发布，它排在第六。"
phrase: "llm course"
searches: 480
difficulty: 36
searches_date: 2026-12-09
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-09 via treg; data last updated 2026-11-16. The same pull measured 'llm from scratch' at 590 searches (difficulty 30) and 'best llm course' at 50 (difficulty 0). 'llm from scratch' is close to the title of the book covered on the CS336 comparison, so this page targets the course phrase."
updated: 2026-12-09
lessons:
  - phases/03-deep-learning-core/03-backpropagation
  - phases/03-deep-learning-core/10-mini-framework
  - phases/10-llms-from-scratch/02-building-a-tokenizer
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/07-transformers-deep-dive/04-positional-encoding
  - phases/07-transformers-deep-dive/07-gpt-causal-language-modeling
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/07-transformers-deep-dive/12-kv-cache-flash-attention
  - phases/07-transformers-deep-dive/11-mixture-of-experts
  - phases/10-llms-from-scratch/06-instruction-tuning-sft
  - phases/10-llms-from-scratch/07-rlhf
  - phases/10-llms-from-scratch/11-quantization
sources:
  - https://karpathy.ai/zero-to-hero.html
  - https://github.com/karpathy/build-nanogpt
  - https://www.manning.com/books/build-a-large-language-model-from-scratch
  - https://github.com/rasbt/LLMs-from-scratch
  - https://www.freecodecamp.org/news/code-an-llm-from-scratch-theory-to-rlhf/
  - https://cs336.stanford.edu/
  - https://www.deeplearning.ai/courses/how-transformer-llms-work
  - https://huggingface.co/learn/llm-course/chapter1/1
  - https://github.com/mlabonne/llm-course
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh
faq:
  - q: "从零学 LLM 如何工作，最好的课程是哪门？"
    a: "对多数已经会写 Python 的人来说，是 Andrej Karpathy 的 Neural Networks: Zero to Hero。它在八个视频里依次构建反向传播、字符级语言模型，再到 GPT 和它的分词器。如果你更喜欢一本能在笔记本电脑上跑的书，选 Sebastian Raschka 的 Build a Large Language Model (From Scratch)。如果你已经懂深度学习，想学系统和规模，选 Stanford CS336。"
  - q: "可以免费学 LLM 如何工作吗？"
    a: "可以。Zero to Hero、build-nanogpt、freeCodeCamp 的课程和 CS336 的录像都是公开视频，Hugging Face LLM Course 也说它完全免费。Raschka 的书电子版定价 $54.99，不过它的代码仓库是公开的。免费也可能要花算力钱：build-nanogpt 估计约需 $10 的云 GPU 时间，CS336 也列出了自学用的 GPU 租用价格。"
  - q: "从零学 LLM 需要 GPU 吗？"
    a: "起步不需要。Raschka 的仓库说主要章节代码能在普通笔记本电脑上跑，Zero to Hero 也是从 micrograd 和 bigram 字符级模型开始。后面就需要 GPU 了：build-nanogpt 建议用云 GPU 机器复现 GPT-2 (124M)，CS336 也建议为五次作业中四次的训练运行和基准测试准备 GPU。"
  - q: "上 LLM 课程之前需要什么数学基础？"
    a: "入门课程需要的比你想的少。Zero to Hero 要求扎实的 Python 和入门级数学，比如知道导数和高斯分布。Hugging Face 要求不错的 Python，并建议先上一门深度学习入门课。CS336 要求大学水平的微积分、线性代数、概率与统计，还要先上过一门机器学习课。"
  - q: "应该先弄懂 LLM 如何工作，再做 LLM 应用吗？"
    a: "有帮助，但不是必须。知道分词、注意力和采样如何工作，分析 prompt、上下文和成本问题会容易些。如果你只想要直觉，DeepLearning.AI 的 How Transformer LLMs Work 是个短选择。如果目标是做应用，通常花几周看内部原理就够了，然后继续往下走。"
---

对多数会写 Python 的人来说，Andrej Karpathy 的 Neural Networks: Zero to Hero 是最好的起点：八个公开视频，用代码从零构建反向传播，再到 GPT 和它的分词器。如果你更喜欢一本能在笔记本电脑上跑的书，选 Sebastian Raschka 的 Build a Large Language Model (From Scratch)；如果你已经懂深度学习，选 Stanford CS336。这份清单由 AI Engineering from Scratch（中文版）的维护者发布，它排在第六。

## 8 门 LLM 课程速览

| # | 课程 | 适合 | 费用 | 时长与形式 | 前置要求 | 你会构建什么 |
|---|---|---|---|---|---|---|
| 1 | Neural Networks: Zero to Hero (Andrej Karpathy) | 一步步亲手构建，理解 LLM | 未标价；YouTube 公开视频 | 8 个视频，共 14h32m；课程大纲写的是 "ongoing" | 扎实的 Python、入门级数学 | micrograd、字符级语言模型、GPT、GPT 分词器 |
| 2 | Build a Large Language Model (From Scratch) (Sebastian Raschka) | 在一本书里完成一次完整构建，在笔记本电脑上跑 | 定价电子版 $54.99、纸质版 $59.99；代码公开 | 368 页；配套视频课程 17h15m | 扎实的 Python 基础 | 一个 GPT 模型，先预训练，再微调做分类和遵循指令 |
| 3 | Let's reproduce GPT-2 (Karpathy, build-nanogpt) | 上完 Zero to Hero 后，训练一个真实规模的小模型 | 未标价；据 README，约 $10 云 GPU 时间 | 一节视频课，附逐步提交的 commits | 未说明；接在 Zero to Hero 之后 | 从空文件构建 GPT-2 (124M)；没有聊天微调 |
| 4 | Code an LLM From Scratch: Theory to RLHF (freeCodeCamp) | 在一个长视频里学现代组件和对齐 | 未标价；YouTube 公开视频 | 约 6 小时；代码在 GitHub 上 | 未说明 | 一个带 RMSNorm、RoPE、KV cache 和 MoE 的小模型，然后做 SFT、奖励模型和用 PPO 做 RLHF |
| 5 | Stanford CS336: Language Modeling from Scratch | 研究生水平的系统、数据与规模 | 未标价；录像和作业公开；GPU 租用每小时 $4.99 到 $7.49 | 2026 年春季学期 19 讲、5 次作业 | Python、深度学习与系统、微积分、线性代数、概率、先上过一门 ML 课 | 分词器、模型和优化器；用 Triton 写 FlashAttention2；扩展定律；数据过滤；面向推理的 SFT 和 RL |
| 6 | AI Engineering from Scratch（本站） | 文字课程逐个构建每个部件，然后继续讲应用 | 免费 | LLMs from Scratch 阶段 24 节课，Transformers Deep Dive 阶段 16 节课；没有视频 | 会写代码；会 Python 更好 | 分词器、注意力、GPT、预训练、SFT、RLHF、DPO、量化，分散在各节课里 |
| 7 | How Transformer LLMs Work (DeepLearning.AI) | 动手构建之前或代替构建的简短可视化讲解 | "Enroll for Free"；评分测验和成就证书需要 Pro | 1h44m：13 节视频课、2 个代码示例 | 未说明；标注为 Beginner | 不从零构建；你读 Hugging Face Transformers 里的 transformer 代码 |
| 8 | Hugging Face LLM Course | 使用、微调和分享开源模型 | 免费 | 12 章，每章约 6 到 8 小时工作量 | 不错的 Python；先上一门深度学习入门课 | 用 Hugging Face 的库微调模型、做 demo |

除第 6 行外，每一行都来自该课程自己的页面，这些页面列在本页的 sources 中，读取日期为 2026-12-09。14h32m 是我们把 Zero to Hero 页面上各视频时长加总的结果。那天 Manning 显示 35% 折扣，所以你看到的书价可能更低。GPU 价格是 CS336 网站列出的 2026 年 3 月 28 日一台 B200 的价格。第 1 到 5 行在 [Zero to Hero vs fast.ai](/compare/karpathy-zero-to-hero-vs-fastai) 和 [CS336 与 Raschka 的书](/compare/build-a-large-language-model-book-vs-cs336) 里有更深入的对比。

## 这份清单怎么排序

排序是我们的判断：一个会写代码、想弄懂 LLM 如何工作的人，应该先看哪里。它不是测量结果，而且第 6 行由我们自己发布。

第 1 到 5 行排在我们的课程之上，因为每一门都在一个连贯的项目里构建出可工作的模型。Zero to Hero 排第一，因为它的前置要求最轻。这本书排第二：类似的旅程放在纸面上，带练习和答案。build-nanogpt 和 freeCodeCamp 是后续，分别扩展到 GPT-2 规模，或加上现代组件和 RLHF。CS336 排第五，仅仅因为它的前置要求把多数初学者挡在门外；对满足要求的人来说，它讲得最深。

第 7 和 8 行排在下面，因为它们不从零构建模型。DeepLearning.AI 在两小时内讲清架构。Hugging Face 的课程教的是弄懂模型之后要用的那些库。

Maxime Labonne 的 LLM Course 也经常被推荐来回答这个问题。它是一份精选的链接和 notebook 路线图，而不是一门让你跟着构建的课程；它的 LLM Scientist 路线说，不要求深入了解 transformer。详见[AI 工程师路线图对比](/compare/best-ai-engineer-roadmaps)。

## 如何选择

### 选 Zero to Hero 的情况

- 你会写 Python，想通过亲手敲下每个部件来理解反向传播、语言建模和注意力。
- 你适合看长视频，想从第一行代码到 GPT 都跟着同一位老师。

### 选 Raschka 的书的情况

- 你更喜欢阅读，想要带答案的练习，而且只有一台笔记本电脑。
- 你想要一套从第 2 章到第 7 章始终不变的代码库。

### 选 build-nanogpt 或 freeCodeCamp 课程的情况

- 你已经完成第一次构建，想要下一步：一次完整的 GPT-2 (124M) 训练运行，或者 RoPE、MoE、RLHF 这类现代组件。

### 选 CS336 的情况

- 你已经懂 PyTorch 和深度学习，想要脚手架极少的高难度作业。这门课说，你写的代码量至少比其他课多一个数量级。

### 选 DeepLearning.AI 或 Hugging Face 的情况

- 你想用一个下午获得直觉（DeepLearning.AI），或者想在弄清内部原理之后通过库来使用开源模型（Hugging Face）。见 [fast.ai vs DeepLearning.AI vs Hugging Face](/compare/fastai-vs-deeplearning-ai-vs-hugging-face-course)。

### 选 AI Engineering from Scratch 的情况

- 你想查某一个部件，比如分词器或 KV cache，然后在同一套材料里继续学检索、agent、评估和服务部署。

## 本课程较弱的地方

- **没有一次完整的构建。** 第 1 到 5 行从头到尾保持同一个模型、同一套代码库。这里同样的内容分散在各节课里。
- **没有视频。** 其他七门都是视频课程或配有视频。
- **作者。** 第 1 到 3 行各有一位署名作者，CS336 由 Stanford 教师授课。我们的课程由一位维护者和社区贡献者编写。
- **没有评分作业。** CS336 给注册学生打分。这里你运行代码，有些课有简短测验；没人批改。
- **广度胜过深度。** 这套课程在 20 个阶段里有 542 节课，所以 LLM 阶段得到的篇幅比一门只讲这个主题的课程少。

{{faq}}

## 边做边学

如果你选这套课程，这些课的顺序和上面的课程一致：

1. [Backpropagation from Scratch](/lessons/03-deep-learning-core/03-backpropagation/) 和 [Build Your Own Mini Framework](/lessons/03-deep-learning-core/10-mini-framework/)：Zero to Hero 前几个视频的基础。
2. [Building a Tokenizer from Scratch](/lessons/10-llms-from-scratch/02-building-a-tokenizer/)：Zero to Hero 的分词器视频和这本书的第 2 章。
3. [Self-Attention from Scratch](/lessons/07-transformers-deep-dive/02-self-attention-from-scratch/) 和 [Positional Encoding: Sinusoidal, RoPE, ALiBi](/lessons/07-transformers-deep-dive/04-positional-encoding/)：每一行的核心。
4. [GPT: Causal Language Modeling](/lessons/07-transformers-deep-dive/07-gpt-causal-language-modeling/) 和 [Pre-Training a Mini GPT (124M Parameters)](/lessons/10-llms-from-scratch/04-pre-training-mini-gpt/)：第 1 到 3 行构建的那个模型。
5. [KV Cache, Flash Attention & Inference Optimization](/lessons/07-transformers-deep-dive/12-kv-cache-flash-attention/) 和 [Mixture of Experts (MoE)](/lessons/07-transformers-deep-dive/11-mixture-of-experts/)：第 4 和 5 行里的现代组件。
6. [Instruction Tuning (SFT)](/lessons/10-llms-from-scratch/06-instruction-tuning-sft/) 和 [RLHF: Reward Model + PPO](/lessons/10-llms-from-scratch/07-rlhf/)：对齐，和第 2、4、5 行一样。
7. [Quantization: Making Models Fit](/lessons/10-llms-from-scratch/11-quantization/)：在更小的硬件上运行成果。
