---
slug: pytorch-vs-tensorflow
type: comparison
title: "PyTorch vs TensorFlow：2026 年先学哪个"
description: "从执行方式、自动微分、训练循环、模型导出和端侧运行时对比 PyTorch 与 TensorFlow，并用两者训练同一个模型。"
phrase: "pytorch vs tensorflow"
searches: 3600
difficulty: 3
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/03-deep-learning-core/10-mini-framework
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/03-deep-learning-core/12-intro-to-jax
  - phases/01-math-foundations/05-chain-rule-and-autodiff
sources:
  - https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html
  - https://docs.pytorch.org/docs/2.15/generated/torch.compile.html
  - https://docs.pytorch.org/docs/2.15/user_guide/torch_compiler/export.html
  - https://docs.pytorch.org/executorch/stable/index.html
  - https://www.tensorflow.org/guide/basics
  - https://www.tensorflow.org/guide/intro_to_graphs
  - https://www.tensorflow.org/guide/keras
  - https://www.tensorflow.org/install/pip
  - https://pypi.org/project/tensorflow/
  - https://pytorch.org/get-started/locally/
  - https://www.tensorflow.org/tfx/guide/serving
  - https://keras.io/getting_started/about/
  - https://ai.google.dev/edge/litert
faq:
  - q: "PyTorch 和 TensorFlow 哪个更容易学？"
    a: "看你想看到什么。TensorFlow 上的 Keras 用三个调用（compile、fit、predict）就能训练模型，是得到结果的最短路径。PyTorch 要你自己写训练循环，打字更多，但每一步都看得见：前向传播、损失、反向传播、优化器更新。"
  - q: "PyTorch 和 TensorFlow 都要学吗？"
    a: "先学好一个。张量、自动微分、层、损失、优化器和训练循环，在两者中是同样的思想，所以学第二个框架，多半只是给你已经理解的东西换新名字。选你的团队、课程或你要读的代码已经在用的那个。"
  - q: "Keras 和 TensorFlow 有什么区别？"
    a: "TensorFlow 是平台：张量、自动微分、计算图和导出。Keras 是用于层、模型和训练的高层 API，TensorFlow 文档说每个 TensorFlow 用户默认都应该使用它。Keras 3 同时也是一个独立的多框架库，可以运行在 JAX、TensorFlow 或 PyTorch 上。"
  - q: "能把 PyTorch 模型迁移到 TensorFlow Lite 运行时吗？"
    a: "Google 的端侧运行时 LiteRT，文档里写明可以把 PyTorch、TensorFlow 和 JAX 直接导出为 .tflite 格式，并提供 TensorFlow Lite 应用的迁移指南。PyTorch 也有自己的端侧运行时 ExecuTorch，面向手机和嵌入式系统。选定路径前，先检查各转换器支持的算子。"
  - q: "PyTorch 会像 TensorFlow 那样构建计算图吗？"
    a: "会，但时机不同。PyTorch 在你的代码运行时把操作记录成图，每次 backward 调用之后重新构建，所以普通的 Python 控制流可以直接使用。TensorFlow 同样默认 eager 执行，用 tf.function 装饰的函数，会针对每种输入签名被追踪成一张可复用的图。"
---

学 PyTorch，适合想亲手写并调试训练循环的人，也适合跟着本课程学习的人，课程先手写一个框架，再讲 PyTorch。如果团队已经在发布 TensorFlow 模型，或者你想要 `fit()` 和 SavedModel 导出，就先学带 Keras 的 TensorFlow。无论选哪个，核心思想都可以迁移。

## PyTorch vs TensorFlow 速览

| | PyTorch | TensorFlow |
|---|---|---|
| 默认执行方式 | Eager。autograd 图在代码运行时构建，每次 `.backward()` 调用后重新创建 | Eager。`@tf.function` 内的代码会被追踪，并作为图运行 |
| 自动微分 | 张量设置 `requires_grad=True`；调用 `loss.backward()`，读取 `.grad` | 在 `with tf.GradientTape() as tape` 内记录，再 `tape.gradient(loss, variables)` |
| 搭建模型 | 继承 `nn.Module`，定义 `forward()` | Keras 的 `Sequential`、函数式 API 或子类化；底层是 `tf.Module` |
| 训练循环 | 自己写：清零梯度、前向、损失、反向、更新 | `model.compile(...)` 然后 `model.fit(...)`；也可以用 `GradientTape` 写自定义循环 |
| 图编译 | `torch.compile`，默认使用 TorchDynamo 和 `inductor` 后端 | `tf.function`，为每种输入签名捕获一个 `tf.Graph` |
| 导出 | `torch.export` 生成可序列化的提前追踪图 | `tf.saved_model` 写出 SavedModel，无需安装 Python 即可运行 |
| 服务端部署 | 基于 PyTorch 构建的推理服务引擎，如面向语言模型的 vLLM | TensorFlow Serving 加载 SavedModel |
| 端侧运行时 | ExecuTorch | LiteRT（`.tflite` 格式），也接受 PyTorch 和 JAX 模型 |
| 与 Keras 的关系 | Keras 3 可以用 PyTorch 作后端 | Keras 是 TensorFlow 的高层 API |
| 在本课程中 | 有一整课，排在手写迷你框架之后 | 没有专门的课 |

表中各行来自本页 sources 里列出的 PyTorch、TensorFlow、Keras 和 LiteRT 官方文档，2026-12-04 查阅。本页不做速度对比：速度取决于模型、硬件，以及图是否经过编译。

## 如何选择

### 选 PyTorch 的情况

