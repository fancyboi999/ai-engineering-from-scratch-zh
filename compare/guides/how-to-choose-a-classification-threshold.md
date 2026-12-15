---
slug: how-to-choose-a-classification-threshold
type: guide
group: evaluation
title: "如何用 Python 选择分类阈值"
description: "把模型分数变成行动决策。在验证集上逐个测试阈值，统计误报和漏掉的工单，再选出团队能承受的分界线。"
updated: 2026-12-12
lessons:
  - phases/02-ml-fundamentals/03-logistic-regression
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/02-ml-fundamentals/17-imbalanced-data
sources:
  - https://developers.google.com/machine-learning/crash-course/classification/thresholding
faq:
  - q: "0.5 是二分类的最佳阈值吗？"
    a: "只有在特定假设下才是。概率已校准、两类错误代价相同时，0.5 是合理的决策边界。复核名额有限，或两种错误代价不同，都会改变这条边界。"
  - q: "能在测试集上调阈值吗？"
    a: "用验证集选择阈值。如果看完测试结果就反复调整，测试结果已经参与决策，不能再用来独立估计效果。"
  - q: "改阈值要重新训练模型吗？"
    a: "不用。分数和排序都不变。阈值只决定哪些分数会触发操作。把阈值和模型版本一起保存，方便复现当时的决策。"
---

模型给一张客服工单打了 0.47 分。要不要叫醒值班的人？选择分类阈值时，先确定每种错误的代价，再用验证集统计不同阈值下各会犯几次错。

## 1. 先定义预测为正例会触发什么

假设预测为正例就把工单直接发给值班工程师。假正例会让普通问题打断工程师，假负例则让紧急工单留在普通队列里。

这次练习假设漏掉一张紧急工单的代价是五分，误报一次是一分。实际工作中，找处理工单的人一起估算，用同一种单位衡量两种代价。

## 2. 给每一种不同的决策打分

下面有六张模型训练时没见过的工单。每对数字分别是模型分数和真实标签，标签 1 表示紧急。分数**大于或等于**阈值就发出告警。

```python
tickets = [(0.92, 1), (0.81, 0), (0.72, 1),
           (0.55, 0), (0.47, 1), (0.21, 0)]

def evaluate(cutoff):
    alerts = sum(score >= cutoff for score, label in tickets)
    false_alarms = sum(score >= cutoff and label == 0
                       for score, label in tickets)
    misses = sum(score < cutoff and label == 1
                 for score, label in tickets)
    return alerts, false_alarms, misses, false_alarms + 5 * misses

cutoffs = {score for score, _ in tickets} | {0.50, float("inf")}
for cutoff in sorted(cutoffs, reverse=True):
    print(cutoff, *evaluate(cutoff))
```

```text
inf 0 0 3 15
0.92 1 0 2 10
0.81 2 1 2 11
0.72 3 1 1 6
0.55 4 2 1 7
0.5 4 2 1 7
0.47 5 2 0 2
0.21 6 3 0 3
```

每行依次是阈值、告警数、误报数、漏报数和总代价。第一行模拟不发任何告警，最后一行则每张工单都告警。在相邻两个分数之间移动阈值，可以不改变任何决策。

## 3. 加上真实约束

阈值为 0.50 时会发出四条告警，漏掉一个紧急问题。降至 0.47 时会发出五条告警，三件紧急问题全部找出，代价是两分。这是表中代价最低的一行。

现在假设工程师在这批工单中只能处理三条告警。划掉告警数超过三的行，剩下代价最低的是阈值 0.72，代价为六分。模型没变，最佳答案却变了。

固定阈值无法保证明天也不超过上限。若每班只能复核三张工单，就在班次内排序，规定同分时怎么处理，再按完整班次测试这套规则。

## 4. 固定规则，换新数据测试

另取一份没动过的样本，按预期的线上工单比例抽取。记录阈值、告警数、漏报数和误报数。六张工单足够核对算法，却不足以确定可靠的线上阈值。

可以通过[对比精确率和召回率](/compare/precision-vs-recall)向团队解释这项决策。[模型评估课](/learn/ml-fundamentals/model-evaluation)约需 90 分钟，展示如何用不同阈值的结果画曲线。紧急工单和普通工单的比例发生变化时，要重新检查规则。

{{faq}}
