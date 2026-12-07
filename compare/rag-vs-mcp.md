---
slug: rag-vs-mcp
type: comparison
title: "RAG 与 MCP：各自做什么，何时一起用"
description: "RAG 是把检索到的文本加进 prompt 的技术，MCP 是连接 AI 应用与工具、数据的协议。本文讲清两者如何配合，并附代码。"
phrase: "rag vs mcp"
searches: 880
difficulty: 6
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-12"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/10-mcp-resources-and-prompts
  - phases/13-tools-and-protocols/07-building-an-mcp-server
sources:
  - https://modelcontextprotocol.io/docs/getting-started/intro
  - https://modelcontextprotocol.io/docs/learn/architecture
faq:
  - q: "MCP 会取代 RAG 吗？"
    a: "不会。两者回答的是不同的问题。RAG 是一种技术：找到相关文本，放进 prompt。MCP 是一个协议：AI 应用发现并调用 server 上的工具、读取数据的标准方式。检索流水线可以作为搜索工具，通过 MCP 提供出去。"
  - q: "RAG 和 MCP 可以一起用吗？"
    a: "可以。把检索器放在 MCP server 后面做成一个工具，比如 search_docs，或者把单篇文档暴露为 resource。任何支持 MCP 的 host 都能使用你的知识库，由模型判断什么时候需要搜索，而不是每个请求都检索。"
  - q: "MCP 的 resource 就是 RAG 吗？"
    a: "不完全是。resource 是位于固定 URI 的内容，由 host、应用或用户选择去读取。RAG 是搜索这一步，判断哪些内容与问题相关。resource 给你可以取的东西，检索告诉你哪些值得取。"
  - q: "让 LLM 访问公司数据，哪种更好？"
    a: "如果是大批文档，答案藏在某个段落里，就建检索。如果是工单系统、数据库或日历这类实时系统，模型需要查询或修改数据，就通过 MCP 暴露工具。多数公司助手最后两者都需要。"
  - q: "MCP 需要向量数据库吗？"
    a: "不需要。MCP 不规定 server 如何找到数据。MCP server 后面的工具可以执行 SQL 查询、调用 API、读文件，或者搜索向量索引。向量数据库只是实现检索的一种常见方式，不属于协议的一部分。"
---

RAG 和 MCP 不是二选一的关系。RAG 是一种技术：检索文本并加进 prompt。MCP 是一个协议：AI 应用调用 server 上的工具、读取数据的标准方式。用 RAG 让答案有文档依据，用 MCP 把模型连到各个系统。检索器可以放在 MCP 工具后面。

## RAG 与 MCP 一览

| | RAG | MCP |
|---|---|---|
| 是什么 | 一种技术（检索增强生成） | 一个协议（Model Context Protocol） |
| 解决的问题 | 模型不了解你的文档 | 每个 AI 应用都要为每个系统写定制代码 |
| 传输的内容 | 文本块，进入 prompt | 客户端与 server 之间的 JSON-RPC 2.0 消息 |
| 给模型什么 | 可以阅读的知识 | 可以调用的 tool、可以读取的 resource、可以起步的 prompt |
| 能否执行动作 | 不能，只读 | 能，tool 可以创建、更新或删除 |
| 何时获取上下文 | 通常每个问题都获取，由你的流水线完成 | 在模型或 host 决定调用或读取时 |
| 需要搭建什么 | 分块、嵌入（embedding）、索引、检索器、prompt 模板 | 一个列出并执行 tool、resource 和 prompt 的 server |
| 谁能复用 | 集成它的那个应用 | 任何支持 MCP 的 host |
| 典型失败 | 没检索到正确段落 | 模型选错工具或参数 |
| 是否标准化 | 否，只是一种有众多实现的模式 | 是，有公开规范的开放标准 |

MCP 一列来自本页来源列出的 Model Context Protocol 文档，读取日期为 2026-12-04。它描述的是协议版本 2026-07-28，也就是下面代码里使用的版本字符串。

## 各自何时选用

### 选 RAG 的情形

- 答案存在于可以事先建立索引的文本里：手册、制度、wiki、代码库。
- 语料太大，没法整个贴进 prompt，每个问题只需要几个段落。
- 你需要展示答案的来源。
- 每个问题都应该触发检索，不由模型决定。

### 选 MCP 的情形

- 模型需要实时数据：某张工单的当前状态、数据库里的一行、今天的日历。
- 模型需要执行动作：创建工单、发送消息、运行查询。
- 你希望一套集成适用于多个 AI 应用，而不是每个应用各做一套。
- 多个团队的 agent 需要使用同样的内部系统，并在一处统一管控访问。

### 两者并用的情形

你既有文档，又有系统。常见的三种安排：