- 你想让训练循环摆在眼前。循环只有五行，两层网络和大语言模型用的是同样的五行。
- 你需要用普通的 Python 工具调试。因为图是在代码运行时构建的，任意两个操作之间都可以放 `print` 或断点。
- 你要读或要扩展的代码已经是 PyTorch。在本课程里，PyTorch 是允许依赖清单上唯一的深度学习框架。
- 你接下来要部署语言模型。比如 vLLM 的安装文档选择的就是 PyTorch 后端。

### 选 TensorFlow 的情况

- 团队已经有 TensorFlow 模型、数据管道或 TensorFlow Serving 部署。留在同一套技术栈上，通常比任何框架差异都更值得。
- 你想让数据到训练好的模型之间的代码最少。Keras 的 `fit`、`evaluate` 和 `predict` 覆盖了标准工作流。
- 你需要不依赖 Python 就能运行的模型产物。SavedModel 可以从其他语言绑定和 TensorFlow Serving 加载。
- 你的目标是手机或其他小型设备，工具链已经围绕 `.tflite` 建好。

### 先看平台说明

TensorFlow 安装页说，macOS 上目前没有官方 GPU 支持，原生 Windows 上的 GPU 支持在 TensorFlow 2.10 之后终止，所以更新的版本想用 GPU 需要 WSL2。支持哪些 Python 版本，请查 PyPI：2026-12-04 时 tensorflow 2.22.0 要求 Python 3.10 或更新，而安装页仍列着 3.9 到 3.12。PyTorch 的安装页是一个按操作系统、包管理器和计算平台选择的选择器；同一天它写明 PyTorch 支持 macOS 10.15 及以上，选择器里列有 CUDA、ROCm 和 CPU 构建。购买或配置硬件之前，请先读两者的最新页面。

## 代码：两边各一个例子

两个脚本都用梯度下降拟合直线 $y = 3x + 2$。我们在 2026-12-04 都运行过，各自打印 `3.0 2.0`。

PyTorch。循环自己写。

```python
import torch

torch.manual_seed(0)
x = torch.linspace(-1, 1, 100).unsqueeze(1)
y = 3 * x + 2

model = torch.nn.Linear(1, 1)
optimizer = torch.optim.SGD(model.parameters(), lr=0.1)
criterion = torch.nn.MSELoss()

for step in range(200):
    optimizer.zero_grad()
    loss = criterion(model(x), y)
    loss.backward()
    optimizer.step()

print(round(model.weight.item(), 2), round(model.bias.item(), 2))
```

带 Keras 的 TensorFlow。`fit` 替你跑循环。

```python
import tensorflow as tf

tf.keras.utils.set_random_seed(0)
x = tf.reshape(tf.linspace(-1.0, 1.0, 100), (100, 1))
y = 3 * x + 2

model = tf.keras.Sequential([tf.keras.Input(shape=(1,)), tf.keras.layers.Dense(1)])
model.compile(optimizer=tf.keras.optimizers.SGD(learning_rate=0.1), loss="mse")
model.fit(x, y, epochs=200, batch_size=100, verbose=0)

weight, bias = model.layers[0].get_weights()
print(round(float(weight[0][0]), 2), round(float(bias[0]), 2))
```

两者的输出：

```text
3.0 2.0
```

更底层的视角，两者是一样的。在 PyTorch 里，`x = torch.tensor(1.0, requires_grad=True)`，然后 `y = x**2 + 2*x - 5`，`y.backward()` 会在 `x.grad` 里留下 `4.0`。在 TensorFlow 里，`x = tf.Variable(1.0)`，在 `tf.GradientTape` 内写同样的表达式，`tape.gradient(y, x)` 得到 `4.0`。tape 会自动监视可训练变量；`tf.constant` 需要 `tape.watch(x)`，否则梯度是 `None`。

## 常见错误

- **在 PyTorch 里忘了 `optimizer.zero_grad()`。** 梯度默认会累加，所以每一步都会叠加到上一步的梯度上。
- **评估时开着梯度追踪。** PyTorch 评估时要用 `torch.no_grad()` 包起来，并调用 `model.eval()`。
- **保存整个 PyTorch 模型对象。** 改存 `model.state_dict()`；序列化的模型对象在你重构类之后会失效。
- **指望 `tf.function` 里的 Python 副作用。** `print` 只在函数被追踪时执行，不会在每次调用时执行。之后的调用只执行已捕获的图。
- **无意间反复追踪。** `tf.function` 会为每种新的输入签名（形状和 dtype）构建一张新图。不断变化的签名意味着重复追踪。
- **用 Keras 能解决的事却去写底层 TensorFlow。** TensorFlow 文档把 Core API 留给在 TensorFlow 之上构建工具之类的场景。
- **以为 Keras 就等于 TensorFlow。** Keras 3 可以运行在 JAX、TensorFlow 或 PyTorch 上。
- **按另一台机器上的基准测试做选择。** 速度取决于模型、硬件，以及是否编译了图。测你自己的工作负载。

{{faq}}

## 边做边学

这些免费课程先手写各个部件，再把它们对应到框架：

1. [The Chain Rule and Automatic Differentiation](/learn/math-foundations/chain-rule-and-autodiff)：`backward()` 和 `GradientTape` 计算的是什么。
2. [Build Your Own Mini Framework](/learn/deep-learning-core/mini-framework)：用纯 Python 写模块、层、优化器和训练循环。
3. [Introduction to PyTorch](/learn/deep-learning-core/intro-to-pytorch)：同样的设计，换成张量、autograd、`nn.Module` 和 GPU 训练。
4. [Introduction to JAX](/learn/deep-learning-core/intro-to-jax)：第三种风格，被追踪并编译的纯函数。
