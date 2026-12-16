---
slug: how-to-check-causal-attention
type: guide
edition: zh-original
title: "用 Python 手写 Transformer 自注意力：怎么查出模型偷看了后文？"
description: "用 Python 标准库实现单头因果自注意力的一行计算。只改未来的一个输入，比较三种遮挡方式的输出，定位 softmax 之后才清零的错误。"
updated: 2026-12-16
lessons:
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/07-transformers-deep-dive/03-multi-head-attention
  - phases/07-transformers-deep-dive/07-gpt-causal-language-modeling
  - phases/19-capstone-projects/34-transformer-block
sources:
  - https://arxiv.org/abs/1706.03762
faq:
  - q: "为什么当前位置可以看见自己？"
    a: "在这里，第二个位置用第一个和第二个输入预测第三个。要挡住的是第三个及以后的输入。若连自己也挡住，第一个位置就没有任何可看的内容了。"
  - q: "所有 Transformer 都应该挡住后文吗？"
    a: "不。这里检验的是从左到右预测下一个词元的解码器。双向编码器可以同时利用前后文，修改后面的输入，前面位置的输出也可能合理地改变。"
  - q: "这个实验能证明整个模型没有数据泄漏吗？"
    a: "不能。它只检查一个注意力头的一个位置。还要换长度和位置，检查不同批次、缓存和训练目标。训练集与测试集有没有重复，得另外核查。"
---

预测「我爱编程」里的第三个词元时，模型不该提前看见它。可以把第三个输入换掉，观察第二个位置的输出。如果输出跟着变，就抓到了一个具体的错误。

## 把问题缩到三个位置

Transformer 中的自注意力会把输入序列里的信息按权重混合。把「我」「爱」「编程」当成三个词元（模型一次处理的文本单位），每个位置用一对数字表示。这里的数字是为实验专门选取的，不代表真实词义。

第二个位置用自己的向量做查询（Q），拿它和每个位置的键（K）做点积，再除以向量维数的平方根。把分数变成一组总和为 1 的权重，这一步叫 softmax。最后把每个位置的值（V）乘上对应权重，相加得到输出。

真实模型会分别学习 Q、K、V 的投影。为了看清哪一步出错，这里让三个投影都保留输入原值，只计算单个注意力头的第二行。

## 只改未来的输入

用 Python 3 标准库即可，不需要显卡或模型 API。将代码存成 `mask.py`，运行 `python3 mask.py`。把最后一对数字从 (4, 0) 换成 (−4, 0)，前两对不动。

```python
from math import exp, sqrt

def attend(x, mode):
    query = x[1]
    scores = [sum(a * b for a, b in zip(query, key)) / sqrt(len(query))
              for key in x]
    if mode == "先遮挡":
        scores[2] = -float("inf")
    peak = max(scores)
    numerators = [exp(score - peak) for score in scores]
    total = sum(numerators)
    weights = [v / total for v in numerators]
    if mode == "后清零":
        weights[2] = 0.0
    result = [sum(w * value[j] for w, value in zip(weights, x))
              for j in range(len(query))]
    return result, sum(weights)

prefix = [(0.0, 1.0), (1.0, 0.0)]
for mode in ("不遮挡", "后清零", "先遮挡"):
    a, mass = attend(prefix + [(4.0, 0.0)], mode)
    b, _ = attend(prefix + [(-4.0, 0.0)], mode)
    print(f"{mode}：输出首项 {a[0]:.3f} → {b[0]:.3f}，改动前的权重和 {mass:.3f}")
```

```text
不遮挡：输出首项 3.494 → 0.580，改动前的权重和 1.000
后清零：输出首项 0.102 → 0.657，改动前的权重和 0.152
先遮挡：输出首项 0.670 → 0.670，改动前的权重和 1.000
```

## 最容易漏掉的是第二行

不遮挡时，第三个位置直接参与计算。第二种做法把它的权重清零了，输出却从 0.102 变到 0.657。为什么？

**算比例时，分母里还有第三项。** 就像三个人按票数分奖金，先把第三个人的票数算进总数，再取消他的奖金，前两个人的份额还是受他影响。第一轮给前两个位置的权重加起来只有 0.152。

因果掩码的做法是先把不准看的分数设成负无穷。负无穷的指数为 0，第三项就不再影响分母。前两个位置分掉了全部权重。若先清零再对剩余权重重新归一化，数学上也能得到同样结果，但有限精度下，保留下来的权重可能已经全部舍入为 0。

## 给自己的实现加一道回归测试

打印到小数点后三位相同，还不足以判断正确。把下面这段接到文件末尾，检查完整的输出向量。把两处「先遮挡」换成「后清零」，测试应该失败。

```python
from math import isclose

a, mass = attend(prefix + [(4.0, 0.0)], "先遮挡")
b, _ = attend(prefix + [(-4.0, 0.0)], "先遮挡")
assert isclose(mass, 1.0, abs_tol=1e-12)
assert all(isclose(u, v, abs_tol=1e-12) for u, v in zip(a, b))
```

接着试一组更长的序列，用[完整的自注意力实现](/learn/transformers-deep-dive/self-attention-from-scratch)计算每一行。固定前缀，随机替换后缀，检查前缀内的每个输出。若正在用真实模型，先关掉随机丢弃等随机行为，再按所用精度设置比较容差。

{{faq}}