1. **把检索做成 MCP 工具。** server 暴露 `search_docs`，模型在问题需要时调用。这通常叫 agentic RAG。
2. **把文档做成 MCP resource。** 每篇文档有一个 URI，由 host 或用户挂载需要的那些。
3. **并排使用。** 应用始终从知识库检索，同时另外提供 MCP 工具去访问实时系统。

## 代码：每一边各一个例子

两段脚本都只用 Python 标准库。

RAG：找到最相关的文档，放进 prompt。这里用词语重叠代替嵌入（embedding）搜索。

```python
docs = {
    "refunds.md": "Refunds are issued within 14 days of purchase with a receipt.",
    "shipping.md": "Standard shipping takes 3 to 5 business days.",
    "hours.md": "Support is open Monday to Friday, 9am to 6pm.",
}


def words(text):
    return set(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def retrieve(question):
    return max(docs, key=lambda name: len(words(question) & words(docs[name])))


question = "How many days do refunds take?"
source = retrieve(question)
print(f"Context ({source}): {docs[source]}\nQuestion: {question}")
```

```text
Context (refunds.md): Refunds are issued within 14 days of purchase with a receipt.
Question: How many days do refunds take?
```

MCP：同一个检索器，现在通过 MCP 形态的消息作为工具提供。这只是在进程内演示请求和结果的草图，不是完整的 server。

```python
import json

docs = {
    "refunds.md": "Refunds are issued within 14 days of purchase with a receipt.",
    "shipping.md": "Standard shipping takes 3 to 5 business days.",
    "hours.md": "Support is open Monday to Friday, 9am to 6pm.",
}
META = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": {},
}


def words(text):
    return set(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def search_docs(query):
    name = max(docs, key=lambda doc: len(words(query) & words(docs[doc])))
    return f"{name}: {docs[name]}"


def server(request):
    params = request["params"]
    if request["method"] == "tools/call" and params["name"] == "search_docs":
        text = search_docs(params["arguments"]["query"])
        result = {"resultType": "complete", "content": [{"type": "text", "text": text}]}
        return {"jsonrpc": "2.0", "id": request["id"], "result": result}
    error = {"code": -32601, "message": "Method not found"}
    return {"jsonrpc": "2.0", "id": request["id"], "error": error}


request = {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {"name": "search_docs", "arguments": {"query": "How many days do refunds take?"}, "_meta": META},
}
print(json.dumps(server(request)["result"]["content"], indent=2))
```

```text
[
  {
    "type": "text",
    "text": "refunds.md: Refunds are issued within 14 days of purchase with a receipt."
  }
]
```

检索逻辑没有变，变的是接口：第一段脚本是一个程序内部的函数调用，第二段响应的是一条 `tools/call` 消息。它仍然只是消息形状的草图。要让外部的 MCP 客户端访问到它，得在 `server` 外面加上真实的 MCP server 和传输层。

## 常见错误

- **纠结该选哪一个。** 一个是技术，一个是协议。真正的问题是"我需要检索吗？"和"我需要一个访问工具和数据的标准接口吗？"
- **通过工具倾倒整篇文档。** 返回一份 50 页文件的 MCP 工具会把上下文塞满。应该返回相关段落，也就是在工具后面做检索。
- **以为 MCP 能提升检索质量。** 工具后面的搜索很差，协议只会稳定地把差结果送出去。
- **本可调用工具，却每一轮都检索。** 问候和追问不需要搜索。让模型自己调用搜索工具，可以避免浪费上下文。
- **用检索处理实时数据。** 索引是快照。要看订单的当前状态，就调用持有它的那个系统。
- **把检索到或返回的文本当成指令。** 文档文本和工具结果是外部来的数据。host 不应服从其中出现的命令。
- **同一样东西同时暴露为 tool、resource 和 prompt。** 按意图选：tool 执行操作，resource 是 URI 上的内容，prompt 是用户选用的模板。

{{faq}}

## 边做边学

这些免费课程从零构建两者：

1. [RAG (Retrieval-Augmented Generation)](/learn/llm-engineering/rag)：分块、嵌入（embedding）、相似度搜索与 prompt 构造。
2. [Advanced RAG: Chunking, Reranking, Hybrid Search](/learn/llm-engineering/advanced-rag)：基础检索不够用时该加什么。
3. [MCP Fundamentals: Stateless Requests and JSON-RPC](/learn/tools-and-protocols/mcp-fundamentals)：消息格式与发现机制。
4. [Building an MCP Server: Stateless Python and TypeScript](/learn/tools-and-protocols/building-an-mcp-server)：带有工具的可运行 server。
5. [MCP Resources and Prompts: Addressable Context for Stateless Servers](/learn/tools-and-protocols/mcp-resources-and-prompts)：内容什么时候应该做成 resource 而不是 tool。
