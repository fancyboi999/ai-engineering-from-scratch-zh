---
slug: rag-vs-fine-tuning
type: comparison
title: "RAG 与微调怎么选：对照表与适用场景"
description: "RAG 改变模型读到什么，微调改变模型的行为方式。本文给出对照表、各自的适用场景、两者联用的做法，以及两边都能运行的代码。"
phrase: "rag vs fine tuning"
searches: 480
difficulty: 28
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/11-llm-engineering/08-fine-tuning-lora
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/10-evaluation
sources: []
faq:
  - q: "RAG 比微调更好吗？"
    a: "没有谁普遍更好，它们解决的是不同的问题。RAG 在提问时把模型没有的事实交给它，更新事实只需重新建索引。微调改变的是模型的写法和推理方式。缺知识用 RAG；要风格、格式或某项窄技能，就微调。"
  - q: "RAG 和微调可以一起用吗？"
    a: "可以。两者改变的东西不同，组合起来互不干扰。微调后的模型负责语气、输出格式，以及只依据所给上下文作答的习惯；检索负责提供最新事实。先搭建并评测检索流水线，之后只有行为仍不达标时再微调。"
  - q: "微调能让模型不再幻觉吗？"
    a: "不能。微调后的模型仍然是生成概率最高的下一个 token，照样会流畅地说出错误内容，包括它被微调过的那些数据。检索把原文放进 prompt，并能指出答案出自哪一段，从而减轻问题。两者都无法根除。"
  - q: "在 RAG 或微调之前应该先试什么？"
    a: "先做 prompt 工程。写更清晰的 system prompt，加几个示例，明确要求想要的格式。几分钟就能完成，也不需要任何基础设施。如果已经解决大半，就到此为止。模型缺知识，加检索；模型缺行为，做微调。"
  - q: "LoRA 是什么？它为什么在这里重要？"
    a: "LoRA 是一种微调方法：冻结模型权重，在选定的每一层旁边训练两个小矩阵。对 4096 乘 4096 的层，秩取 16 时，可训练的参数是 131,072 个，而不是 1680 万个，不到 1%。正是它让微调便宜到值得考虑。"
---

模型缺知识时用 RAG：你的文档、你的产品数据、任何会变的东西。模型缺行为时用微调：某种语气、某种输出格式、prompt 无法稳定保持的窄技能。RAG 改变模型读到什么，微调改变模型的权重。很多系统两者都用。

## RAG 与微调一览

| | RAG | 微调 |
|---|---|---|
| 改变什么 | prompt：每次提问时加入检索到的文本 | 权重，或在权重旁训练的小型适配器 |
| 最擅长 | 提供模型从未训练过的事实 | 风格、语气、输出格式、某项窄任务 |
| 更新知识 | 重新索引文档 | 重新训练 |
| 答案能否追溯到来源 | 能：可以展示检索到的段落 | 不能 |
| 需要搭建什么 | 分块、嵌入（embedding）、索引、检索器、prompt 模板 | 训练样本集、一次训练、一套评测 |
| 成本花在哪 | 每次查询：检索加更长的 prompt | 前置：数据准备和训练 |
| 推理时的 prompt 长度 | 更长 | 可以更短，因为示例已进入权重 |
| 你的数据在哪 | 在你自己的存储里，查询时读取 | 被吸收进模型权重 |
| 典型失败 | 没检索到正确段落，答案出错或为空 | 模型遗忘通用技能，或在小数据集上过拟合 |
| 何时尝试 | 在 prompt 工程之后 | 在 prompt 工程和 RAG 之后 |

## 各自何时选用

### 选 RAG 的情形

- 答案在模型没见过的文档里：内部文档、代码库、上周的笔记。
- 信息会变。重新索引只要几分钟，重新训练不行。
- 你必须说明答案出自哪里，给用户看或应对审计。
- 不同用户可能看到不同文档。在检索时过滤，比为每套权限训练一个模型容易得多。
- 你这周就要结果。基础流水线只有四步：检索、加入 prompt、生成、标注引用。

### 选微调的情形

- 模型知道的够多，但行为不符合要求：公司的口吻、严格的输出结构、某个领域的推理方式。
- 你试过用示例做 prompt，行为仍然飘。
- 你已有或能够构造一份训练集，每条输入都配有理想输出。
- 你想让更小、更便宜的模型把一件事做得像大模型一样好。
- prompt 长度很重要。写进权重的行为不需要每次请求都带 few-shot 示例。

### 两者并用的情形

