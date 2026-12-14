---
slug: how-to-become-an-ai-engineer
type: guide
title: "2026 年如何成为 AI 工程师：免费路线图"
description: "成为 AI 工程师的 10 步路径：软件基础、数学、机器学习、深度学习、LLM 应用、agent、生产。每一步都标明免费课程和用时。"
phrase: "how to become an ai engineer"
searches: 1300
difficulty: 8
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-23"
updated: 2026-12-04
lessons:
  - phases/00-setup-and-tooling/13-python-for-ai-engineering
  - phases/00-setup-and-tooling/02-git-and-collaboration
  - phases/01-math-foundations/01-linear-algebra-intuition
  - phases/01-math-foundations/04-calculus-for-ml
  - phases/01-math-foundations/06-probability-and-distributions
  - phases/02-ml-fundamentals/01-what-is-machine-learning
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/03-deep-learning-core/03-backpropagation
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/10-llms-from-scratch/01-tokenizers
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/10-evaluation
  - phases/11-llm-engineering/13-production-app
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/17-infrastructure-and-production/13-llm-observability
  - phases/17-infrastructure-and-production/20-shadow-canary-progressive
sources: []
faq:
  - q: "AI 工程师做什么？"
    a: "AI 工程师把模型能力变成经过评测、安全且运行成本可承受的产品行为。日常工作包括：用 prompt、schema、检索和工具塑造模型行为；围绕产品需求建立评测集和护栏；在质量、延迟和成本之间取舍；通过分阶段发布上线，并保留回滚手段。"
  - q: "成为 AI 工程师要多久？"
    a: "本页不能承诺具体日期。课程只标注了课时：软件基础约 12 小时，构建 AI 应用约 13 小时，每条职业路线 12 到 15 小时；如果学从零构建的那些阶段，时间会多得多。项目和练习的时间另算。"
  - q: "成为 AI 工程师需要学位或高等数学吗？"
    a: "这条路径要的是能用的知识，不是证书：Python、能在脑中想象的线性代数、足以理解链式法则的微积分，以及基础概率。数学阶段会用代码教这些。具体雇主是否要求学位由他们自己决定，本页无法替他们回答。"
  - q: "AI 工程师和机器学习工程师有什么区别？"
    a: "头衔因公司而异。按本课程的用法，AI 工程师主要在现有模型之上构建产品：检索、工具、agent、评测和运维。负责基础模型的训练被列为应用路线之外的工作。机器学习工程师更常亲自训练和调优模型。"
  - q: "软件工程师可以转做 AI 工程吗？"
    a: "可以，而且起点更高。你已经有了仓库、测试和部署的习惯。从第 6 步（构建 AI 应用）开始，遇到讲不清的地方，再回头补数学、机器学习和 transformer 那几步。职业路线是叠在这套基础上的，并不取代它。"
---

想成为 AI 工程师，先学会做软件，再通过动手搭小模型理解模型如何工作，然后把大部分时间花在构建和评测真实的 LLM 应用与 agent 上。最后做一个能当面演示的项目。下面的十个步骤按这个顺序排列，每一步都标明了讲解它的免费课程。

本指南由 AI Engineering from Scratch 的维护者撰写，文中链接的课程出自同一套课程。用时是课程自己的文件里标注的估计值：每节课的时长写在该课上，每条路径的总时长写在[学习路径](/learning-paths)页面。各阶段的小时数是我们在 2026 年 12 月 4 日对该阶段各课时长的加总。它们只计课程时间。走完一条路径说明你能做出什么，不保证能找到工作。

## 这份工作是什么

用本课程的话说，应用型 AI 工程师的使命是：交付有依据（grounded）的 LLM 功能，并配有明确的契约、评测、安全、成本和发布控制。这类工作常见的头衔有 Applied AI Engineer、LLM Engineer 和 AI Product Engineer。有四件事反复出现：

- 用 prompt、schema、上下文、检索和工具塑造模型行为。
- 围绕产品需求定义评测集和护栏。
- 在质量、延迟、成本和运维风险之间取舍。
- 通过生产接口和受控的发布阶段上线。

## 步骤

