---
slug: agentic-ai-vs-generative-ai
type: comparison
title: "Agentic AI 与生成式 AI 的区别和示例"
description: "生成式 AI 根据 prompt 产出内容，Agentic AI 让模型带着工具循环运行直到完成任务。附对比表、示例和两边的可运行代码。"
phrase: "agentic ai vs generative ai"
searches: 5400
difficulty: 24
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-13"
updated: 2026-12-04
lessons:
  - phases/08-generative-ai/01-generative-models-taxonomy-history
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/14-agent-engineering/06-tool-use-and-function-calling
  - phases/14-agent-engineering/12-anthropic-workflow-patterns
  - phases/15-autonomous-systems/01-long-horizon-agents
sources: []
faq:
  - q: "Agentic AI 是生成式 AI 的一种吗？"
    a: "Agentic AI 建立在生成式 AI 之上，并不是另一类模型。agent 用一个生成式模型（通常是大语言模型）来决定下一步做什么，外面再包一层循环：工具、消息历史、停止条件和步数预算。"
  - q: "ChatGPT 算生成式 AI 还是 Agentic AI？"
    a: "看它在做什么。模型写完一段文字就停下的普通聊天回复，是生成式 AI。聊天产品配上搜索、代码执行等工具，并分多步使用它们完成任务时，它就是在当 agent 用。底层的模型是同一个。"
  - q: "Agentic AI 有什么例子？"
    a: "最典型的是 coding agent。拿到一份 bug 报告后，它读文件、跑测试、改代码、再跑测试，测试通过才停。每一步都是一次工具调用，调用结果决定下一步怎么走。只会给出修复建议的聊天机器人属于生成式，不是 agentic。"
  - q: "我需要 Agentic AI，还是生成式 AI 就够了？"
    a: "一个 prompt 进、一个回复出就能解决的任务，生成式 AI 就够了，比如起草、摘要、分类、翻译。任务需要外部信息或外部动作，而且步骤没法提前列出时，再用 agent。步骤固定的话，写死的 workflow 更便宜也更安全。"
  - q: "为什么 agent 比聊天机器人更难做稳？"
    a: "错误会在步骤间累积。假设每步成功率 99% 且彼此独立，70 步的任务也只有大约一半的概率全程正确。长时间运行还会带来单次回复没有的故障类型：偏离目标、陷入循环、照着不可信的工具输出行动。"
---

生成式 AI 是根据 prompt 产出新内容的模型，内容可以是文本、图像、音频或代码。Agentic AI 是把这样的模型放进带工具的循环里的系统：它能执行动作、读取结果，一直做到任务完成。Agentic AI 建立在生成式 AI 之上。

## Agentic AI 与生成式 AI 速览

| | 生成式 AI | Agentic AI |
|---|---|---|
| 是什么 | 采样出与训练数据相似的新内容的模型 | 一个系统：模型、工具、循环和停止条件 |
| 工作单位 | 一个 prompt，一次回复 | 一个目标，多个步骤 |
| 谁决定下一步 | 人，通过写下一个 prompt | 模型，通过选择下一次工具调用 |
| 与外部世界的接触 | 自身没有，只输出 token 或像素 | 读文件、调 API、运行代码、发消息 |
| 状态 | 回复后即忘 | 不断增长的消息历史，常做检查点 |
| 运行时长 | 几秒 | 几分钟到几小时 |
| 审查对象 | 最终答案 | 完整的动作轨迹 |
| 失败方式 | 答错或编造答案 | 除此之外，还有偏离目标、循环、照着错误的工具输出行动 |
| 成本 | 每次请求可预测 | 每次运行差异很大 |
| 例子 | 写草稿、生成图片、补全代码 | 修 bug 的 coding agent、产出带引用报告的 research agent |

## 如何选择

### 只用生成式 AI 的情况

- 整个任务一次请求就能装下：起草这封邮件、总结这份文档、给这张工单分类、翻译这个页面。
- 模型需要的一切都已经在 prompt 里。
- 有人先读过输出才会采取行动。模型提建议，人来执行。
- 你需要每次请求的成本和延迟都可预测。

### 用 agent 的情况

- 任务需要模型没有的信息，比如仓库内容或当天的数据。
- 任务需要动作：跑测试、查数据库、开 pull request。
- 步骤没法提前列出，因为每一步取决于上一步的返回。
- 工作量大到由你一步步给模型下 prompt 会成为瓶颈。

### 先考虑固定 workflow

两者之间还有 workflow：由你的代码决定顺序的几次模型调用。步骤能提前写下来的话，workflow 比 agent 更便宜、更好测试、也更让人放心。只有路径必须由模型来选时，才用 agent。

## 代码：每一边一个示例

两段脚本都只用 Python 标准库，可离线运行。

