---
slug: supervised-vs-unsupervised-learning
type: comparison
title: "监督学习与无监督学习：核心区别"
description: "监督学习用带标签的答案训练，无监督学习在没有标签时寻找结构。对比表、各自适用场景，以及两者的代码。"
phrase: "supervised vs unsupervised learning"
searches: 4400
difficulty: 13
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/02-ml-fundamentals/01-what-is-machine-learning
  - phases/02-ml-fundamentals/07-unsupervised-learning
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/01-math-foundations/10-dimensionality-reduction
  - phases/02-ml-fundamentals/16-anomaly-detection
sources: []
faq:
  - q: "监督学习和无监督学习的主要区别是什么？"
    a: "标签。监督学习用输入与输出成对的数据训练，模型学习从输入映射到输出，你可以对照已知答案给它打分。无监督学习只有输入，它寻找其中的结构，比如分组、紧凑表示或异常点，没有可以核对的标准答案。"
  - q: "ChatGPT 是监督学习还是无监督学习？"
    a: "大语言模型用自监督学习做预训练：模型预测下一个 token，标签就是文本里的下一个词，没有任何人来标注。形式上是监督的，但目标来自原始数据。聊天模型随后再用监督示例和人类反馈做微调。"
  - q: "聚类是监督还是无监督？"
    a: "聚类是无监督的。K-Means、DBSCAN、层次聚类和高斯混合模型这类算法按相似度给点分组，并不会被告知分组是什么。分组以数字返回，而不是名称，需要人去看每个簇并判断它的含义。"
  - q: "什么是半监督学习？"
    a: "它把一小批有标签的数据和大量无标签的数据结合起来，比如 100 张有标注的医学影像和 100,000 张无标注的影像。常用技术有标签传播、伪标签（模型给数据打标签再用于自己的重新训练），以及一致性正则化（输入发生微小变化时，预测必须保持稳定）。"
  - q: "实践中监督学习和无监督学习哪个更常见？"
    a: "大多数做具体预测的生产模型是监督的，因为有标签的目标让你有东西可优化、可测试。无监督方法出现在它们周围：探索新数据集、压缩特征、划分客户群，以及在没人标注过目标样本时标记异常。"
---

手头的样本带有正确答案，想对新输入预测这个答案时，用监督学习：是不是垃圾邮件，一套房子的价格。手头有数据但没有答案，想找出数据的结构时，用无监督学习：分组、紧凑表示，或离群点。

## 监督学习 vs 无监督学习速览

| | 监督学习 | 无监督学习 |
|---|---|---|
| 训练数据 | 带标签的输入：输入与输出成对 | 只有输入 |
| 目标 | 学习从输入到输出的映射 | 找出输入中的结构 |
| 主要任务 | 分类、回归 | 聚类、降维、异常检测 |
| 示例问题 | “这封邮件是垃圾邮件吗？”“这套房子能卖多少钱？” | “这些客户自然分成哪几群？” |
| 典型算法 | 线性回归与逻辑回归、决策树、k 近邻、神经网络 | K-Means、DBSCAN、层次聚类、高斯混合模型、PCA |
| 如何评估 | 用预留的标签比对预测：accuracy、precision、recall、MSE | 没有标准答案：inertia、轮廓系数，以及人的判断 |
| 主要成本 | 获得标签 | 判断找到的结构是否有意义 |
| 输出 | 可以直接据此行动的预测 | 分组或坐标，仍需要人来解释 |
| 典型角色 | 产品里的模型 | 探索、预处理、分群 |

## 如何选择

### 选监督学习的情况

- 你能精确地说出目标，并且已经有，或者负担得起去创建带标签的样本。
- 你需要一个能用来约束模型的数字。有了标签，你可以留出一个测试集，报告模型有多大比例是对的。
- 决策会重复很多次：每封收到的邮件、每份贷款申请、每张图片。
- 答案错了有代价，你需要衡量和控制，这就需要已知的正确答案。

### 选无监督学习的情况

- 标签不存在，制作成本又高。一家医院可能有数百万条没人标注过的记录。
- 你还不知道类别是什么。聚类可以提示你没想到过的分群。
- 特征太多，想在训练其他模型前先减少一些。降维就做这件事。
- 你在找罕见而奇怪的东西：离所有簇都很远的点，或位于低密度区域的点，是候选异常。

### 介于两者之间的情况

