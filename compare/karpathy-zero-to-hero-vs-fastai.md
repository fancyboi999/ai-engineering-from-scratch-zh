---
slug: karpathy-zero-to-hero-vs-fastai
type: comparison
group: courses
title: "Karpathy Zero to Hero vs fast.ai：2026 年先学哪个"
description: "对比 Karpathy 的 Zero to Hero、fast.ai 和 AI Engineering from Scratch：形式、时长、价格、前置要求，以及各自适合谁。"
phrase: "karpathy zero to hero"
searches: 320
difficulty: 18
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04 via treg; data last updated 2026-11-22. The three-way comparison phrase returned no row, so this is the nearest measured phrase."
updated: 2026-12-09
lessons:
  - phases/01-math-foundations/05-chain-rule-and-autodiff
  - phases/03-deep-learning-core/03-backpropagation
  - phases/03-deep-learning-core/10-mini-framework
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/10-llms-from-scratch/02-building-a-tokenizer
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/04-computer-vision/05-transfer-learning
  - phases/08-generative-ai/06-diffusion-ddpm-from-scratch
  - phases/11-llm-engineering/06-rag
  - phases/14-agent-engineering/01-the-agent-loop
sources:
  - https://karpathy.ai/zero-to-hero.html
  - https://github.com/karpathy/nn-zero-to-hero
  - https://course.fast.ai/
  - https://course.fast.ai/Lessons/part2.html
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh
faq:
  - q: "Neural Networks: Zero to Hero 免费吗？"
    a: "课程页面没有标价。八讲都是嵌在该页面里的 YouTube 视频，讲中写出的 notebook 放在公开的 GitHub 仓库里，采用 MIT 许可证。页面上没有报名或付款步骤，也没有提到证书。它确实链接了一个给学习者的 Discord 频道。"
  - q: "先学 fast.ai 还是 Zero to Hero？"
    a: "看你怎么学习。fast.ai 一上来就给一个完整能跑的模型，之后再解释底下的各层，所以前两课你就能做出东西。Zero to Hero 从一个导数开始，往上搭。如果没解释的代码会让你烦躁，先学 Zero to Hero；否则先学 fast.ai。"
  - q: "Zero to Hero 要学多久？"
    a: "课程页面列出的八段时长加起来是 14 小时 32 分钟的视频，每段从 56 分钟到 2 小时 25 分钟不等。页面没有给学习时间估计。仓库说每一讲的视频简介里都有练习，所以实际花多少时间取决于你做多少。"
  - q: "fast.ai 的 Practical Deep Learning for Coders 在 2026 年还算新吗？"
    a: "第 1 部分录制于 2022 年，第 2 部分从零实现 Stable Diffusion。课程页面没有列出检索增强生成或 agent 的课。它教的内容，比如训练循环、迁移学习、嵌入（embedding）和随机梯度下降，仍然是当前模型所依赖的基础。"
  - q: "AI Engineering from Scratch 能替代 Zero to Hero 或 fast.ai 吗？"
    a: "不能。AI Engineering from Scratch 是我们发布的文字课程，带可运行代码，不是视频课。它在反向传播、PyTorch 和小型 GPT 上与两者重叠，然后继续讲检索、工具、agent 和生产。很多主题先看视频、再读文字课会更容易学。"
---

想靠亲手敲出每一行，弄懂神经网络和 GPT，学 Karpathy 的 Neural Networks: Zero to Hero。想先拿到能跑的模型、再补理论，学 fast.ai 的 Practical Deep Learning for Coders。想要继续讲到检索、agent 和生产的文字课程，选发布本页的 AI Engineering from Scratch。

本页由 AI Engineering from Scratch 的维护者撰写。

## Zero to Hero vs fast.ai vs AI Engineering from Scratch：一览

| | Neural Networks: Zero to Hero | fast.ai Practical Deep Learning for Coders | AI Engineering from Scratch |
|---|---|---|---|
| 适合 | 看反向传播和 GPT 如何从零搭起来 | 尽早做出有用的模型，覆盖多种数据 | 阅读并运行代码，从数学一路学到 agent 和生产 |
| 形式 | 8 个 YouTube 视频讲座，配 Jupyter notebook；每个视频简介里有练习 | 跟着一本可在线免费阅读的书讲的视频课 | 带可运行代码的文字课程；多数带简短测验（2026 年 12 月 4 日为 542 节中的 392 节）；没有视频讲座 |
| 时长 | 8 个视频，每个 56 分钟到 2 小时 25 分钟；共 14 小时 32 分钟 | 第 1 部分：9 课，每课约 90 分钟。第 2 部分：30 多小时视频 | 20 个阶段、542 节课 |
| 价格 | 未标明；讲座是公开的 YouTube 视频 | 免费 | 免费 |
| 前置要求 | 扎实的编程（Python）和入门级数学，比如导数和高斯分布 | 会写代码（一年经验就够），最好是 Python；高中数学 | 会用任意语言写代码；懂 Python 更好 |
| 教学顺序 | 自底向上：一个导数，然后 micrograd，然后语言模型，然后 GPT | 自顶向下：先给一个完整能跑的模型，再讲底下各层 | 每个部分先手写，再用生产库跑同一个操作 |
| 列出的主题 | 反向传播、bigram 和 MLP 语言模型、BatchNorm、手写反向传播、WaveNet 式网络、GPT、GPT 分词器 | 计算机视觉、NLP、表格数据、协同过滤、随机森林、部署。第 2 部分：扩散模型直到 Stable Diffusion | 数学、经典 ML、深度学习、视觉、NLP、语音、transformer、生成模型、强化学习、LLM、LLM 工程、工具、agent、生产、安全 |
| 库 | PyTorch | PyTorch、fastai、Hugging Face Transformers、Gradio | Python 里用 NumPy 和 PyTorch；很多课还有 TypeScript 版，部分有 Rust、Julia 或 Go |
| 证书 | 未标明 | 未标明 | 没有课程证书。每个评分项目在你本地评分器报告通过全部阶段后，可下载一份完成证书；这是自我声明，没有监考，也没有独立核验 |
| 在哪里提问 | 课程页面链接的 Discord 频道 | forums.fast.ai | GitHub issues；README 里没有列论坛或 Discord |

