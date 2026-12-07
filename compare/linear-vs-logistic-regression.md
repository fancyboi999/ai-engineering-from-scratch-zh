---
slug: linear-vs-logistic-regression
type: comparison
title: "线性回归与逻辑回归的区别"
description: "线性回归预测一个数值，逻辑回归预测属于某类的概率。本文给出对照表、各自的适用场景，并从零实现两个模型。"
phrase: "linear regression vs logistic regression"
searches: 2400
difficulty: 0
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-13"
updated: 2026-12-04
lessons:
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/03-logistic-regression
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/03-deep-learning-core/05-loss-functions
sources: []
faq:
  - q: "逻辑回归是回归算法还是分类算法？"
    a: "它用于分类；而在统计学意义上，它也确实是回归：它把对数几率（log-odds）拟合为输入的线性函数。逻辑函数，也叫 sigmoid，再把它变成 0 到 1 之间的概率。把概率与阈值（通常是 0.5）比较，就得到类别。"
  - q: "可以用线性回归做分类吗？"
    a: "可以对 0 和 1 的标签做拟合，但预测值不是概率：它会低于 0，也会高于 1。一个极端点还会拖动整条直线，改变所有预测。逻辑回归把预测限制在 0 到 1 之间，不过离群点仍会移动它的边界，所以分类还是该用逻辑回归。"
  - q: "为什么逻辑回归用交叉熵而不是均方误差？"
    a: "均方误差与 sigmoid 组合会得到非凸的代价曲面，梯度下降可能卡在不好的位置。对逻辑回归而言，二元交叉熵是凸的，每个局部最小值都是全局最小值。它对自信的错误答案的惩罚，也比对犹豫的错误重得多。"
  - q: "线性回归和逻辑回归有什么共同点？"
    a: "两者都先算输入的同一种加权和再加偏置，都用梯度下降训练，更新形式也相同：预测减目标的平均值，乘以输入。逻辑回归只是在加权和之后、与目标比较之前多套了一层 sigmoid。"
  - q: "逻辑回归能处理两个以上的类别吗？"
    a: "能。把 sigmoid 换成 softmax，它把每个类别的一个分数变成总和为 1 的概率，再用类别交叉熵训练。这通常叫多项逻辑回归或 softmax 回归。类别之间的决策边界在输入空间里仍然是直线或平面。"
---

答案是连续刻度上的数值时，用线性回归：价格、温度、分数。答案是类别、而且你想要它的概率时，用逻辑回归，比如通过还是不通过。两者从同一个加权和出发，逻辑回归再把它送进 sigmoid。

## 线性回归与逻辑回归一览

| | 线性回归 | 逻辑回归 |
|---|---|---|
| 任务 | 回归：预测连续数值 | 分类：预测类别 |
| 模型 | $y = w^T x + b$ | $p = \sigma(w^T x + b)$，其中 $\sigma$ 是 sigmoid |
| 输出范围 | 任意实数 | 0 到 1 之间的概率 |
| 输出的含义 | 预测值本身 | $P(y = 1 \mid x)$，输入属于类别 1 的可能性 |
| 损失函数 | 均方误差 | 二元交叉熵（log loss） |
| 如何求解 | 正规方程一步求出，或用梯度下降 | 梯度下降；没有一步到位的公式 |
| 权重的含义 | 该特征增加 1 时 $y$ 的变化量 | 该特征增加 1 时对数几率的变化量 |
| 决策规则 | 无 | 把 $p$ 与阈值（通常 0.5）比较 |
| 评估 | MSE、$R^2$ | 混淆矩阵、精确率、召回率、F1 |
| 几何含义 | 用一条直线或一个平面穿过这些点 | 在类别之间放一条直线或一个平面 |

## 各自何时选用

### 选线性回归的情形

- 目标是一个数量，数值之间的差有意义：70 比 60 多十。
- 你想用目标自身的单位解释结果：每多学一小时，大约多 4.5 分。
- 你需要一个快速的基线。特征不多时，正规方程不用迭代、也不用学习率，直接给出最优权重。
- 关系大致是一条直线，或者加入多项式特征后变成直线。

### 选逻辑回归的情形