- **半监督学习** 用少量标签加大量无标签数据。
- **自监督学习** 从数据本身生成标签。掩码词预测和下一个 token 预测就是这样工作的，语言模型由此从原始文本里学习。
- **强化学习** 是第三种主要类型：agent 行动、获得奖励并学习策略。它不属于本页讨论的这两种。

常见的流水线两者都用：先对数据聚类或压缩，再在结果上训练监督模型。

## 代码：两边各一个例子

两个脚本只用 Python 标准库，用的是同样的六个点。唯一的区别是有没有给标签。

监督：最近质心分类器。它用标签找出每个类别的中心，再给新点命名类别。

```python
points = [(1.0, 1.2), (1.5, 0.8), (0.8, 1.0), (5.0, 5.2), (5.5, 4.8), (4.8, 5.1)]
labels = ["small", "small", "small", "large", "large", "large"]


def mean(group):
    return tuple(sum(axis) / len(group) for axis in zip(*group))


def dist2(a, b):
    return sum((u - v) ** 2 for u, v in zip(a, b))


centroids = {
    name: mean([p for p, label in zip(points, labels) if label == name])
    for name in sorted(set(labels))
}


def predict(point):
    return min(centroids, key=lambda name: dist2(point, centroids[name]))


print(predict((1.2, 0.9)), predict((4.9, 5.0)))
```

```text
small large
```

无监督：K-Means。没有标签。它从两个任意的点出发，把每个点分给最近的中心，再把每个中心移到其所属点的均值处，如此重复。

```python
points = [(1.0, 1.2), (1.5, 0.8), (0.8, 1.0), (5.0, 5.2), (5.5, 4.8), (4.8, 5.1)]


def mean(group):
    return tuple(sum(axis) / len(group) for axis in zip(*group))


def dist2(a, b):
    return sum((u - v) ** 2 for u, v in zip(a, b))


centroids = [points[0], points[1]]
for _ in range(10):
    assign = [min(range(2), key=lambda k: dist2(p, centroids[k])) for p in points]
    centroids = [mean([p for p, a in zip(points, assign) if a == k]) for k in range(2)]

print(assign)
print([tuple(round(v, 2) for v in c) for c in centroids])
```

```text
[0, 0, 0, 1, 1, 1]
[(1.1, 1.0), (5.1, 5.03)]
```

K-Means 找到了同样的两组，只是把它们叫作 0 和 1。它不可能知道哪一组是“small”，哪一组是“large”。给分组命名，正是标签的价值所在。

## 常见错误

- **该写规则的地方去用模型。** 如果逻辑几个 if 语句就能表达，那就写 if 语句。
- **在训练数据上测试监督模型。** 要留出模型从未见过的测试集，否则分数对新输入毫无说明力。
- **在标签不均衡时相信 accuracy。** 如果 95% 的样本属于同一类，一个永远只回答这一类的模型有 95% 的 accuracy，却毫无用处。
- **以为簇就是真实的类别。** 不管数据里是否真有 K 组，K-Means 都会返回 K 组。用轮廓系数检验，并读一读每个簇里的样本。
- **凭猜测选 K。** 多试几个值，在 inertia 里找拐点，或者比较轮廓系数。
- **只跑一次 K-Means。** 它找到的是局部最小值，起始质心不同，簇也可能不同。多跑几次。
- **在不合适的形状上用 K-Means。** 它预期簇大致是圆的，并且会被离群点拉偏。形状不规则、有噪声时用 DBSCAN。
- **把语言模型称为“无监督”。** 它们是自监督的：有预测目标，只不过目标由文本本身生成。

{{faq}}

## 边做边学

这些免费课程从零构建每一种方法：

1. [What Is Machine Learning](/learn/ml-fundamentals/what-is-machine-learning)：三种学习类型、分类与回归，以及第一个分类器。
2. [Unsupervised Learning](/learn/ml-fundamentals/unsupervised-learning)：K-Means、肘部法则、轮廓系数、DBSCAN 和高斯混合模型。
3. [Dimensionality Reduction](/learn/math-foundations/dimensionality-reduction)：把许多特征降到少数几个。
4. [Model Evaluation](/learn/ml-fundamentals/model-evaluation)：训练集、验证集和测试集的划分，以及监督模型的评估指标。
5. [Anomaly Detection](/learn/ml-fundamentals/anomaly-detection)：找出不合群的点。
