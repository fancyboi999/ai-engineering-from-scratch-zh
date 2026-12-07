---
slug: l1-vs-l2-regularization
type: comparison
title: "L1 与 L2 正则化：Lasso 和 Ridge 详解"
description: "L1（lasso）会把部分权重压到恰好为零，L2（ridge）则让所有权重收缩。本文给出对照表、适用场景，并从零实现两者。"
phrase: "l1 vs l2 regularization"
searches: 1000
difficulty: 1
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-16"
updated: 2026-12-04
lessons:
  - phases/01-math-foundations/14-norms-and-distances
  - phases/01-math-foundations/18-convex-optimization
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/18-feature-selection
  - phases/03-deep-learning-core/07-regularization
  - phases/02-ml-fundamentals/10-bias-variance
sources: []
faq:
  - q: "L1 和 L2 正则化有什么区别？"
    a: "两者都在损失上加一项针对权重的惩罚。L1 加的是权重绝对值之和，会把一部分权重推到恰好为零，也就是去掉这些特征。L2 加的是权重平方之和，把每个权重都向零收缩，但很少收缩到恰好为零。L1 做选择，L2 做平滑。"
  - q: "Lasso 和 Ridge 就是 L1 和 L2 吗？"
    a: "在线性回归里是。Lasso 回归就是带 L1 惩罚的线性回归，Ridge 回归就是带 L2 惩罚的线性回归。L1、L2 这两个名字更通用，因为同样的惩罚也可以加到逻辑回归、神经网络和其他模型上。"
  - q: "为什么 L1 得到稀疏权重，L2 不会？"
    a: "无论权重多小，L1 把它拉向零的力度都一样，所以只要损失在该权重上的梯度小于惩罚强度，弱权重就会到达零并停在那里。L2 的拉力与权重成正比，权重越小拉力越弱。从几何上看，L1 的约束区域是一个菱形，顶点落在坐标轴上。"
  - q: "权重衰减（weight decay）就是 L2 正则化吗？"
    a: "用最基本的随机梯度下降时两者等价：把 L2 惩罚加进损失，等于每一步把每个权重按固定比例缩小。用 Adam 时就不等价了，因为 Adam 会重新缩放惩罚项的梯度。这就是 AdamW 要把衰减与梯度更新分开施加的原因。"
  - q: "怎么选择正则化强度？"
    a: "把它当作超参数。按十倍的间隔试几个取值，用交叉验证或验证集给每个打分，保留验证误差最低的那个。太小，模型仍然过拟合；太大，权重长不到需要的大小，模型会欠拟合。"
---

怀疑有很多特征没用、希望模型把它们丢掉时，用 L1（lasso）：它会把一部分权重压到恰好为零。多数特征都带有一些信号、你想全部保留、只是不让任何权重变得很大时，用 L2（ridge，也叫权重衰减）。L2 是深度学习里通常的默认选择。

## L1 与 L2 正则化一览

| | L1 | L2 |
|---|---|---|
| 加到损失上的惩罚 | $\lambda \sum \lvert w_i \rvert$ | $\lambda \sum w_i^2$ |
| 在线性回归中的名字 | Lasso | Ridge |
| 对每个权重的拉力（惩罚的梯度） | 大小恒定：$\lambda \cdot \text{sign}(w_i)$ | 与权重成正比：$2 \lambda w_i$ |
| 对权重的影响 | 一部分变成恰好为零 | 全部收缩，很少到零 |
| 得到的模型 | 稀疏：使用的特征更少 | 稠密：每个特征都保留，权重较小 |
| 特征选择 | 有，内置 | 没有 |
| 约束区域的形状 | 菱形，顶点在坐标轴上 | 圆 |
| 如何求解 | 没有一步到位的公式；惩罚在零点有折角，要用软阈值（soft-thresholding）或坐标下降 | ridge 回归有一步到位的公式；直接用梯度下降也可以 |
| 在神经网络中 | 不常用 | 标准做法，即权重衰减 |
| 相关的范数 | L1 范数（曼哈顿距离） | L2 范数（欧氏距离） |

两种惩罚都是凸的，所以把任意一种加到均方误差这类凸损失上，问题仍然是凸的。

## 各自何时选用

### 选 L1 的情形

- 特征很多，预计只有一部分起作用，比如宽表格数据或词袋文本特征。
- 你想要一个更小、更容易解释的模型：权重为零的特征就是被剔除了。
- 你希望特征选择在训练过程中完成，不需要单独的选择步骤。

### 选 L2 的情形

- 多数特征各有一点贡献，丢掉任何一个都会损失信息。
- 你在训练神经网络。权重衰减是标准形式；用 Adam 时，请用 AdamW，使衰减与梯度更新分开施加。
- 你想要一个处处光滑的惩罚，让普通梯度下降无需改动就能用。
- 模型因为少数权重值特别大而过拟合。L2 对大权重的惩罚最重。