另外两门课的内容来自它们各自的页面（列在本页 sources 中），读取于 2026-12-04。14 小时 32 分钟是我们把 Zero to Hero 页面上的各段时长加起来得到的。本页由 AI Engineering from Scratch 的维护者撰写，所以第三列请当作出版方对自家作品的描述来读。

## 怎么选

### 选 Zero to Hero，当你

- 想看反向传播如何从零搭起。第一讲搭出 micrograd，据课程页面，只假设你会基础 Python，对高中微积分有模糊印象。
- 想有一条主线可跟。第二到第七讲搭语言模型，最后到 GPT，第八讲搭 GPT 系列所用的分词器。
- 习惯先看别人敲代码，再自己敲一遍。有一讲让你不调用 `loss.backward()`，手工对一个两层网络做反向传播。
- 时间有限。不到 15 小时的视频，你能看完。

### 选 fast.ai，当你

- 想先要结果、后学理论。课程页面说，第二课结束时，你会在自己收集的数据上构建并部署一个模型。
- 你的工作不只是文本。课程覆盖图像、语言、表格数据和推荐，还有随机森林和梯度提升。
- 没学过大学数学。页面说高中数学就够，课程会教它需要的微积分和线性代数。
- 想深入图像生成。第 2 部分构建扩散模型，一直做到 Stable Diffusion，过程中还写了自己的小框架。
- 想要论坛。课程把学习者引向 forums.fast.ai。

### 选 AI Engineering from Scratch，当你

- 宁愿读和跑代码，也不想看视频。
- 需要模型之后的内容。上面两门课的页面都没有列出检索增强生成、工具调用或 agent 的课；本课程为它们设了完整的阶段。
- 想查某一个主题。每课都写明前置要求，所以你可以直接打开讲自注意力或分词器的课，不必先学前面的。
- 部分工作想用 Python 之外的语言。

## 本课程的短板

- **没有视频。** 另外两门课都让你看专家现场写代码、调试。本课程只有文字和代码。
- **没有单一的老师。** Zero to Hero 由 Andrej Karpathy 讲，fast.ai 由 Jeremy Howard 讲。本课程由一位维护者和社区贡献者撰写。
- **没有论坛。** fast.ai 有论坛，Zero to Hero 有 Discord 频道。这里的提问走 GitHub。
- **体量。** 542 节课，远超理解一个神经网络所需。Zero to Hero 用七个视频从一个导数讲到 GPT，第八个讲分词器。
- **过往口碑。** fast.ai 的页面说，它早期版本的课程已有数十万学生学过。本仓库的许可证日期是 2026 年。

## 搭配使用

三者并不互斥。一个可行的顺序：看 Zero to Hero 第一讲，同时开着文字版的反向传播课当参考；学 fast.ai 第 1 部分，拓宽对各类数据的认识；再用本课程的 LLM 工程和 agent 阶段，补上两门视频课都没列出的内容。想看 LLM 方向的课程对比，见 [fast.ai vs DeepLearning.AI vs Hugging Face](/compare/fastai-vs-deeplearning-ai-vs-hugging-face-course)。

{{faq}}

## 边做边学

本课程中的这些课，覆盖与两门课相同的内容，顺序与两门课推进的顺序一致：

1. [Chain Rule & Automatic Differentiation](/learn/math-foundations/chain-rule-and-autodiff)：micrograd 背后的思路。
2. [Backpropagation from Scratch](/learn/deep-learning-core/backpropagation)：Zero to Hero 第一讲的文字版。
3. [Build Your Own Mini Framework](/learn/deep-learning-core/mini-framework)：你自己写的层、损失和优化器，可与 fast.ai 第 2 部分搭的小框架对照。
4. [Introduction to PyTorch](/learn/deep-learning-core/intro-to-pytorch)：两门课都用的库。
5. [Self-Attention from Scratch](/learn/transformers-deep-dive/self-attention-from-scratch)："Let's build GPT"一讲的核心。
6. [Building a Tokenizer from Scratch](/learn/llms-from-scratch/building-a-tokenizer)：byte pair encoding，对应分词器那一讲。
7. [Pre-Training a Mini GPT (124M Parameters)](/learn/llms-from-scratch/pre-training-mini-gpt)：训练过程。
8. [Transfer Learning & Fine-Tuning](/learn/computer-vision/transfer-learning)：fast.ai 开篇讲的技术。
9. [Diffusion Models — DDPM from Scratch](/learn/generative-ai/diffusion-ddpm-from-scratch)：fast.ai 第 2 部分实现的扩散方法之一。
10. [RAG (Retrieval-Augmented Generation)](/learn/llm-engineering/rag) 和 [The Agent Loop: Observe, Think, Act](/learn/agent-engineering/the-agent-loop)：两门课之后的内容。
