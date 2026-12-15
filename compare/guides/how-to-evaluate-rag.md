---
slug: how-to-evaluate-rag
type: guide
group: retrieval
title: "如何用 Python 和小测试集评估 RAG"
description: "分清检索和生成哪个环节出了错。计算 recall@k，对照证据核查答案，找出 RAG 系统本该拒答的问题。"
updated: 2026-12-12
lessons:
  - phases/11-llm-engineering/10-evaluation
  - phases/19-capstone-projects/68-rag-eval-precision-recall
  - phases/11-llm-engineering/07-advanced-rag
sources:
  - https://arxiv.org/abs/2309.15217
faq:
  - q: "命中率和 recall@k 有什么区别？"
    a: "命中率统计前 k 条结果里至少有一条相关的问题占比。Recall@k 衡量找回了多少相关内容。一个问题需要两段证据，只找到一段，就算命中，召回率为 50%。"
  - q: "不用 LLM 做裁判也能评估 RAG 吗？"
    a: "可以。标出相关证据，用代码给检索结果中的 ID 打分，再人工核查一小批答案里的结论。让评审自动化之前，先把有分歧的案例存下来。"
  - q: "完全忠于原文的 RAG 答案也可能错吗？"
    a: "可能。模型可以一字不差地引用过期政策。检查来源版本，并另做一次测试，将结果与当前有效的参考答案比较。"
---

你的 RAG 应用告诉月付客户，30 天内都可以申请退款。政策明明写着 14 天。先保存模型实际看到的段落。仅这一条记录，就能帮你决定下一步做什么实验。

## 1. 准备一份能手工打分的测试集

从用户实际问过的问题开始。先标注证据，再看系统的排名。本例把月付和年付条款放在不同段落里，要比较两者就得同时拿到两段。

| 问题 | 需要的证据 ID | 可接受的答案 |
| --- | --- | --- |
| 月付退款期限是多少？ | monthly | 14 天 |
| 两种套餐有什么区别？ | monthly, annual | 月付 14 天，年付 30 天 |
| 能暂停套餐吗？ | 无 | 政策未说明 |

保存每个标签对应的来源版本和原文范围。以后若[调整分块边界](/how-to/chunk-documents-for-rag)，先把原文范围映射到新的 ID，再比较分数。

## 2. 先给检索打分，再读答案

Recall@k 是相关条目中出现在前 k 条结果里的比例。把脚本中的排名换成日志里实际记录的段落 ID。计算平均值时，每个有已知证据的问题权重相同。

```python
cases = [
    ("monthly", {"monthly"}, ["annual", "monthly"]),
    ("compare", {"monthly", "annual"}, ["monthly", "export"]),
    ("pause", set(), ["monthly", "annual"]),
]

for k in (1, 2):
    scores = []
    for question, gold, ranked in cases:
        if not gold:
            continue
        found = gold.intersection(ranked[:k])
        scores.append(len(found) / len(gold))
    print(f"Recall@{k}: {sum(scores) / len(scores):.0%}")
```

```text
Recall@1: 25%
Recall@2: 75%
```

只看第一名，第一题得零分，第二题得一半。看前两名，第一题得满分，第二题仍然只有一半。平均分提高了，系统拿到的证据却还是不足以比较两个套餐。

暂停套餐的问题没有相关段落，因此没算进来。单独统计系统对这类问题正确拒答的频率。同时记录有答案时的拒答情况，避免一个永远拒答的系统也能过关。

## 3. 换成正确段落重新作答

每次出错，都保持问题、指令和模型不变，换上人工标注的证据，然后比较原答案和重放结果。

| 观察结果 | 接下来查什么 |
| --- | --- |
| 重放后期限答对了 | 先查索引里有无月付条款，再查它在结果中的排名。 |
| 搜到了条款，模型却没看到 | 检查过滤、重排序和 prompt 截断。 |
| 模型看到了 14 天，却还答 30 天 | 检查 prompt 中是否有冲突示例，核对回答提到的套餐。 |
| 模型编造了暂停政策 | 检查证据不足时的兜底逻辑。 |

一次重放只是一条线索。结果不确定时要重复测试，尤其是同样的输入有时能答对、有时又答错的情况。

## 4. 分开评估结论的依据与答案的完整性

假设回答说，月付套餐可在 14 天内退款，且不收手续费。第一条有依据，第二条没有。即使回答中有 `14 days` 这个字符串，也要标出手续费的说法缺少证据。

再试试用户要求比较两种套餐，回答却只给出月付期限的情况。每句话都可以忠实于证据，答案却依然不完整。

[LLM 评估课](/learn/llm-engineering/evaluation)约需 45 分钟。[RAG 评估综合项目](/learn/capstone-projects/rag-eval-precision-recall)会进一步加入排序指标和可重复运行的测试框架。另留一组没动过的问题，调优后再做最后检查。

{{faq}}
