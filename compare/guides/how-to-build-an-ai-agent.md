---
slug: how-to-build-an-ai-agent
type: guide
title: "用 Python 从零构建 AI Agent"
description: "分 10 步构建 AI agent：循环、工具、真实模型、记忆、安全、评测和 harness。每一步都标明对应的免费课程及其用时。"
phrase: "how to build an ai agent"
searches: 3600
difficulty: 36
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-21"
updated: 2026-12-04
lessons:
  - phases/14-agent-engineering/12-anthropic-workflow-patterns
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/13-tools-and-protocols/01-the-tool-interface
  - phases/13-tools-and-protocols/05-tool-schema-design
  - phases/14-agent-engineering/06-tool-use-and-function-calling
  - phases/13-tools-and-protocols/02-function-calling-deep-dive
  - phases/14-agent-engineering/07-memory-virtual-context-memgpt
  - phases/14-agent-engineering/26-failure-modes-agentic
  - phases/14-agent-engineering/27-prompt-injection-defense
  - phases/14-agent-engineering/30-eval-driven-agent-development
  - phases/14-agent-engineering/23-otel-genai-conventions
  - phases/14-agent-engineering/38-verification-gates
  - phases/19-capstone-projects/20-agent-harness-loop-contract
  - phases/19-capstone-projects/29-end-to-end-coding-task-demo
  - phases/14-agent-engineering/28-orchestration-patterns
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/14-agent-engineering/13-langgraph-stateful-graphs
sources: []
faq:
  - q: "用一句话说，AI agent 是什么？"
    a: "AI agent 是一个让语言模型在循环里运行的程序：模型选一个工具来调用，程序执行并把结果返回，如此往复，直到模型给出最终答案或预算用完。其余一切都是围绕这个循环搭的脚手架。"
  - q: "构建 AI agent 需要框架吗？"
    a: "不需要。核心循环只有十来行 Python，不依赖任何库，本页的代码就是证明。框架提供的是循环之外的东西，比如检查点、tracing 和角色模板。先手写一遍循环，你才知道框架替你做了什么。"
  - q: "构建 AI agent 该用什么语言？"
    a: "Python 最常用，本指南也用它，因为模型 SDK 和示例最丰富。TypeScript 同样可行，链接的几节课里有同时提供两种语言的。循环本身与语言无关：一个消息列表、一张工具表，加一个带上限的 for 循环。"
  - q: "构建 AI agent 要多久？"
    a: "本页的最小 agent 几分钟就能跑起来并修改。十个步骤里提到的十四节课，按各自标注的时长合计约 15 小时，即 910 分钟。生产级 agent 耗时更长，主要花在评测、安全和运维上，而不是循环本身。"
  - q: "构建 agent 最难的是什么？"
    a: "多步之间的可靠性。错误会累积：模型每步答对的概率是 99% 且各步独立时，70 步的任务也只有大约一半的概率全程正确。功夫花在工具设计、把工具输出当作不可信数据、衡量完整运行，以及不让 agent 自己宣布工作完成。"
---

构建 AI agent 的做法是：写一个循环，把对话发给语言模型，执行模型请求的工具，追加结果，一直重复到模型给出答案或达到轮数上限。然后依次加上：描述清晰的工具、真实模型、记忆、安全检查、评测和 harness。

下面每一步都标明了讲解它的免费课程。本指南由 AI Engineering from Scratch 的维护者撰写，文中链接的课程出自同一套课程。用时是各课程自己标注的估计值，本指南没有另加。

## 一个文件里的完整 agent

这段代码只用 Python 标准库，可离线运行。模型是写死脚本的替身，让你在花钱调 API 之前先看到循环跑起来。