### 两者并用的情形

Elastic net 同时加入两种惩罚。它保留了 L1 把特征清零的能力，同时用 L2 让剩下的权重保持稳定。当单用 L1 在每次重新采样数据时选出的特征集合都不一样，就该考虑它。

## 代码：每一边各一个例子

两段脚本都只用 Python 标准库，使用相同的数据：四个特征，只有前两个影响目标（$y = 3x_1 - 2x_2$ 加噪声）。两者都取 `lam = 0.5`。

L2。这段脚本采用常见的约定：惩罚为 $(\lambda/2) \sum w_i^2$，其梯度是 `lam * wi`，加到每一步里。若按表中的 $\lambda \sum w_i^2$，梯度会是 `2 * lam * wi`，收缩力度加倍。

```python
import random

random.seed(0)
X = [[random.gauss(0, 1) for _ in range(4)] for _ in range(200)]
y = [3 * row[0] - 2 * row[1] + random.gauss(0, 0.5) for row in X]


def gradient(w):
    errors = [sum(wi * xi for wi, xi in zip(w, row)) - target for row, target in zip(X, y)]
    return [sum(e * row[j] for e, row in zip(errors, X)) / len(X) for j in range(4)]


lam, lr = 0.5, 0.1
w = [0.0] * 4
for _ in range(500):
    w = [wi - lr * (g + lam * wi) for wi, g in zip(w, gradient(w))]

print([round(wi, 3) for wi in w])
```

```text
[1.997, -1.333, -0.004, -0.026]
```

L1。每一步梯度更新之后，用软阈值把每个权重朝零移动固定的量，并在零处截断。

```python
import random

random.seed(0)
X = [[random.gauss(0, 1) for _ in range(4)] for _ in range(200)]
y = [3 * row[0] - 2 * row[1] + random.gauss(0, 0.5) for row in X]


def gradient(w):
    errors = [sum(wi * xi for wi, xi in zip(w, row)) - target for row, target in zip(X, y)]
    return [sum(e * row[j] for e, row in zip(errors, X)) / len(X) for j in range(4)]


def soft_threshold(value, amount):
    if value > amount:
        return value - amount
    if value < -amount:
        return value + amount
    return 0.0


lam, lr = 0.5, 0.1
w = [0.0] * 4
for _ in range(500):
    w = [soft_threshold(wi - lr * g, lr * lam) for wi, g in zip(w, gradient(w))]

print([round(wi, 3) for wi in w])
```

```text
[2.536, -1.465, 0.0, 0.0]
```

把两个输出并排来看。L2 收缩了两个真实权重，两个无用特征留下了很小的非零值。L1 把两个无用特征设成了恰好为零。两者都把真实权重拉得低于它们的真值 3 和 -2；这个偏差是正则化的代价，并且随惩罚强度增大。

## 常见错误

- **事先不缩放特征。** 惩罚作用于每个权重的大小，而权重的大小取决于特征的单位。要先把特征标准化，让惩罚对它们一视同仁。
- **惩罚偏置项。** 正则化的是权重，不是截距。
- **只用一个固定强度。** 合适的值取决于数据。用交叉验证来调。
- **把 L1 的零当作该特征无关的证据。** 零只表示在这个惩罚强度下，有了其他特征之后，模型不需要它。
- **混淆惩罚与损失。** L1 损失（平均绝对误差）和 L2 损失（均方误差）衡量的是预测误差。L1 和 L2 正则化惩罚的是权重。两者是互相独立的选择。
- **在 Adam 里把 L2 加进损失。** 用 Adam 时，加进损失的 L2 与权重衰减不是一回事。请用 AdamW。
- **对欠拟合的模型做正则化。** 训练误差本来就高，再加惩罚只会更糟。正则化只用来解决过拟合。
- **指望用 L1 的朴素梯度下降得到精确的零。** 没有阈值这一步，权重只会在零附近徘徊，落不到零上。

{{faq}}

## 边做边学

这些免费课程从数学开始，一步步构建这些思想：

1. [Norms and Distances](/learn/math-foundations/norms-and-distances)：L1 和 L2 范数，以及它们形状为何不同。
2. [Convex Optimization](/learn/math-foundations/convex-optimization)：把 L1 和 L2 看作约束区域，即菱形和圆。
3. [Linear Regression](/learn/ml-fundamentals/linear-regression)：从零实现 ridge 回归，lasso 作为练习。
4. [Feature Selection](/learn/ml-fundamentals/feature-selection)：L1 作为嵌入式特征选择器。
5. [Bias-Variance Tradeoff](/learn/ml-fundamentals/bias-variance)：为什么惩罚是用一点偏差换取更小的方差。
6. [Regularization](/learn/deep-learning-core/regularization)：神经网络中的权重衰减、dropout 与归一化。