模型必须用特定方式讲述不断变化的事实。用微调管方式，用检索管内容。先做检索这一侧，因为它更容易测量，也更容易调整。

### 尝试的顺序

1. prompt 工程。
2. RAG，如果缺的是知识。
3. 用 LoRA 或 QLoRA 微调，如果缺的是行为。

## 代码：每一边各一个例子

RAG，用标准库 Python 实现。把问题和每篇文档变成词频向量，按余弦相似度选出最接近的文档，放进 prompt。真实系统会把词频换成嵌入（embedding）模型，把列表换成向量索引，步骤不变。

```python
import math
from collections import Counter

docs = [
    "Refunds are issued within 14 days of purchase with a receipt.",
    "Standard shipping takes 3 to 5 business days.",
    "Support is open Monday to Friday, 9am to 6pm.",
]


def vector(text):
    return Counter(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def cosine(a, b):
    dot = sum(a[word] * b[word] for word in a)
    norm = math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values()))
    return dot / norm if norm else 0.0


question = "How many days do refunds take?"
best = max(docs, key=lambda doc: cosine(vector(question), vector(doc)))
prompt = f"Answer using only this context.\nContext: {best}\nQuestion: {question}"
print(prompt)
```

```text
Answer using only this context.
Context: Refunds are issued within 14 days of purchase with a receipt.
Question: How many days do refunds take?
```

用 NumPy 实现 LoRA 微调。权重矩阵 `W` 被冻结，只训练 `A` 和 `B` 两个小矩阵，这一层计算 `Wx + BAx`。

```python
import numpy as np

rng = np.random.default_rng(0)
d, r, n = 64, 4, 512

W = rng.normal(size=(d, d))
A = rng.normal(size=(r, d)) * 0.1
B = np.zeros((d, r))

x = rng.normal(size=(n, d))
shift = rng.normal(size=(d, r)) @ rng.normal(size=(r, d)) * 0.1
target = x @ (W + shift).T


def loss():
    return float(np.mean((x @ W.T + x @ A.T @ B.T - target) ** 2))


before = loss()
for step in range(2000):
    error = x @ W.T + x @ A.T @ B.T - target
    grad_B = error.T @ (x @ A.T) / n
    grad_A = B.T @ error.T @ x / n
    B -= 0.05 * grad_B
    A -= 0.05 * grad_A

print(f"frozen: {W.size}  trainable: {A.size + B.size}  share: {(A.size + B.size) / W.size:.1%}")
print(f"loss before: {before:.3f}  after: {loss():.3f}")
```

```text
frozen: 4096  trainable: 512  share: 12.5%
loss before: 2.706  after: 0.000
```

这里占比高达 12.5%，只因为这个玩具层太小。同样的秩放在几千单元宽的层上，只占不到百分之一。

## 常见错误

- **用微调来灌事实。** 写进权重的事实会过时，也无法引用。事实应该放进检索。
- **用 RAG 来修语气。** 检索到的段落改变的是模型知道什么，不是它怎么写。
- **跳过 prompt 工程。** 它只花几分钟，往往能补上大部分差距。
- **分块随意。** 块太大会把答案淹没，块太小会丢掉周围的上下文。先从几百个 token 加一些重叠开始，再测量。
- **从不测量检索。** 正确段落不在前几条结果里，再好的模型也答不好。要把检索质量和答案质量分开检查。
- **在过少或过窄的数据上微调。** 模型在你的样例上变好，在其他一切上变差。
- **指望其中任何一个终结幻觉。** 两者各自只针对自己那类问题减轻幻觉。保留一套评测集，检查答案是否忠于来源。
- **忘了 RAG 的运行成本。** 每次查询都要为检索和更长的 prompt 付费。

{{faq}}

## 边做边学

这些免费课程从零构建两种方案：

1. [Prompt Engineering: Techniques and Patterns](/learn/llm-engineering/prompt-engineering)：两者之前该先试的一步。
2. [RAG (Retrieval-Augmented Generation)](/learn/llm-engineering/rag)：分块、嵌入（embedding）、相似度搜索与 prompt 构造。
3. [Advanced RAG: Chunking, Reranking, Hybrid Search](/learn/llm-engineering/advanced-rag)：关键词加语义搜索、重排序与忠实度检查。
4. [Fine-Tuning with LoRA and QLoRA](/learn/llm-engineering/fine-tuning-lora)：LoRA 层、参数量、合并权重与训练循环。
5. [Evaluation](/learn/llm-engineering/evaluation)：如何判断改动是否真的有效。