```python
import ast
import json
import operator

NOTES = {"q3-revenue": "Q3 revenue was 1200 thousand dollars.", "q2-revenue": "Q2 revenue was 1000 thousand dollars."}
OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def read_note(name):
    return NOTES[name]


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


def calculator(expression):
    if len(expression) > 100:
        raise ValueError("expression is too long")
    return str(evaluate(ast.parse(expression, mode="eval").body))


TOOLS = {
    "read_note": {"run": read_note, "description": "Read a note by name", "parameters": {"name": "string"}},
    "calculator": {"run": calculator, "description": "Evaluate arithmetic", "parameters": {"expression": "string"}},
}


def scripted_model(messages):
    step = sum(1 for message in messages if message["role"] == "tool")
    plan = [
        {"tool": "read_note", "arguments": {"name": "q3-revenue"}},
        {"tool": "read_note", "arguments": {"name": "q2"}},
        {"tool": "read_note", "arguments": {"name": "q2-revenue"}},
        {"tool": "calculator", "arguments": {"expression": "(1200 - 1000) / 1000 * 100"}},
    ]
    if step < len(plan):
        return plan[step]
    return {"final": f"Revenue grew {messages[-1]['content']}% from Q2 to Q3."}


def run_agent(goal, model, max_turns=8):
    messages = [{"role": "user", "content": goal}]
    for turn in range(max_turns):
        reply = model(messages)
        if "final" in reply:
            return reply["final"], messages
        messages.append({"role": "assistant", "content": json.dumps(reply)})
        try:
            result = TOOLS[reply["tool"]]["run"](**reply["arguments"])
        except Exception as error:
            result = f"error: {type(error).__name__}: {error}"
        messages.append({"role": "tool", "content": result})
    return "stopped: turn budget used up", messages


answer, trace = run_agent("How much did revenue grow from Q2 to Q3?", scripted_model)
for message in trace:
    print(f"{message['role']:>9}: {message['content']}")
print(f"    final: {answer}")
```

```text
     user: How much did revenue grow from Q2 to Q3?
assistant: {"tool": "read_note", "arguments": {"name": "q3-revenue"}}
     tool: Q3 revenue was 1200 thousand dollars.
assistant: {"tool": "read_note", "arguments": {"name": "q2"}}
     tool: error: KeyError: 'q2'
assistant: {"tool": "read_note", "arguments": {"name": "q2-revenue"}}
     tool: Q2 revenue was 1000 thousand dollars.
assistant: {"tool": "calculator", "arguments": {"expression": "(1200 - 1000) / 1000 * 100"}}
     tool: 20.0
    final: Revenue grew 20.0% from Q2 to Q3.
```

注意 trace 的第五行。第二次工具调用失败了，失败信息作为 observation 回到模型手里，程序没有崩溃。agent 能自我恢复，靠的就是这一个 `try` 块。

计算器自己解析算术表达式，从不调用 `eval`：它只接受数字、`+ - * /` 和括号，拒绝 `**`，表达式最长 100 个字符，数字超过 `1e12` 就停止。

要把它变成真正的 agent，把 `scripted_model` 换成一个函数：把 `messages` 和工具描述发给模型 API，再返回模型选中的工具调用。`run_agent` 不用改。

## 步骤

