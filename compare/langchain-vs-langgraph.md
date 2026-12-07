---
slug: langchain-vs-langgraph
type: comparison
title: "LangChain vs LangGraph：2026 年该用哪个"
description: "LangChain 是 agent 框架，LangGraph 是它底下的运行时。对比表、各自适用场景、可运行代码和常见错误。"
phrase: "langchain vs langgraph"
searches: 3600
difficulty: 12
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-17"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/16-langgraph-state-machines
  - phases/14-agent-engineering/13-langgraph-stateful-graphs
  - phases/11-llm-engineering/17-agent-framework-tradeoffs
  - phases/14-agent-engineering/01-the-agent-loop
sources:
  - https://docs.langchain.com/oss/python/concepts/products
  - https://docs.langchain.com/oss/python/langchain/overview
  - https://docs.langchain.com/oss/python/langchain/agents
  - https://docs.langchain.com/oss/python/langchain/install
  - https://docs.langchain.com/oss/python/langgraph/overview
  - https://docs.langchain.com/oss/python/langgraph/graph-api
  - https://docs.langchain.com/oss/python/langgraph/persistence
  - https://docs.langchain.com/oss/python/langgraph/interrupts
faq:
  - q: "LangGraph 会取代 LangChain 吗？"
    a: "不会。它们处在不同层级，作为独立的包发布。LangChain 文档把 LangChain 定位为 agent 框架，把 LangGraph 定位为编排运行时，并明确说 LangChain 的 agent 构建在 LangGraph 之上。用 create_agent，说明你底层已经在跑一张 LangGraph 图。"
  - q: "不用 LangChain，能单独用 LangGraph 吗？"
    a: "可以。LangGraph 概览说，它的示例常用 LangChain 做模型和工具集成，但 LangGraph 并不依赖 LangChain。节点就是一个接收 state、返回更新的普通 Python 函数，所以你可以在里面调用任何模型 SDK，甚至完全不调用模型。"
  - q: "初学者该从 LangChain 还是 LangGraph 开始？"
    a: "先写朴素的 agent 循环，再用 LangChain 的 create_agent，最后学 LangGraph。循环展示了任何 agent 都在做什么；create_agent 用几行代码给你带工具和 middleware 的同一个循环。当你需要自己画出控制流、做 checkpoint，或者让流程停下来等人时，再转向 LangGraph。"
  - q: "LangChain agent 和 LangGraph 图有什么区别？"
    a: "LangChain agent 是现成的循环：模型不断调用工具直到任务完成，行为由 prompt、工具和 middleware 决定。LangGraph 图是你自己定义的结构：带类型的 state、更新它的节点，以及选择下一个节点的边。agent 只是图的一种形态，LangGraph 让你构建其他形态。"
  - q: "LangGraph 里一定要用 checkpointer 吗？"
    a: "凡是需要经受暂停或崩溃的流程，都需要。中断、失败后恢复、对话连续性和时间回溯，都依赖以 thread ID 为键的 checkpoint。内存版 saver 在重启后会丢掉一切，实际工作请使用 Postgres 或 SQLite 这类有数据库支撑的 checkpointer。"
---

需要快速得到一个能调用工具的 agent，而且标准循环够用时，用 LangChain 的 `create_agent`。需要自己控制每一步时，用 LangGraph：显式的 state、分支、checkpoint、失败后恢复，或者暂停等待人工批准。它们是上下层关系，不是对手：LangChain 的 agent 跑在 LangGraph 上。

同一份文档还描述了第三层 Deep Agents，这是构建在 LangGraph 之上的 agent harness，带规划、子 agent 和文件工具。本文不涉及它。

## LangChain vs LangGraph 速览

| | LangChain | LangGraph |
|---|---|---|
| 文档中的称呼 | Agent 框架 | 底层编排框架和运行时 |
| 主要入口 | `create_agent(model, tools, system_prompt)` | `StateGraph(State)`，然后 `add_node`、`add_edge`、`compile` |
| 谁决定控制流 | 内置循环：模型调用工具，直到不再调用 | 你：节点、静态边和条件边 |
| State | `AgentState`，一个带类型的 dict，包含 messages 和自定义字段 | 你自己定义的 state 类型，每个字段有一个 reducer |
| 定制方式 | middleware 钩子，如 `before_model` 和 `after_model` | 任何 Python 函数都能作节点，任何路由函数都能作边 |
| 持久化 | 向 `create_agent` 传入 checkpointer | 编译图时传入 checkpointer；要长期记忆，再加 store |
| 人工介入 | Human-in-the-loop middleware | 节点内调用 `interrupt()`，用 `Command(resume=...)` 恢复 |
| 模型与工具集成 | 有：跨供应商的统一接口，放在各自独立的 provider 包里 | 自身没有；自带 LangChain 或任何 SDK |
| 相互关系 | 构建在 LangGraph 之上 | 可独立使用，不依赖 LangChain |
| 安装 | `pip install -U langchain` | `pip install -U langgraph` |

表中每一行都来自本页 sources 里列出的 LangChain 与 LangGraph 文档，2026-12-04 查阅。第一个代码示例里的模型名，是当天文档示例所用的那个。

## 如何选择

### 选 LangChain 的情况

- 任务就是“模型循环调用工具直到完成”，没有更特别的要求。
- 你想切换模型供应商而不重写调用处。LangChain 为各供应商的聊天模型提供统一接口。
- 你在为团队统一 agent 的构建方式，希望每个人用同一套 harness、同一种配置方法。
- 你需要的定制行为（护栏、重试、路由、工具策略）可以放进围绕循环的 middleware。