生成式：一个很小的生成式模型。它从一小段语料里学出哪个词后面跟哪个词，然后采样出一个新句子。一次调用，一个输出，没有动作。

```python
import random

corpus = "the cat sat on the mat . the dog sat on the rug . the cat saw the dog .".split()

follows = {}
for word, nxt in zip(corpus, corpus[1:]):
    follows.setdefault(word, []).append(nxt)

random.seed(10)
word, out = "the", ["the"]
while word != "." and len(out) < 12:
    word = random.choice(follows[word])
    out.append(word)

print(" ".join(out))
```

```text
the cat sat on the cat sat on the rug .
```

Agentic：同样是一个模型，这次放进了带工具的循环。这里的 `model` 函数是写死脚本的替身，好让示例离线运行；换成真实的模型调用，循环不用改。计算器自己解析算术表达式，所以模型输出的文本绝不会被当作 Python 执行。

```python
import ast
import operator

OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def evaluate(node):
    if isinstance(node, ast.Constant) and type(node.value) in (int, float):
        value = node.value
    elif isinstance(node, ast.BinOp) and type(node.op) in OPS:
        value = OPS[type(node.op)](evaluate(node.left), evaluate(node.right))
    elif isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        value = -evaluate(node.operand)
    else:
        raise ValueError("only numbers, + - * / and parentheses are allowed")
    if abs(value) > 1e12:
        raise ValueError("number is too large")
    return value


def calculator(expr):
    if len(expr) > 100:
        raise ValueError("expression is too long")
    return str(evaluate(ast.parse(expr, mode="eval").body))


TOOLS = {"calculator": calculator}


def model(history):
    observations = [turn[1] for turn in history if turn[0] == "observation"]
    if observations and observations[-1].startswith("error:"):
        return ("finish", f"I could not work out the price. The calculator said {observations[-1]}")
    if not observations:
        return ("action", "calculator", "1200 * 0.15")
    if len(observations) == 1:
        return ("action", "calculator", f"1200 - {observations[0]}")
    return ("finish", f"The discounted price is {observations[-1]}")


history = [("user", "What is 1200 with a 15% discount?")]
for turn in range(5):
    step = model(history)
    if step[0] == "finish":
        print(step[1])
        break
    _, tool, argument = step
    try:
        result = TOOLS[tool](argument)
    except Exception as error:
        result = f"error: {type(error).__name__}: {error}"
    print(f"{tool}({argument}) -> {result}")
    history.append(("observation", result))
```

```text
calculator(1200 * 0.15) -> 180.0
calculator(1200 - 180.0) -> 1020.0
The discounted price is 1020.0
```

这个循环具备每个 agent 都需要的五个部分：不断增长的消息历史、工具注册表、停止条件、轮数预算（`range(5)`），以及把工具结果作为 observation 回传。工具报错也会作为 observation 回传，所以模型可以重试，或者像这里的脚本一样停下来报告失败。

## 常见错误

- **把两者当成竞争产品。** agent 里面就包含一个生成式模型。模型变强，agent 也跟着变强。
- **把任何长 prompt 的聊天机器人都叫 agent。** 没有循环、没有工具运行，就只是一次生成式调用。
- **为一次性任务造 agent。** 一次请求能搞定的事，加循环只会增加成本、延迟和新的出错方式。
- **不设轮数预算。** 没有上限的循环会一直跑、一直花钱，直到有人发现。
- **把工具输出当指令。** agent 读到的网页或文件只是数据。只有用户自己的指令才算授权行动。
- **只审查最终答案。** agent 可能在某一步失败后仍然报告成功。要读整条轨迹，不只是最后一条消息。
- **以为单步准确率能直接沿用。** 每步 99%、各步错误独立时，70 步的运行也只有大约一半能成功。
- **让有后果的动作无人值守。** 发送、删除、付款都应该等人批准。

{{faq}}

## 边做边学

下面这些免费课程从零构建两边的内容：

1. [Generative Models: Taxonomy and History](/learn/generative-ai/generative-models-taxonomy-history)：生成式模型的五大家族，以及各自的取舍。
2. [The Agent Loop: Observe, Think, Act](/learn/agent-engineering/the-agent-loop)：上面那个循环，带工具注册表和 trace，纯标准库 Python 实现。
3. [Tool Use and Function Calling](/learn/agent-engineering/tool-use-and-function-calling)：模型如何请求工具并拿回结果。
4. [Anthropic's Workflow Patterns: Simple Over Complex](/learn/agent-engineering/anthropic-workflow-patterns)：什么时候固定 workflow 胜过 agent。
5. [The Shift from Chatbots to Long-Horizon Agents](/learn/autonomous-systems/long-horizon-agents)：运行从几秒变成几小时后，什么会变。
