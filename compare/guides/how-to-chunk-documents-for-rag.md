---
slug: how-to-chunk-documents-for-rag
type: guide
group: retrieval
title: "RAG 如何给文档分块并检验效果"
description: "用 Python 把同一份文档切两次，找出切丢的条件，检查一个块能否容纳完整证据，再判断重叠部分是否值得增加索引成本。"
updated: 2026-12-12
lessons:
  - phases/05-nlp-foundations-to-advanced/23-chunking-strategies-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/19-capstone-projects/64-chunking-strategies-advanced
sources:
  - https://arxiv.org/abs/2601.14123
faq:
  - q: "RAG 的块多大合适？"
    a: "先找能回答问题的最小完整单元，例如带标题的一条政策。用嵌入模型的分词器测量长度。在相同的问题和上下文预算下，对比更小和更大的分块。"
  - q: "每个块都需要重叠吗？"
    a: "各节内容独立时，先不要重叠。测试发现证据跨越边界，再在相应位置增加重叠。既要数找回了多少答案，也要数多出了多少重复结果。"
  - q: "表格怎么分块？"
    a: "每组数据行都带上表名、列名和单位。不要把一行切开。测试读者只看一个块，能不能判断一个数字对应的套餐、日期和单位。"
---

读读这句话：“14 天内可以退款。”你能看出是哪个订阅套餐吗？如果你需要上一行才能判断，检索器大概也需要。

## 1. 标出必需的最小证据

块（chunk）是搜索系统可以单独返回的一段文档。拿一个真实问题，把证明答案所需的内容全部画出来，包括标题、条件、单位和例外情况。

回答月付退款的问题，需要套餐名**和**退款期限。光数字数，看不出这两项应该放在一起。

## 2. 同一份文档切两次

在 Python 中运行下面的代码。第一种切法每六个词一块，第二种保留每个短小节的完整内容。为了能一眼看出切分位置，这里按词数计算，模型实际数的是 token。

```python
page = """Monthly
Refunds are available within 14 days.

Annual
Refunds are available within 30 days."""

words = page.split()
fixed = [" ".join(words[i:i+6]) for i in range(0, len(words), 6)]
sections = page.split("\n\n")
cases = [("Monthly", "14 days"), ("Annual", "30 days")]

def covered(chunks, plan, deadline):
    return any(plan in chunk and deadline in chunk for chunk in chunks)

for name, chunks in [("fixed", fixed), ("sections", sections)]:
    hits = sum(covered(chunks, *case) for case in cases)
    print(name, hits, "of", len(cases))
    print(repr(chunks[0]))
```

```text
fixed 0 of 2
'Monthly Refunds are available within 14'
sections 2 of 2
'Monthly\nRefunds are available within 14 days.'
```

第一块丢了单位。到第二个套餐时，切分点落在数字**之前**。整篇文档明明包含两个答案，按固定长度切出来的块却没有一个保留了完整的一对信息。

这项检查只判断答案能否装进一个检索段落，不衡量搜索引擎把它排在第几位。长块混入无关事实时，还可能误判为命中。要核对每个期限确实属于相应的标题。

## 3. 在更长的页面上分块

遇到标题就新开一节。某节超过嵌入模型输入上限时，先按段落切，再按句子切。每块都带上标题，并把标题的 token 算进限额。若单个句子依然超长，就切开句子，保留在原文中的起止位置。

每块都存下文档 ID、章节路径和原文范围。改变块大小时，原来的块 ID 会失效。只要文档版本不变，依然可以用原文范围判断哪些段落覆盖答案。

[分块策略课](/learn/nlp-foundations-to-advanced/chunking-strategies-rag)约需一小时，会用多种方法切分同一份输入。

## 4. 判断重叠是否划算

找十个因切分而丢失证据的问题。对比按小节切分的版本和每块重复上一句的版本。保持检索器和交给生成器的 token 数不变。

统计找回了多少答案，多少重复段落挤占了空间，索引里多了多少 token。假如重复上一句，反而把唯一说明例外情况的那句话挤出了 prompt，代价就很大。

先让每个答案都有机会完整出现，再[测量召回率并检查错误](/how-to/evaluate-rag)。如果证据存在却总排不上来，就[对比关键词检索和向量检索](/compare/bm25-vs-vector-search)。

{{faq}}
