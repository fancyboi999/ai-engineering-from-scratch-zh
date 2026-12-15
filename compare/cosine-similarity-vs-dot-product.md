---
slug: cosine-similarity-vs-dot-product
type: comparison
title: "向量检索：余弦相似度与点积有什么区别？"
description: "用 Python 给两个向量分别打分，看看第一名为什么变了，何时归一化能让两种排名一致，以及怎样检查向量索引。"
updated: 2026-12-12
lessons:
  - phases/01-math-foundations/02-vectors-matrices-operations
  - phases/11-llm-engineering/04-embeddings
  - phases/05-nlp-foundations-to-advanced/22-embedding-models-deep-dive
sources:
  - https://developers.google.com/machine-learning/clustering/dnn-clustering/supervised-similarity
faq:
  - q: "余弦相似度和点积何时相等？"
    a: "两个单位向量的长度都为一，这两种分数就相等。对同一个非零查询，只要文档向量都非零且等长，即使分数不同，排序也相同。"
  - q: "只把查询向量归一化行吗？"
    a: "只归一化查询向量，相当于把它与各文档的点积都乘上同一个正数，顺序不变。想排除文档向量长度的影响，还得把文档向量归一化。"
  - q: "遇到全零的嵌入向量怎么办？"
    a: "零向量的余弦相似度没有定义。拒收这条记录或记入日志，检查输入是否为空、编码是否失败。直接给零分，可能让它排在得分为负的有效匹配之前。"
---

你把向量索引的打分方式从余弦相似度换成点积。同一个查询，排第一的文档却变了。先看看存下来的向量有多长，再判断是不是嵌入模型的问题。

## 一个等式就能说清差别

点积把对应坐标相乘再求和。余弦相似度把这个和除以两个向量长度的乘积。对非零向量，有 `dot(q, d) = length(q) × length(d) × cosine(q, d)`。

| 性质 | 余弦相似度 | 点积 |
| --- | --- | --- |
| 看什么？ | 方向 | 方向和大小 |
| 分数范围 | -1 到 1 | 不加约束时没有固定上下界 |
| 一个向量的长度变成两倍 | 分数不变 | 分数翻倍 |
| 两个向量的长度都是一 | 等于点积 | 等于余弦相似度 |

## 点积为什么选 B

查询向量是 `(1, 0)`。文档 A 与它方向完全一致。文档 B 和查询之间有个夹角，但第一个坐标的值更大。

```python
query = (1, 0)
docs = {"A": (1, 0), "B": (3, 4)}

for name, doc in docs.items():
    dot = sum(x * y for x, y in zip(query, doc))
    print(name, dot)
```

```text
A 1
B 3
```

B 胜出。它的第二个坐标要乘以零，所以把这个坐标从 4 改成 400，也不会影响这次得分。

## 余弦相似度为什么选 A

```python
from math import hypot

query = (1, 0)
docs = {"A": (1, 0), "B": (3, 4)}

for name, doc in docs.items():
    dot = sum(x * y for x, y in zip(query, doc))
    print(name, dot / (hypot(*query) * hypot(*doc)))
```

```text
A 1.0
B 0.6
```

B 的长度是五。把每个坐标都除以五，得到 `(0.6, 0.8)`。把这对数值放进第一个程序，现在点积和余弦相似度的分数就一样了。

## 索引该用哪一种

检查模型训练和评估时用的打分规则。用原始内积训练的模型，可能把有用信息编码在向量长度里。把输出归一化就可能丢掉这部分信息。

取一个查询和一小批已存向量，手算或用上面两段脚本算出两种分数。先与同一批数据上的精确检索结果核对排名，再测试近似索引。若向量都是单位向量，精确排名也相同，接下来就查过滤条件、近似算法和并列处理。

最后，确认索引返回的是相似度还是距离。若实现返回 `1 - cosine`，数值越小就越靠前。按这个约定，相似度下限 0.8 对应距离上限 0.2。

跟着[向量运算课](/learn/math-foundations/vectors-matrices-operations)理解几何意义。再找一条必须精确匹配原词的查询，[对比向量检索和 BM25](/compare/bm25-vs-vector-search)。

{{faq}}
