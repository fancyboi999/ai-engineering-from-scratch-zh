---
slug: how-to-evaluate-chinese-bm25
type: guide
edition: zh-original
group: retrieval
title: "从零手写中文 RAG 检索：用 Python 实现 BM25，计算 Recall@k 和 MRR"
description: "只用 Python 标准库，在 CPU 上从四段中文原文建索引、检索、评估。给问题多加一个「的」，正确证据就从第三名升到第一名。附完整程序和输出。"
updated: 2026-12-16
lessons:
  - phases/05-nlp-foundations-to-advanced/14-information-retrieval-search
  - phases/11-llm-engineering/06-rag
  - phases/19-capstone-projects/68-rag-eval-precision-recall
sources:
  - https://lucene.apache.org/core/9_12_2/core/org/apache/lucene/search/similarities/BM25Similarity.html
  - https://arxiv.org/abs/2104.08663
faq:
  - q: "没显卡，也没有大模型 API，能测 RAG 吗？"
    a: "可以单测检索。这里从中文资料算出排名，再用人工标好的证据编号评分。全程用 CPU，不评估生成答案的质量。"
  - q: "第一条就找到一段证据，为什么召回率还不到 100%？"
    a: "比较两个套餐需要两份资料。第一条只找到其中一份，这道题的 Recall@1 就是 1/2。MRR 只看第一条相关结果的位置，因此这道题的倒数排名仍是 1。"
  - q: "公司知识库也适合按连续两个字切词吗？"
    a: "未必。这段示例丢弃英文、单字和数字，遇到错误码、型号会漏检。用自己的真实问题对比中文分词、保留型号的关键词检索和向量检索，查看每种做法找回或丢掉哪些文档。"
---

「团队版下载地址多久过期？」和「团队版的下载地址多久过期？」只差一个字。下面的检索器对第一句先找出邀请成员的说明，对第二句却把正确文档排在第一位。跑完代码就能找到原因。

## 从四段原文开始

检索增强生成（RAG）通常先从知识库查证据，再让模型回答。这里先不接模型，只测第一步。电脑装好 Python 3.8 或更新版本就能在本地跑，不需要 GPU、第三方库或数据库。

BM25 是一种关键词排序方法。先把「团队版」切成相邻的两个字：「团队」「队版」。同一词出现在越多文档中，区分作用越小；一个词在某篇文档里反复出现，得分会增加，增量逐渐变小。文档越长，撞上关键词的机会越多，所以还要校正长度。

用四条虚构的客服资料做实验。先标出每个问题需要哪些文档；第 2 题需要两条，第 5 题在资料里没有答案。程序只返回至少匹配一个词的文档。得分相同时按编号排序，方便复现。

## 运行检索和评估

保存为 `bm25_lab.py`，运行 `python3 bm25_lab.py`。只想先读结果的话，跳过代码，看第 4 题里的 D。

