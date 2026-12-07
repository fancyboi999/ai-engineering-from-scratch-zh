---
slug: mcp-vs-api
type: comparison
title: "MCP 与 API 的区别：MCP 多了什么"
description: "API 服务于开发者写好的代码，MCP 让 AI 应用在运行时发现并调用工具。本文给出对照表、各自的适用场景和可运行的代码。"
phrase: "mcp vs api"
searches: 2400
difficulty: 8
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-21"
updated: 2026-12-04
lessons:
  - phases/13-tools-and-protocols/01-the-tool-interface
  - phases/13-tools-and-protocols/02-function-calling-deep-dive
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/13-tools-and-protocols/05-tool-schema-design
sources:
  - https://modelcontextprotocol.io/docs/getting-started/intro
  - https://modelcontextprotocol.io/docs/learn/architecture
  - https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching
  - https://modelcontextprotocol.io/specification/2026-07-28/server/tools
faq:
  - q: "MCP 只是又一种 API 吗？"
    a: "MCP 是一个方法固定的协议，所以从这个意义上说它也是 API。它多出来的是面向 AI 应用的共同契约：每个 server 都用同样的发现和调用方法作答，host 不必有人为它写集成代码，就能使用一个从没见过的 server。"
  - q: "MCP 会取代 REST API 吗？"
    a: "不会。MCP server 通常放在现有 API、数据库或文件系统前面，把其中一部分暴露为 tool、resource 和 prompt。你的网页、移动应用和其他服务继续直接调用 API。MCP 是你为 AI 应用额外开的一扇门。"
  - q: "MCP 和 function calling 有什么区别？"
    a: "Function calling 是模型请求工具的方式：应用发送工具定义，模型返回结构化调用。MCP 是应用获取这些定义并执行调用的方式，通过在 server 上列出和调用工具来完成。只用 function calling 时，每个工具都由应用开发者自己描述并执行。"
  - q: "什么时候不该用 MCP？"
    a: "没有模型在选择调用时就不用。定时任务、网页或支付服务总是调用同一个端点，运行时发现对它们没有价值。只有一个应用、几个你自己掌握的工具时也可以不用，function calling 加直接调用 API 的活动部件更少。"
  - q: "MCP 是有状态还是无状态？"
    a: "从协议版本 2026-07-28 起，MCP 是无状态的。每个请求都在 _meta 字段里带上协议版本和客户端能力，server 可以单独处理每个请求。Server 通过 server/discover 方法声明支持的版本和能力。到 2025-11-25 为止的版本使用 initialize 握手，使用这些版本的 server 仍然存在。"
---

调用方是你自己的代码，由代码决定调什么，就直接调用 API：网页应用、批处理任务、后端服务都是如此。如果希望 AI 应用自己发现并调用这些操作，跨多个 host 使用，又不想为每个应用单独做集成，就在 API 前面放一个 MCP server。MCP 不取代 API，它通常是包在 API 外面的一层。

## MCP 与 API 一览

这里的 "API" 指最常见的情形：由开发者所写代码调用的、有自己路径和载荷的 HTTP API。

| | MCP | API（HTTP/REST） |
|---|---|---|
| 是什么 | 连接 AI 应用与外部系统的开放标准 | 一个程序向另一个程序暴露的任何接口 |
| 谁决定调用 | host 应用中的模型 | 写代码时的开发者 |
| 如何发现 | 运行时：`tools/list`、`resources/list`、`prompts/list`、`server/discover` | 事先：开发者阅读文档或 schema |
| 消息格式 | JSON-RPC 2.0，方法集合固定 | 由各个 API 自定：路径、动词、载荷 |
| 暴露什么 | tool（动作）、resource（数据）、prompt（模板） | 端点 |
| 传输 | 本地 server 用 stdio，远程 server 用 Streamable HTTP | HTTP |
| 结果形状 | `content` 数组（文本、图像、音频、资源链接），可附带 `structuredContent` | 由 API 定义，通常是 JSON |
| 每个请求的元数据 | 每个请求的 `_meta` 里带协议版本和客户端能力 | 由 API 定义 |
| 认证 | 基于 HTTP：bearer token、API key 或自定义 header；文档推荐 OAuth | 由 API 定义 |
| 集成成本 | 一个 server 可用于所有支持 MCP 的 host | 每个使用方应用各做一次客户端集成 |

MCP 一列来自本页来源列出的 Model Context Protocol 文档，读取日期为 2026-12-04。它描述的是协议版本 2026-07-28；到 2025-11-25 为止的版本使用 `initialize` 握手，能力绑定在连接上。下面代码里的客户端清单和版本字符串出自同一次阅读。

## 各自何时选用

### 选 MCP 的情形

- 调用方是 AI 应用，应该由模型选择执行哪个操作。
- 你希望同一套集成在多个 host 中都能用。MCP 文档列出的支持方包括 Claude、ChatGPT、Visual Studio Code 和 Cursor。
- 工具列表会变。host 重新调用 `tools/list` 就能拿到新工具，不用改代码。
- 你想把数据和模板也交给模型，而不只是动作：resource 和 prompt 是与 tool 并列的独立原语。
- 公司里有多个 agent 需要使用同样的内部系统，你想在一个地方统一管控访问权限。

