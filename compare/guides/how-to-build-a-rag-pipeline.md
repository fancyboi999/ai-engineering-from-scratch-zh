---
slug: how-to-build-a-rag-pipeline
type: guide
group: retrieval
title: "如何用 Python 从零搭建 RAG 流水线"
description: "用 Python 搭一条小型检索增强生成流水线：检索退款政策，引用正确的句子，再测试资料里没有答案时会发生什么。"
updated: 2026-12-12
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/05-nlp-foundations-to-advanced/14-information-retrieval-search
  - phases/19-capstone-projects/69-end-to-end-rag-system
sources:
  - https://arxiv.org/abs/2005.11401
faq:
  - q: "做 RAG 一定需要向量数据库吗？"
    a: "不必。你需要的是找到证据的办法。只有几段文字时，直接在内存中扫描就行。实测延迟、过滤需求或资料规模有要求时，再引入索引。"
  - q: "RAG 会拿我的文档训练语言模型吗？"
    a: "这里的流水线在每次提问时把文本传给模型，不改变模型权重。政策变动时，更新索引里的段落，再核对答案。"
  - q: "给出引用就能保证答案正确吗？"
    a: "引用只能指明出处。还要检查原文能否支持具体结论、是否适用于这位客户、是否仍然有效。年付条款的引用可能完全真实，却给了月付客户错误的截止时间。"
---

客户问多久以内能申请退款。手册上一段写着 14 天，下一段写着 30 天。先让程序告诉你，它到底选中了哪一段。

## 1. 建索引前先写下答案

检索增强生成（RAG）在收到问题时查找证据，再交给生成器。先挑一个能手动核对的答案。对于月付订阅，答案必须写明 **14 天**，并指向月付条款。

给每个段落分配稳定的 ID。两段文字标题相同时，靠 ID 就能知道答案用的是哪一段。把套餐名和退款期限放在同一行。

## 2. 检索段落并生成带引用的答案

把下面的代码存为 `refunds.py`，运行 `python3 refunds.py`。检索器统计共同词的数量。这里先用小模板代替语言模型，这样不用 API 密钥也能核对答案和出处。

```python
import re

policies = {
    "annual": "Annual plans allow refunds within 30 days.",
    "monthly": "Monthly plans allow refunds within 14 days.",
    "export": "Data exports expire after 7 days.",
}

def words(text):
    return set(re.findall(r"[a-z]+", text.lower()))

def retrieve(question):
    query = words(question)
    scores = {key: len(query & words(text))
              for key, text in policies.items()}
    best = max(scores.values(), default=0)
    hits = [key for key, score in scores.items() if score == best]
    return hits[0] if best and len(hits) == 1 else None

def generate(key, passage):
    match = re.search(r"refunds within (\d+) days", passage)
    if not match:
        return "I need more information."
    return f"You have {match[1]} days to request a refund. [{key}]"

def answer(question):
    key = retrieve(question)
    if key is None:
        return "I need more information."
    return generate(key, policies[key])

print(answer("When do monthly plans allow refunds?"))
print(answer("When do plans allow refunds?"))
print(answer("Can I pay by cheque?"))
```

```text
You have 14 days to request a refund. [monthly]
I need more information.
I need more information.
```

第二个问题出现平分，应该追问客户买的是哪种套餐。第三个问题没有匹配词，应该请对方提供其他资料。虽然小程序打印的回复一样，但两次停止作答的原因不同。

## 3. 试着让第一版出错

试试 `Can I pause monthly plans?`（月付套餐能暂停吗？）。月付条款凭两个词胜出，却答非所问。匹配结果唯一，只说明这一段得分最高，不能证明里面有答案。

把这个问题留作回归测试。这个小应用可以先检查问题是否属于退款等受支持的意图，再决定是否作答。面对更广泛的问题，还需要检查每条结论是否有证据。

## 4. 把同一份证据交给语言模型

保留 `retrieve`，把问题连同 ID 和段落传给 `generate`。将模板换成模型调用，使用下面的输入。这是第一个用例的完整 prompt，也可以直接放进聊天窗口试试。

```text
Answer the question using only the passage below.
If the passage leaves the question open, say "Insufficient evidence".
Quote the sentence that supports your answer and give its ID.

Passage [monthly]: Monthly plans allow refunds within 14 days.
Question: When do monthly plans allow refunds?
```

只把问题换成能否暂停套餐。此时有用的回答应当指出证据不足。用代码拒绝捏造的 ID，核对引文是否出现在原文中。再抽查一部分答案，找出引文真实、结论却与引文无关的情况。

[RAG 课程](/learn/llm-engineering/rag)约需 90 分钟，讲解如何把检索接到生成环节。调整实现时，把上面的输入和输出留作固定测试样例。

## 5. 改一条事实

把月付条款里的 14 改成 10，重新问第一个问题。月付答案应该改变，年付答案仍应是 30。若应用还在回答 14，先检查检索到的文本和缓存的答案，再改 prompt。

如果两个套餐混在同一段，[按条款边界切分文档](/how-to/chunk-documents-for-rag)。如果已经拿到正确段落却仍然答错，就[分别给检索和生成打分](/how-to/evaluate-rag)。

{{faq}}