1. **打牢软件工程基础。** 版本控制、环境、调试、测试、安全和发布。AI 系统首先是以普通软件的方式出错的。路径：[Software Engineering Fundamentals](/learning-paths#software-fundamentals)（13 节课，730 分钟）。从 [Python for AI Engineering](/learn/setup-and-tooling/python-for-ai-engineering)（约 120 分钟）和 [Git and Collaboration](/learn/setup-and-tooling/git-and-collaboration) 开始。

2. **学会用得上的数学。** 向量和矩阵、导数和链式法则、概率。目标是把每个概念用代码实现出来，不是通过考试。阶段：[Math Foundations](/phase/math-foundations)（约 32 小时）。从 [Linear Algebra Intuition](/learn/math-foundations/linear-algebra-intuition)（约 60 分钟）、[Calculus for Machine Learning](/learn/math-foundations/calculus-for-ml)（约 60 分钟）和 [Probability and Distributions](/learn/math-foundations/probability-and-distributions)（约 75 分钟）开始。

3. **学经典机器学习。** 训练模型、正确地划分数据、如实地度量效果。这些习惯会延续到后面的所有内容。阶段：[ML Fundamentals](/phase/ml-fundamentals)（约 32 小时）。从 [What Is Machine Learning](/learn/ml-fundamentals/what-is-machine-learning)、[Linear Regression](/learn/ml-fundamentals/linear-regression)（约 90 分钟）和 [Model Evaluation](/learn/ml-fundamentals/model-evaluation) 开始。

4. **手写一个神经网络，再用框架。** 亲手写一次反向传播，之后 PyTorch 就不再是黑盒。阶段：[Deep Learning Core](/phase/deep-learning-core)（约 19 小时）。关键课程：[Backpropagation from Scratch](/learn/deep-learning-core/backpropagation)（约 120 分钟）和 [Introduction to PyTorch](/learn/deep-learning-core/intro-to-pytorch)（约 75 分钟）。

5. **从内部理解 transformer 和语言模型。** 实现注意力、分词器和一个小型 GPT。工作中你不会训练大模型，但会调试它们的行为，而这一步正是调试的基础。课程：[Self-Attention from Scratch](/learn/transformers-deep-dive/self-attention-from-scratch)（约 90 分钟）、[Tokenizers: BPE, WordPiece, SentencePiece](/learn/llms-from-scratch/tokenizers)（约 90 分钟）和 [Pre-Training a Mini GPT](/learn/llms-from-scratch/pre-training-mini-gpt)（约 120 分钟）。

6. **构建 LLM 应用。** 这是工作的核心：prompt、结构化输出、嵌入（embedding）、检索、评测、护栏、成本。路径：[Building and Deploying AI Applications](/learning-paths#building-and-deploying)（12 节课，780 分钟）。关键课程：[Prompt Engineering](/learn/llm-engineering/prompt-engineering)、[RAG](/learn/llm-engineering/rag)、[Evaluation and Testing LLM Applications](/learn/llm-engineering/evaluation) 和 [Building a Production LLM Application](/learn/llm-engineering/production-app)（约 120 分钟）。

7. **构建 agent 和工具。** 带工具的循环中的模型，以及把它连接到其他系统的协议。路线：[Agent Systems Engineering](/learning-paths#career-route-agentic-ai-engineer)（14 节课，865 分钟）。从 [The Agent Loop](/learn/agent-engineering/the-agent-loop)（约 60 分钟）和 [MCP Fundamentals](/learn/tools-and-protocols/mcp-fundamentals)（约 55 分钟）开始。

8. **学会上线和运维。** tracing、分阶段发布、事故响应和成本。功能在你的笔记本上能跑只是开始，不是结束。阶段：[Infrastructure and Production](/phase/infrastructure-and-production)（约 31 小时）。从 [LLM Observability Stack Selection](/learn/infrastructure-and-production/llm-observability)（约 60 分钟）和 [Shadow Traffic, Canary Rollout, and Progressive Deployment](/learn/infrastructure-and-production/shadow-canary-progressive) 开始。

9. **选一个方向深入。** 课程有六条[职业路线](/learning-paths#career-routes)，每条都是共同基础之上的专精层：LLM Product Engineering（885 分钟）、Agent Systems Engineering（865）、AI Evaluation and Reliability（750）、AI Data Systems（915）、Customer AI Deployment（865）和 Developer Experience and Education（905）。按你想天天做的工作来选。

10. **做一个项目，并一路做到底。** 让一个用户问题走完每个阶段：观察工作流程、做出最小可用版本、评测、部署、收集反馈、改进一轮。一个有评测结果和回滚方案的完整系统，比五个 demo 更有说服力。然后用[面试题](/interviews)练习把它讲清楚，再挑战一个[综合项目](/phase/capstone-projects)。

## 两种走法

- **如果你刚开始学编程：** 按顺序走，不要跳过第 1 步。
- **如果你已经在交付软件：** 先做第 1 步和第 6 到 8 步，做出点东西，再随着问题冒出来回头补第 2 到 5 步。先老实自查：你能搭出干净的环境吗？能用测试复现故障吗？能让凭据不进源码吗？能说清一个面向模型的功能在评测、降级、延迟和成本上的做法吗？

## 常见错误

- **只收集课程，不动手做。** 一个从头做到尾的项目，教会你的比开了一堆头的项目多。
- **跳过评测。** 没有评测集，你就无法判断一次改动是否有帮助。调优之前先建好它。
- **从框架入手。** 先手写一遍循环、检索器和工具调用，之后再用框架才有意义。
- **完全回避数学。** 你需要的比研究岗少，但要足以看懂误差曲线，并理解训练为什么发散。
- **回避软件工程。** AI 功能的多数故障都很普通：糟糕的输入、缺少测试、没有回滚。
- **只给 demo，不给数字。** 为你做的每样东西记录质量、延迟和成本。这三个数字就是这份工作。
- **把证书或学完一门课当成目标。** 真正有用的证据是一个在运行的系统，以及你能讲清其中每条边界的能力。

{{faq}}

## 从这里开始

- 刚开始学编程：[Python for AI Engineering](/learn/setup-and-tooling/python-for-ai-engineering)。
- 已经是工程师：先读 [Prompt Engineering](/learn/llm-engineering/prompt-engineering)，再读 [RAG](/learn/llm-engineering/rag)。
- 想看完整地图：[路线图](/roadmap)列出了全部 20 个阶段。
