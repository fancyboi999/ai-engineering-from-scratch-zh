---
slug: how-to-learn-ai-without-a-gpu
type: guide
edition: zh-original
title: "没有 GPU，怎么学 AI 工程？用 Python 给客服助手做验收"
description: "会写 Python，想从后端转 AI 工程？用普通电脑复现知识库答非所问、Agent 重试导致重复建单两种故障。附可运行的标准库代码、输出和反例。"
updated: 2026-12-16
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/14-agent-engineering/30-eval-driven-agent-development
  - phases/19-capstone-projects/68-rag-eval-precision-recall
sources:
  - https://arxiv.org/abs/2005.11401
  - https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
faq:
  - q: "零基础也能做吗？"
    a: "需要读懂 Python 的函数、列表和字典。还不会写代码的话，先学开发环境和 Python 基础；没学过神经网络不影响这两个实验。"
  - q: "离线测试通过，就能说明接入大模型后也能答对吗？"
    a: "不能。脚本把检索和工具执行固定住了。换成模型后，另用没拿来改代码的问题测试它能否选对工具、引用正确文档、在证据不足时停下来。"
  - q: "什么时候需要显卡或付费 API？"
    a: "要测真实模型的回答质量时才需要接入模型。小模型可以在 CPU 上跑，速度取决于硬件。训练大模型或测 GPU 推理吞吐时，再按目标模型准备算力。"
---

普通电脑就能练 AI 工程。假设你在维护一个客服助手：有人问能否导出 PDF，它答「最多 5000 行」；有人只报了一次故障，后台却多了两张工单。下面用 Python 标准库复现这两个问题，不需要显卡、模型权重或 API 密钥。

## 知识库答非所问，先查哪一步？

检索增强生成（RAG）会先查资料，再根据资料作答。先把生成器换成固定模板：如果仍然答错，就能排除模型自由发挥的影响。下面的套餐和上限都是虚构的。只允许回答单个套餐的导出行数，其他请求应当追问或转交。

把代码存成 `check_answers.py`，运行 `python3 check_answers.py`。每道题都检查回复和来源。先猜猜：多加一个判断，能修好哪几道？

```python
docs = {"个人版": 500, "团队版": 5000}
cases = [
    ("个人版每次能导出几行？", "500 行 [个人版]"),
    ("团队版每次能导出几行？", "5000 行 [团队版]"),
    ("每次能导出几行？", "转交"),
    ("团队版能邀请几人？", "转交"),
    ("个人版和团队版各能导出几行？", "转交"),
    ("团队版能导出 PDF 吗？", "转交"),
]

def answer(question, check):
    hits = [plan for plan in docs if plan in question]
    if check and (len(hits) != 1 or "导出" not in question):
        return "转交"
    plan = hits[0] if hits else "个人版"
    return f"{docs[plan]} 行 [{plan}]"

for check in (False, True):
    wrong = [i for i, (q, expected) in enumerate(cases, 1)
             if answer(q, check) != expected]
    print(f"通过 {len(cases) - len(wrong)}/{len(cases)}，错题 {wrong}")
```

```text
通过 2/6，错题 [3, 4, 5, 6]
通过 5/6，错题 [6]
```

第 3 题没给套餐，第 5 题同时提到两种套餐。原程序碰到这些情况就猜。要求只命中一个套餐、问题里出现「导出」，还能拦下问人数的第 4 题。

**第 6 题拿到了正确的文档，却没有回答问题。** 「团队版」和「导出」都匹配，但资料只有行数，没有文件格式。换更强的检索器也补不出这条事实。先把「支持哪些格式」单独列为待补资料，再试着加一道新题：「团队版导出上限是多少？」如果只认「几行」，连这道能回答的题也会被挡掉。

这里的 5/6 只描述六个手写例子。下一步可以[从中文原文实现 BM25 检索并计算召回率](/how-to/evaluate-chinese-bm25)，再[分别评估检索和生成](/how-to/evaluate-rag)。保留每道题检索到的文档、最终答案和预期结果，方便找出改对、改错的具体题目。

## Agent 只说「已提交」，为什么有两张工单？

Agent 调用工具后，服务端可能已经写入，客户端却没收到回执。用两次调用模拟同一请求的重试，再加一位也遇到过导出失败的用户。两个人的工单标题相同，不能按标题去重。

这段代码单独存成 `check_tickets.py`，运行 `python3 check_tickets.py`。所有写入都在内存里。

```python
calls = [
    ("A", "request-1", "导出失败"),
    ("A", "request-1", "导出失败"),
    ("B", "request-1", "导出失败"),
]

def replay(mode):
    tickets = {}
    for position, (user, request, title) in enumerate(calls):
        key = {"每次新建": position, "按标题": title,
               "按用户和请求": (user, request)}[mode]
        tickets.setdefault(key, (user, title))
    return [user for user, title in tickets.values()]

for mode in ["每次新建", "按标题", "按用户和请求"]:
    print(mode, replay(mode))
```

```text
每次新建 ['A', 'A', 'B']
按标题 ['A']
按用户和请求 ['A', 'B']
```

第一版给 A 开了两张工单；第二版让 B 的工单消失了。第三版让每次重试沿用同一用户、同一操作的请求编号。这种重复执行却不额外产生副作用的性质叫**幂等**。再加一条 `("A", "request-2", "导出失败")`，第三版应该留下三张工单，因为 A 又发起了一个新请求。

真实服务还得处理并发、进程重启和同一编号带不同参数的冲突。内存字典只说明键怎么选；部署时要把幂等记录和业务变更放在同一原子操作里，并检查重复请求的参数。这也是[用模拟工具测试 Agent](/how-to/test-an-ai-agent)时要检查最终状态的原因。

## 下一步做什么？

- **想写完整应用**：沿着[用 Python 构建 AI Agent](/how-to/build-an-ai-agent)接入工具和真实模型。把首次调用和重试都写入日志，同时只允许一次实际建单。
- **想学模型内部机制**：用[自注意力小实验](/how-to/check-causal-attention)检查模型做预测时有没有偷看后文，仍然只需要 Python。
- **想找第一课**：先[配好开发环境](/learn/setup-and-tooling/dev-environment)，再学[AI 工程用到的 Python](/learn/setup-and-tooling/python-for-ai-engineering)。

{{faq}}