1. **先确认你真需要 agent。** 步骤能提前列出的话，写 workflow：一条固定的模型调用链。只有下一步取决于上一步返回时，才用 agent。课程：[Anthropic's Workflow Patterns: Simple Over Complex](/learn/agent-engineering/anthropic-workflow-patterns)（约 60 分钟）。

2. **写循环。** 五个部分：不断增长的消息列表、工具注册表、停止条件、轮数预算，以及一个格式化器，把每个工具结果（包括错误）变成模型能读的文本。课程：[The Agent Loop: Observe, Think, Act](/learn/agent-engineering/the-agent-loop)（约 60 分钟）。

3. **设计工具。** 每个工具要有清晰的名字、说明何时使用的描述和带类型的参数。把工具分成只读的，和有后果的（会改变状态、花钱或接触用户数据，需要加关卡）。只读标签不足以让你随便调用：读取也可能暴露私有记录，或把查询文本发到外部系统，所以要先检查授权和数据去向。课程：[The Tool Interface](/learn/tools-and-protocols/the-tool-interface)（约 45 分钟）、[Tool Schema Design](/learn/tools-and-protocols/tool-schema-design)（约 45 分钟）和 [Tool Use and Function Calling](/learn/agent-engineering/tool-use-and-function-calling)（约 60 分钟）。

4. **接入真实模型。** 各家提供商的循环相同，但字段名不同，工具调用与结果的匹配方式也不同。把差异学一次，agent 就不会绑死在某一家上。课程：[Function Calling Deep Dive: OpenAI, Anthropic, Gemini](/learn/tools-and-protocols/function-calling-deep-dive)（约 75 分钟）。

5. **加入记忆。** 上下文窗口有限，长任务却没有上限。让工作上下文保持精简，把较早的内容换入换出外部存储。课程：[Agent Memory: Virtual Context and Memory Paging](/learn/agent-engineering/memory-virtual-context-memgpt)（约 75 分钟）。

6. **为故障和攻击做准备。** agent 会编造动作、偏离目标、让一个错误连锁成许多错误，还会滥用工具。agent 检索到的文本也可能带着别人埋下的指令，所以要把所有检索内容当作不可信数据。课程：[Failure Modes: Why Agents Break](/learn/agent-engineering/failure-modes-agentic)（约 60 分钟）和 [Prompt Injection and the PVE Defense](/learn/agent-engineering/prompt-injection-defense)（约 75 分钟）。

7. **评测并记录 trace。** 调优之前，先写一小组结果已知的任务，每次改动后重跑。把每次模型调用和工具调用都记成 trace，才能找到运行出错的那一步。课程：[Eval-Driven Agent Development](/learn/agent-engineering/eval-driven-agent-development)（约 60 分钟）和 [OpenTelemetry GenAI Semantic Conventions](/learn/agent-engineering/otel-genai-conventions)（约 60 分钟）。

8. **加验证关卡。** 是否完成不由 agent 自己说了算，由独立的检查来定，比如测试通过、规则报告无问题。课程：[Verification Gates](/learn/agent-engineering/verification-gates)（约 55 分钟）。

9. **套上 harness。** 把循环改成状态机：有命名的状态、每次工具调用前后的 hook，以及轮数、工具调用次数和墙钟时间的预算。之后换模型或换策略只是一次注册调用，不用重写。课程：[Agent Harness Loop Contract](/learn/capstone-projects/agent-harness-loop-contract)（约 90 分钟）。

10. **在真实任务上运行。** 把 harness、沙箱、关卡、评测集和 trace 组合起来，让 agent 修复一个多文件项目里的小 bug。课程：[End-to-End Coding Agent on the Harness](/learn/capstone-projects/end-to-end-coding-task-demo)（约 90 分钟）。

以上十四节课标注的时长合计 910 分钟，约 15 小时。第 1 到 4 步得到一个能跑的 agent，第 5 到 10 步让它变得可信。

## 常见错误

- **一上来就用框架。** 你分不清哪些问题是自己的、哪些是框架的。先写循环。
- **没有轮数预算。** 没有上限的循环会一直跑、一直计费，直到有人发现。
- **遇到工具错误就崩溃。** 把错误作为 observation 返回给模型。它常常能自己修正调用。
- **工具描述含糊。** 模型靠读名字和描述来选工具。描述含糊，就会表现为调用错误。
- **工具太多。** 每条描述都占上下文，也多一种选错的可能。先只放任务需要的那几个。
- **听从检索到的文本。** 网页或文件是数据。只有用户的指令才是指令。
- **凭一次漂亮的 demo 下结论。** 去跑评测集。错误会逐步累积的系统，一次成功说明不了什么。
- **让 agent 给自己打分。** "完成"应该来自模型之外的检查。

{{faq}}

## 接下来读什么

- 编排多个 agent，见 [Orchestration Patterns: Supervisor, Swarm, Hierarchical](/learn/agent-engineering/orchestration-patterns)。
- 通过标准协议给 agent 提供工具，见 [Building an MCP Server](/learn/tools-and-protocols/building-an-mcp-server)。
- 循环弄清楚后，想比较基于图的框架，见 [Stateful Graph Orchestration](/learn/agent-engineering/langgraph-stateful-graphs)。
