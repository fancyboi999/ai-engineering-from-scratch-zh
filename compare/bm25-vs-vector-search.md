---
slug: bm25-vs-vector-search
type: comparison
title: "RAG 用 BM25 还是向量检索？用 Python 跑一遍"
description: "用 BM25 和稠密向量检索同一组文档，看看搜错误码和换种说法提问，结果为什么不同，再判断值不值得维护混合检索。"
updated: 2026-12-12
lessons:
  - phases/05-nlp-foundations-to-advanced/14-information-retrieval-search
  - phases/11-llm-engineering/04-embeddings
  - phases/11-llm-engineering/07-advanced-rag
sources:
  - https://arxiv.org/abs/2104.08663
faq:
  - q: "有了嵌入向量，还用得着 BM25 吗？"
    a: "拿带标识符、名称和产品版本的查询试一试。一个罕见的 token 就可能承载大部分信息。判断 BM25 是否合适之前，先看分词器怎么处理标点。"
  - q: "向量检索就是语义检索吗？"
    a: "向量检索按某种评分规则给向量排序。向量能表达你关心的含义时，它就能支持语义检索。用其他任务训练出来的嵌入模型，可能把错误的段落排在前面。"
  - q: "能直接把 BM25 分数和余弦相似度相加吗？"
    a: "两者的分值范围不同。先比较名次，或者用倒数排名融合。如果想加权求和，就在有标注的查询上拟合并检验归一化方法和权重。"
---

一位用户搜 `E104`，另一位输入 `I forgot my password`（我忘了密码）。两人都需要《E104 account recovery》这篇账号找回指南。BM25 能精确匹配错误码。只要嵌入模型学到了两种说法的关联，稠密向量检索就能把不同的措辞联系起来。

## 两种检索器各看什么

| 问题 | BM25 | 稠密向量检索 |
| --- | --- | --- |
| 索引里有什么？ | 词项、词频和文档长度 | 每段文字对应一个向量 |
| 靠什么匹配？ | 共同词项，罕见词的权重更高 | 模型评分规则下的相似度 |
| 应该测什么？ | 标识符、产品名、不常见的拼写 | 换种说法、同义词、自然语言提问 |
| 会在哪里出错？ | 分词后没有共同词项 | 话题相关的内容排在精确匹配项前面 |
| 排查时看什么？ | token 和每个词项的得分 | 最近邻段落及其分数 |

BEIR 研究在 18 个数据集上比较了多种检索方法，发现 BM25 依然是个有用的基线。用自己的文档做实验时，不妨先试它。

## 对三个短标题运行 BM25

同一个词在一篇文档中重复出现时，每多匹配一次，BM25 给的额外分数就越少。它还会按文档长度调整得分。这个简化版采用正值的逆文档频率，扫描全部三个标题，便于看清计算过程。

```python
from math import log

titles = ["E104 account recovery", "E301 billing", "Change address"]
docs = [title.lower().split() for title in titles]
avg = sum(map(len, docs)) / len(docs)

def bm25(term, doc, k1=1.2, b=0.75):
    df = sum(term in row for row in docs)
    idf = log(1 + (len(docs) - df + 0.5) / (df + 0.5))
    tf = doc.count(term)
    scale = 1 - b + b * len(doc) / avg
    return idf * tf * (k1 + 1) / (tf + k1 * scale)

for query in ["E104", "I forgot my password"]:
    terms = query.lower().split()
    scores = [sum(bm25(t, d) for t in terms) for d in docs]
    print([round(score, 2) for score in scores])
```

```text
[0.88, 0.0, 0.0]
[0.0, 0.0, 0.0]
```

第二个查询的所有得分都是零。平分时如果总返回第一条，看起来就像答对了，其实只是碰巧。打乱标题顺序再试一次。

## 对同一组标题运行向量检索

这里的两个坐标分别代表账号访问和账单。为了单独演示排序，我们手动指定了向量。真正的编码器需要学会有效的表示。这些数字只能说明怎么算，不能反映任何具体模型的质量。

```python
from math import hypot

titles = ["E104 account recovery", "E301 billing", "Change address"]
docs = [(1, 0), (0, 1), (0.4, 0.3)]

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (hypot(*a) * hypot(*b))

queries = {"E104": (0.4, 0.3), "I forgot my password": (1, 0)}
for query, vector in queries.items():
    scores = [cosine(vector, doc) for doc in docs]
    print(query, titles[scores.index(max(scores))])
```

```text
E104 Change address
I forgot my password E104 account recovery
```

我们故意给错误码配了一个不合适的向量。换种说法能搜到，搜标识符却失败了。换成[嵌入向量课](/learn/llm-engineering/embeddings)里的真实向量，记下两次排序。选择打分规则前，先看看[余弦相似度与点积的区别](/compare/cosine-similarity-vs-dot-product)。

## 何时尝试混合检索

成对收集问题。每篇客服文档都配两条查询，一条照着原文写，一条用客户自己的话写。两条查询预期命中的文章 ID 保持一致。让各个系统返回同样多的结果，分别检查两组中漏掉了什么。

如果两种方法都能找回对方漏掉的文章，就合并排名。一个简单做法是倒数排名融合：从第 1 名开始，每份列表给文档贡献 `1 / (c + rank)` 分，未上榜则贡献零分。选一个正数常量 `c`，用验证集中的查询测试。

只有在[预留问题上的检索效果](/how-to/evaluate-rag)提升足以抵消维护两个索引的代价时，才保留混合检索。对于已知的唯一错误码，直接按键查找也许就够了。

{{faq}}