### 选直接调用 API 的情形

- 调用方是普通代码。没有模型在做选择，运行时发现没有意义。
- 只有一个应用、一个模型、几个你自己掌握的函数。function calling 加直接调用更简单。
- 你需要精确控制请求：header、分页、重试、流式格式。
- 调用在热路径上，多一跳、多一次序列化不值得。

### 两者并用的情形

这是常规形态。让 API 继续作为所有调用方的唯一事实来源，再加一层很薄的 MCP server，只暴露 AI 应用应该拥有的那几个操作，并针对模型写好描述。

## 代码：每一边各一个例子

两段脚本都只用 Python 标准库，可以直接运行。

直接调用 API。调用方的代码已经知道路径和参数名。

```python
import json
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer


class WeatherAPI(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({"city": "Pune", "temp_c": 31}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


server = HTTPServer(("127.0.0.1", 0), WeatherAPI)
threading.Thread(target=server.handle_request).start()

url = f"http://127.0.0.1:{server.server_port}/v1/weather?city=Pune"
with urllib.request.urlopen(url) as response:
    print(json.load(response))
server.server_close()
```

```text
{'city': 'Pune', 'temp_c': 31}
```

同一个操作，放到 MCP 形态的消息后面。客户端事先对 server 一无所知：它先列出工具，再按拿到的名字调用其中一个。这只是在进程内演示消息形状的草图，不是完整的 server；"Building an MCP Server" 那一课会加上真实的传输层。

```python
import json

META = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": {},
}
TOOLS = [{
    "name": "weather_current",
    "description": "Current temperature for a city",
    "inputSchema": {
        "type": "object",
        "properties": {"city": {"type": "string"}},
        "required": ["city"],
    },
}]


def server(request):
    params = request["params"]
    if request["method"] == "tools/list":
        result = {"resultType": "complete", "tools": TOOLS, "ttlMs": 0, "cacheScope": "private"}
    elif request["method"] == "tools/call" and params["name"] == "weather_current":
        text = f"{params['arguments']['city']}: 31 C"
        result = {"resultType": "complete", "content": [{"type": "text", "text": text}]}
    elif request["method"] == "tools/call":
        error = {"code": -32602, "message": f"Unknown tool: {params['name']}"}
        return {"jsonrpc": "2.0", "id": request["id"], "error": error}
    else:
        error = {"code": -32601, "message": "Method not found"}
        return {"jsonrpc": "2.0", "id": request["id"], "error": error}
    return {"jsonrpc": "2.0", "id": request["id"], "result": result}


def call(request_id, method, **params):
    request = {"jsonrpc": "2.0", "id": request_id, "method": method, "params": {**params, "_meta": META}}
    return server(json.loads(json.dumps(request)))


tools = call(1, "tools/list")["result"]["tools"]
print([tool["name"] for tool in tools])
answer = call(2, "tools/call", name=tools[0]["name"], arguments={"city": "Pune"})
print(answer["result"]["content"][0]["text"])
```

```text
['weather_current']
Pune: 31 C
```

在真实的 host 里，模型夹在最后两步之间：它读取 `tools/list` 返回的工具描述，决定是否调用 `weather_current`，以及传什么参数。

## 常见错误

- **以为 MCP 会取代 API。** server 背后仍然得调用某个东西。先建 API，再包一层。
- **把每个端点都镜像成一个 tool。** 模型要读每个 tool 的描述。暴露几个围绕任务设计、名字清楚、输入有类型的 tool，而不是整张路由表。
- **把客户端身份当成凭证。** `_meta` 里的客户端名称是自报的，只适合展示和调试。在 handler 运行前，要先对每个操作做认证和授权。
- **依赖连接状态。** 在协议版本 2026-07-28 上，不要假设之前某个请求已经告诉了你版本或能力，要从当前请求里读。
- **在数据里返回指令。** tool 结果和 resource 内容是来自外部系统的数据。host 不应把其中的文字当成命令。
- **对有后果的 tool 不设关卡。** 会发送、删除或花钱的 tool 需要确认或更窄的权限范围。对于试探性调用，只标注只读并不够：读取也可能暴露私人记录，或把查询文本发给外部系统，所以要先检查授权和数据去向。
- **把 MCP 和 function calling 混为一谈。** function calling 是模型到应用的那一半，MCP 是应用到 server 的那一半。多数 agent 两者都用。

{{faq}}

## 边做边学

这些免费课程从模型往外一层层搭起整个栈：

1. [The Tool Interface: Why Agents Need Structured I/O](/learn/tools-and-protocols/the-tool-interface)：所有工具协议底下共有的循环：描述、决定、执行、观察。
2. [Function Calling Deep Dive: OpenAI, Anthropic, Gemini](/learn/tools-and-protocols/function-calling-deep-dive)：模型如何请求一个工具。
3. [Tool Schema Design](/learn/tools-and-protocols/tool-schema-design)：给工具命名并标注类型，让模型选对。
4. [MCP Fundamentals: Stateless Requests and JSON-RPC](/learn/tools-and-protocols/mcp-fundamentals)：消息信封、每请求元数据和发现机制。
5. [Building an MCP Server](/learn/tools-and-protocols/building-an-mcp-server)：用 Python 和 TypeScript 写出可运行的 server。