```python
from collections import Counter
from math import log1p
import re

docs = {
    "A": "个人版每次导出上限为五百行。",
    "B": "团队版每次导出上限为五千行。",
    "C": "团队版支持邀请五位成员。",
    "D": "导出的下载链接在一天后失效。",
}
cases = [
    ("团队版能导出多少行？", {"B"}),
    ("个人版和团队版的导出上限？", {"A", "B"}),
    ("团队版能加几位成员？", {"C"}),
    ("团队版下载地址多久过期？", {"D"}),
    ("团队版可以开发票吗？", set()),
]

def terms(text):
    runs = re.findall(r"[\u4e00-\u9fff]+", text)
    return [s[i:i+2] for s in runs for i in range(len(s)-1)]

index = {key: Counter(terms(text)) for key, text in docs.items()}
lengths = {key: sum(freq.values()) for key, freq in index.items()}
avg = sum(lengths.values()) / len(index)
df = Counter(t for freq in index.values() for t in freq)

def rank(query, k1=1.2, b=0.75):
    scores = Counter()
    for t in terms(query):
        idf = log1p((len(index) - df[t] + 0.5) / (df[t] + 0.5))
        for key, freq in index.items():
            if freq[t]:
                norm = 1 - b + b * lengths[key] / avg
                scores[key] += idf * freq[t] * (k1+1) / (freq[t] + k1*norm)
    return sorted(scores, key=lambda key: (-scores[key], key))

def evaluate(k):
    recall, rr = [], []
    for question, gold in cases:
        top = rank(question)[:k]
        if not gold:
            continue
        recall.append(len(gold.intersection(top)) / len(gold))
        first = next((1/j for j, key in enumerate(top, 1) if key in gold), 0)
        rr.append(first)
    print(f"Recall@{k}={sum(recall)/len(recall):.3f}",
          f"MRR@{k}={sum(rr)/len(rr):.3f}")

for question, _ in cases:
    print(question, rank(question))
for k in (1, 2, 4):
    evaluate(k)

print("多一个字：", rank("团队版的下载地址多久过期？"))
```

```text
团队版能导出多少行？ ['B', 'C', 'A', 'D']
个人版和团队版的导出上限？ ['A', 'B', 'C', 'D']
团队版能加几位成员？ ['C', 'B']
团队版下载地址多久过期？ ['C', 'B', 'D']
团队版可以开发票吗？ ['C', 'B']
Recall@1=0.625 MRR@1=0.750
Recall@2=0.750 MRR@2=0.750
Recall@4=1.000 MRR@4=0.833
多一个字： ['D', 'C', 'B']
```

## 两个分数怎么读？

**Recall@k（前 k 条召回率）** 问的是「需要的证据找回了几份」。前两条里，第 1、2、3 题的证据全部找齐，第 4 题没找到 D。四个问题各占一份，平均是 (1 + 1 + 1 + 0) / 4 = 0.75。只取第一条时，第 2 题少一份证据，所以平均只有 0.625。

**MRR@k（截到第 k 条的平均倒数排名）** 问的是「第一份相关证据排得靠不靠前」。排第一得 1 分，排第二得 1/2，前 k 条里没找到得 0。第 4 题的 D 排在第三，放宽到前四条后，平均变成 (1 + 1 + 1 + 1/3) / 4，约为 0.833。第二题缺不缺另一份证据，这个指标看不出来。

第 5 题没有相关文档，召回率的分母是 0。这里把它单独统计，不计入这两个平均数。仍要保留它：发票问题也搜到了两条资料，但没有一条能证明是否可以开发票。单独测试助手能否在这里拒答。

## 为什么一个「的」会改变排名？

把 `terms("团队版的下载地址")` 打印出来。新出现的「的下」刚好也在 D 的「导出的下载链接」里，其他三条都没有这个片段。这个偶然匹配把 D 从第三名推到第一名。它并不说明程序理解了「过期」和「失效」的关系。

可以把 D 的文字换成「下载链接一天后失效」，再跑两遍。文意没变，连着的「的下」却没了。若这类问题在业务里常见，留一组意思相同、措辞不同的问题做回归，再比较[关键词检索和向量检索](/compare/bm25-vs-vector-search)。别用同一批改过无数次的题给最终版本打分。

## 把检索器接回应用

将查到的编号和原文一起交给[带引用的 RAG 流水线](/how-to/build-a-rag-pipeline)。如果 D 已经排第一，最终期限却答错了，就[把正确段落单独交给生成器重跑](/how-to/evaluate-rag)。想继续测工具调用，可以复现[客服助手重复建单](/how-to/learn-ai-without-a-gpu)。

示例采用 Lucene 文档里的逆文档频率形式和默认参数，并保留常见 BM25 公式里的常数因子 k1 + 1。它逐篇扫描，没有复刻 Lucene 的分词器、索引和长度编码。这里的分数是四条资料上的演示，不是生产检索基准。

{{faq}}
