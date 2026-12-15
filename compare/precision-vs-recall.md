---
slug: precision-vs-recall
type: comparison
title: "精确率与召回率：用 Python 算一遍"
description: "分类器标出 10 张工单，找对了 8 张紧急工单。用同一张混淆矩阵算出精确率和召回率，再决定优先减少哪种错误。"
updated: 2026-12-12
lessons:
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/02-ml-fundamentals/17-imbalanced-data
  - phases/19-capstone-projects/68-rag-eval-precision-recall
sources:
  - https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall
faq:
  - q: "怎么记住精确率和召回率？"
    a: "想想你要打开哪张清单。看精确率，就打开告警清单，数哪些报对了。看召回率，就打开所有真实事故的清单，看哪些触发了告警。"
  - q: "精确率和召回率能同时提高吗？"
    a: "能。模型如果能把更多真正的正例排在负例前面，就可能同时提高两项指标。在固定的一组分数上调阈值，只能改变接纳哪些样本，不能改变排序。"
  - q: "如果模型一个正例也没预测出来呢？"
    a: "精确率的分母为零。应标为未定义，或说明评估时采用的约定。只要实际存在正例，模型却一个都没找到，召回率就是零。"
---

精确率问的是：发出的告警里，有多少报对了？召回率问的是：实际发生的事故里，有多少被发现了？分子相同，差别只在分母用哪张清单。

## 同一张混淆矩阵，换个方向读

客服队列昨天收到 100 张工单。审核员标出 20 张紧急工单。模型发出了十条告警，其中八张确实紧急。

| 模型判断 | 实际紧急 | 实际普通 |
| --- | --- | --- |
| 发出告警 | 8 个真正例 | 2 个假正例 |
| 未发告警 | 12 个假负例 | 78 个真负例 |

横着看第一行数据，算精确率；竖着看“实际紧急”这一列，算召回率。那 78 张没有触发告警的普通工单，两次都不用算。

## 精确率衡量告警质量

```python
true_positives = 8
false_positives = 2
alerts = true_positives + false_positives
print(f"Precision: {true_positives / alerts:.0%}")
```

```text
Precision: 80%
```

值班工程师对这个数字最有感受。被打断十次，有两次其实没必要。忙不过来的团队可能要求提高精确率。动手之前，先问清楚能承受漏掉多少紧急工单。

## 召回率衡量真实事故的覆盖情况

```python
true_positives = 8
false_negatives = 12
urgent = true_positives + false_negatives
print(f"Recall: {true_positives / urgent:.0%}")
```

```text
Recall: 40%
```

有十二张紧急工单留在普通队列。即使逐条复核模型发出的告警，也找不到这些漏报。估计召回率时，还需要给系统没处理的工单打标签。如果全面复查成本高，可以从这组工单中抽样，再按样本在队列中的占比加权。

## 优先改进哪个指标

| 约束 | 先看什么 | 还要检查什么 |
| --- | --- | --- |
| 每条告警都会打断一个人 | 精确率 | 还有多少紧急工单在等？ |
| 每次漏报都会延误响应 | 召回率 | 团队能处理额外的告警吗？ |
| 只能复核十张工单 | 前十名的精确率 | 前十名覆盖了全部紧急工单的多大比例？ |

这个分类器的准确率是 86%。一条从不告警的规则也能拿到 80% 的准确率，却会漏掉所有紧急工单。单看准确率，无法判断这两套系统值不值得接入队列。

F1 分数是精确率和召回率的调和平均数，这里约为 0.53。但只看这一个数字，就分不清两次误报和十二次漏报。若能给每种错误定价，就可以按实际次数[选择分类阈值](/how-to/choose-a-classification-threshold)。

## 换成搜索怎么算

对一次查询，把每个返回的段落当作一个预测正例。假设前五个结果里有三段相关，已知总共有六段相关。于是 Precision@5 是 3/5，Recall@5 是 3/6。此时召回率的分母取决于相关性标注是否完整。

动手[评估一个 RAG 系统](/how-to/evaluate-rag)，看看为什么检索得分高也可能答不出问题。

{{faq}}