### 选 LangGraph 的情况

- 一次运行里既有手写的确定性步骤，也有模型驱动的步骤，你需要规定它们何时执行。
- 运行时间很长。一个 40 步的运行在第 38 步失败，应该从第 38 步恢复，而不是重来。
- 某个动作发生前必须有人批准，运行得等着，可能要等好几天。
- 你需要可以命名、测试和重放的分支。在 LangGraph 里，路由是一个带具名分支的 Python 函数，checkpoint 会记录走了哪条分支。
- 你想要并行扇出，并用 reducer 合并结果。

### 两者都用的情况

这是最常见的情况。用 LangGraph 搭图，在节点内部用 LangChain 做模型和工具集成。或者先用 `create_agent`，只在标准循环表达不了的那部分工作流上，才改成手搭的图。

## 代码：两边各一个例子

LangChain 的例子取自 LangChain 概览。需要 `pip install -U langchain "langchain[anthropic]"`，以及环境里的 Anthropic API key。

```python
from langchain.agents import create_agent


def get_weather(city: str) -> str:
    """Get weather for a given city."""
    return f"It's always sunny in {city}!"


agent = create_agent(
    model="claude-sonnet-4-6",
    tools=[get_weather],
    system_prompt="You are a helpful assistant",
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "What's the weather in San Francisco?"}]}
)
print(result["messages"][-1].content_blocks)
```

LangGraph：一张两节点的图，带条件边和 checkpointer。“模型”只是一个普通函数，所以 `pip install -U langgraph` 之后就能运行，不需要 API key。

```python
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from typing_extensions import TypedDict


class State(TypedDict):
    text: str
    route: str
    reply: str


def classify(state: State) -> dict:
    route = "refund" if "refund" in state["text"].lower() else "other"
    return {"route": route}


def refund(state: State) -> dict:
    return {"reply": "Refund request logged."}


def other(state: State) -> dict:
    return {"reply": "Sent to the general queue."}


builder = StateGraph(State)
builder.add_node("classify", classify)
builder.add_node("refund", refund)
builder.add_node("other", other)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", lambda s: s["route"], {"refund": "refund", "other": "other"})
builder.add_edge("refund", END)
builder.add_edge("other", END)
graph = builder.compile(checkpointer=InMemorySaver())

config = {"configurable": {"thread_id": "ticket-1"}}
print(graph.invoke({"text": "I want a refund", "route": "", "reply": ""}, config)["reply"])
print(len(list(graph.get_state_history(config))), "checkpoints saved")
```

在 langgraph 1.2.25 上的输出（checkpoint 数量可能随版本变化）：

```text
Refund request logged.
4 checkpoints saved
```

课程用标准库 Python 构建了同样的图运行时（节点、条件边、每个节点后做 checkpoint、暂停与恢复），这样 `compile` 和 checkpointer 做的每一件事你都能逐行读到。它就是 Stateful Graph Orchestration 这一课里的 `code/main.py`。

## 常见错误

- **新旧名称混用。** 较旧的教程，以及下面链接的两节课，用的是 `create_react_agent`、`MemorySaver` 和 `interrupt_before=[...]`。在 2026-12-04 查阅的文档里，agent 入口是 `langchain.agents.create_agent`，saver 写作 `InMemorySaver`，暂停是节点内的一次 `interrupt()` 调用。
- **当成二选一。** `create_agent` 返回的东西跑在 LangGraph 上。选了 LangChain，不妨碍之后再用 LangGraph。
- **发布没有 checkpointer 的图。** 没有 checkpointer，就没有恢复、没有中断，也没有时间回溯。设计图的时候就要决定 checkpointer。
- **在生产里继续用内存 saver。** 文档说 `InMemorySaver` 把 checkpoint 存在 RAM 里，进程重启后就丢了。
- **列表字段忘了写 reducer。** 默认行为是覆盖。消息列表需要 `add_messages` 这样的追加型 reducer，否则后一次更新会替换掉之前的消息。
- **副作用发生之后才暂停。** 审批步骤要放在发送邮件或发起退款的节点之前，这样被拒绝时才能取消。
- **每条边都做成条件边。** 每次跳转都是分支的图很难推理。优先用基本线性的链，加少数几个具名分支。
- **节点不可重复执行。** 恢复时，被中断的节点会从第一行重新开始，所以 `interrupt()` 调用之前的代码会再跑一遍。把随机种子、时钟读数和外部 API 的结果存进 state。给退款这类外部动作加一个幂等键，这样重复调用不会退两次款。

{{faq}}

## 边做边学

这些免费课程先手写每一个部件，再使用库：

1. [The Agent Loop: Observe, Think, Act](/learn/agent-engineering/the-agent-loop)：`create_agent` 所封装的那个循环。
2. [Agent State Machines: Graphs, Nodes, Checkpoints](/learn/llm-engineering/langgraph-state-machines)：同一个循环，写成带中断和时间回溯的显式 LangGraph 图。
3. [Stateful Graph Orchestration: Durable Execution and Checkpoints](/learn/agent-engineering/langgraph-stateful-graphs)：用标准库 Python 写的带 checkpoint 与恢复的状态图。
4. [Agent Framework Tradeoffs: Graph, Role, and Actor Orchestration](/learn/llm-engineering/agent-framework-tradeoffs)：按“谁来决定分支”来选择编排风格。
