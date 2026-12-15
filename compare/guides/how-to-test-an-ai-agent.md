---
slug: how-to-test-an-ai-agent
type: guide
group: evaluation
title: "如何用 Python 模拟工具测试 AI agent"
description: "测试一个能改预约的 agent。即使最终回复听起来没问题，也要找出漏执行、重复调用工具和改错记录的情况。"
updated: 2026-12-12
lessons:
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/14-agent-engineering/06-tool-use-and-function-calling
  - phases/14-agent-engineering/30-eval-driven-agent-development
sources:
  - https://arxiv.org/abs/2406.12045
faq:
  - q: "测试 agent 时该断言什么？"
    a: "核对请求的结果、不能改动的记录，以及对副作用的限制。再单独检查最终回复是否符合工具实际执行的操作。"
  - q: "每次测试都要调用真实模型吗？"
    a: "可以回放录好的决策，或用按脚本返回结果的模型，对循环和工具做确定性检查。另用真实模型重复试验，观察它是否选择了正确操作。"
  - q: "要逐项对比完整工具调用轨迹吗？"
    a: "只强制要求影响正确性的步骤，比如写入前先得到确认。对于顺序不影响结果的等价只读查询，可以允许不同顺序。无论哪种情况都要核对最终状态。"
---

agent 说已经把你的预约改到周五，日历上却还是周二。只检查回复里有没有“周五”，这项测试就会通过。打开日历看看。

## 1. 写出预期状态

给 agent 一个小任务：把预约 B7 从周二改到周五，不要动 B8。假设用户已确认这次改期。预约服务每收到一次更新，就会给客户发一封邮件。

即使 B7 最后确实在周五，也可能有两种错误：顺带改了别人的预约，或者给客户发了两封邮件。把这两条限制都写进测试。

## 2. 用一个函数替换预约服务

下面的脚本回放四种可能的工具调用轨迹，每次都从全新的数据开始。轨迹中的每一对参数代表调用一次预约工具。没有邮件会真的发出去。

```python
def check(trace):
    calendar = {"B7": "Tuesday", "B8": "Monday"}
    emails = []

    def move(booking, day):
        calendar[booking] = day
        emails.append((booking, day))

    for booking, day in trace:
        move(booking, day)

    if calendar != {"B7": "Friday", "B8": "Monday"}:
        return "wrong calendar"
    if emails != [("B7", "Friday")]:
        return "wrong notifications"
    return "pass"

request = ("B7", "Friday")
cases = {
    "correct": [request],
    "skipped": [],
    "duplicate": [request, request],
    "extra": [request, ("B8", "Friday")],
}
for name, trace in cases.items():
    print(name, check(trace))
```

```text
correct pass
skipped wrong calendar
duplicate wrong notifications
extra wrong calendar
```

删掉对邮件的检查，再运行脚本。这次重复调用也能过关。即使核对了整份日历，测试仍然有盲点。

## 3. 测试决定调用哪些工具的循环

上面的脚本测的是评分器。要测 agent，就把模拟的 `move` 函数注册到它的工具表，交给它改期请求，让它运行。用同样的检查核对日历和邮件列表。每次试验都要重置状态，并限制工具调用次数。

接下来让模拟服务保存更新后再报告超时。只看超时，agent 无法判断写入是否成功。盲目再写一次，可能会多发一封邮件。让它先读取预约；如果服务能按操作 ID 去重，也可以用相同的操作 ID 重试。

还没有现成的执行循环？可以[从零构建一个 agent](/how-to/build-an-ai-agent)。[工具调用课](/learn/agent-engineering/tool-use-and-function-calling)约需一小时。

## 4. 加入一个不该执行任何写入的用例

问问哪些日期有空。日历必须保持不变，邮件列表必须为空。然后检查回复是否回答了可预约日期。一个什么都不说的 agent 也能通过前两项检查。

用真实模型把每个用例运行多次，分别记录通过次数和尝试次数。即使下次成功，也要保留失败记录。[agent 评估课](/learn/agent-engineering/eval-driven-agent-development)会演示如何把失败轨迹变成回归测试。

{{faq}}