- 目标是两个类别之一：是不是垃圾邮件、客户有没有流失、肿瘤是恶性还是良性。
- 你需要概率而不只是标签，这样可以按两类错误各自的代价设定阈值。
- 你想要一个训练快、权重能读懂的基线分类器。
- 有多个类别。softmax 版本用同样的思路处理它们。

### 两者都不合适的情形

两者画出的都是直线边界。如果模式是弯的，就加入多项式特征，或者换成决策树、神经网络这类非线性模型。目标是计数、排名或事件发生前的时间时，有比这两者更合适的模型。

## 代码：每一边各一个例子

两段脚本都只用 Python 标准库。输入相同（学习小时数），问的是两个不同的问题。

线性回归：这个学生会考多少分？

```python
hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
score = [52, 55, 61, 64, 70, 73, 79, 82, 88, 91]

w, b, lr, n = 0.0, 0.0, 0.01, len(hours)
for _ in range(20000):
    pred = [w * x + b for x in hours]
    dw = sum((p - y) * x for p, y, x in zip(pred, score, hours)) / n
    db = sum(p - y for p, y in zip(pred, score)) / n
    w, b = w - lr * dw, b - lr * db

print(f"score = {w:.2f} * hours + {b:.2f}")
print(f"6.5 hours -> {w * 6.5 + b:.1f}")
```

```text
score = 4.45 * hours + 47.00
6.5 hours -> 76.0
```

逻辑回归：这个学生能通过吗？

```python
import math

hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
passed = [0, 0, 0, 1, 0, 1, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


w, b, lr, n = 0.0, 0.0, 0.1, len(hours)
for _ in range(20000):
    prob = [sigmoid(w * x + b) for x in hours]
    dw = sum((p - y) * x for p, y, x in zip(prob, passed, hours)) / n
    db = sum(p - y for p, y in zip(prob, passed)) / n
    w, b = w - lr * dw, b - lr * db

print(f"P(pass) = sigmoid({w:.2f} * hours + {b:.2f})")
print(f"6.5 hours -> {sigmoid(w * 6.5 + b):.2f}")
print(f"boundary at {-b / w:.1f} hours")
```

```text
P(pass) = sigmoid(1.30 * hours + -5.82)
6.5 hours -> 0.93
boundary at 4.5 hours
```

看这两个训练循环。梯度那几行完全相同，因为每个模型都配了与自己匹配的损失：直线用平方误差，sigmoid 用交叉熵。如果对 sigmoid 的输出用平方误差，梯度里会多出一个 `p * (1 - p)` 因子。所以两个模型的差别，就是 sigmoid 加上与之配套的损失。

## 常见错误

- **对 0 和 1 标签用线性回归。** 输出会超出 0 到 1 的范围，一个离群点就会让所有人的直线发生移动。
- **用逻辑回归预测数量。** 它建模的是概率，用于分类。名字里的"回归"指的是把对数几率拟合为线性函数。
- **用均方误差训练逻辑回归。** 模型里有 sigmoid 时，这个损失是非凸的。要用交叉熵。
- **把逻辑回归的权重读成概率的变化。** 它是对数几率的变化。对概率的影响取决于你在 S 形曲线上的位置。
- **只用准确率评价分类器。** 当 95% 的样本属于同一类，永远预测这一类就能得 95%，却毫无用处。要看精确率和召回率。
- **习惯性地保留 0.5 阈值。** 漏掉正例代价高时（比如筛查）调低它；误报代价高时（比如垃圾邮件过滤）调高它。
- **用梯度下降却不做特征缩放。** 特征尺度差别很大时，同一个学习率对某个权重太大，对另一个又太小。
- **指望得到弯曲的边界。** 除非你加入新特征，逻辑回归总是用直线或平面分隔类别。

{{faq}}

## 边做边学

这些免费课程用 Python、Julia 和 Rust 从零构建两个模型：

1. [Linear Regression](/learn/ml-fundamentals/linear-regression)：梯度下降、正规方程、多元与多项式回归，以及 $R^2$。
2. [Logistic Regression](/learn/ml-fundamentals/logistic-regression)：sigmoid、交叉熵、决策边界、softmax 和阈值调节。
3. [Model Evaluation](/learn/ml-fundamentals/model-evaluation)：如何正确度量回归模型和分类器。
4. [Loss Functions](/learn/deep-learning-core/loss-functions)：为什么均方误差和交叉熵分别是两类任务的合适损失。
