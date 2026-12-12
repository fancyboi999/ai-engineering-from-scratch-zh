---
slug: best-mcp-courses
type: comparison
group: courses
title: "2026 年最佳 MCP 课程：7 种学 MCP 的方式对比"
description: "七种学 Model Context Protocol 的方式对比：费用、时长、语言、证书，以及各自针对哪个规范版本。我们自己的排在最后。"
phrase: "mcp course"
searches: 140
difficulty: 12
searches_date: 2026-12-09
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-09 via treg; data last updated 2026-11-14. The same pull measured 'best mcp course' at 20 searches with no difficulty score, and 'model context protocol course' at 10 searches with difficulty 15."
updated: 2026-12-09
lessons:
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/13-tools-and-protocols/08-building-an-mcp-client
  - phases/13-tools-and-protocols/09-mcp-transports
  - phases/13-tools-and-protocols/10-mcp-resources-and-prompts
  - phases/13-tools-and-protocols/15-mcp-security-tool-poisoning
  - phases/13-tools-and-protocols/16-mcp-security-oauth-2-1
  - phases/13-tools-and-protocols/23-capstone-tool-ecosystem
sources:
  - https://modelcontextprotocol.io/docs/getting-started/intro
  - https://modelcontextprotocol.io/docs/develop/build-server
  - https://huggingface.co/learn/mcp-course/unit0/introduction
  - https://github.com/microsoft/mcp-for-beginners
  - https://academy.claude.com/courses/introduction-to-model-context-protocol
  - https://www.deeplearning.ai/short-courses/mcp-build-rich-context-ai-apps-with-anthropic/
  - https://www.deeplearning.ai/membership/
  - https://www.aihero.dev/model-context-protocol-tutorial
  - https://github.com/fancyboi999/ai-engineering-from-scratch-zh
faq:
  - q: "学 MCP 最好的免费课程是哪门？"
    a: "对多数开发者来说，是 Hugging Face MCP Course。它免费，与 Anthropic 合作制作，把理论单元和基于成熟 SDK 的动手单元混在一起，还发两张免费证书。如果你不写 Python 或 TypeScript，Microsoft 的 MCP for Beginners 覆盖 C#、Java、JavaScript、Python、TypeScript 和 Rust，并声明它针对当前规范。"
  - q: "有带证书的 MCP 课程吗？"
    a: "有。Hugging Face MCP Course 发两张免费证书：一张给完成 Unit 1 的人，另一张是完成用例单元 2 和 3 的结业证书。DeepLearning.AI 的 MCP 短课只在 Pro 方案里给成就证书。本页其他资源没有说明证书。"
  - q: "学 MCP 需要多久？"
    a: "做出第一个能跑的 server 需要一个下午。DeepLearning.AI 的课程是 1 小时 58 分钟视频，Claude Academy 的是 10 节课加一个测验。Hugging Face 课程计划每周一章、每章 3 到 4 小时，所以它的四个主要章节约需一个月。授权、安全和部署需要更久。"
  - q: "学 MCP 需要会 Python 吗？"
    a: "不需要。官方 server 教程有 Python、TypeScript、Java、Kotlin、C#、Ruby、Rust 和 Go 版本。Microsoft 的课程有六种语言的示例，AI Hero 的教程用 TypeScript。Claude Academy 的课程确实需要 Python、理解 async 和 await，后面的课还需要 Anthropic API key。"
  - q: "旧的 MCP 教程还有用吗？"
    a: "部分有用。tool、resource 和 prompt 的工作方式相同，所以概念可以迁移。线路细节变了：Microsoft 的课程指出，2026-07-28 版本移除了 initialize 握手和协议会话。以握手开头的教程教的是旧行为，有些 server 还在运行这种行为。"
---

先从 modelcontextprotocol.io 的官方文档和它的 build-a-server 教程开始，然后上一门结构化的免费课程。想要带免费证书的引导路径，选 Hugging Face MCP Course；想要最广的语言覆盖，选 Microsoft 的 MCP for Beginners；想要一条简短的 Python 路线，选 Claude Academy 的课程。本页由 AI Engineering from Scratch（中文版）的维护者发布，我们把自己的 MCP 课程排在最后。

## 最佳 MCP 课程与资源速览

| # | 资源 | 适合 | 费用 | 时长与形式 | 语言 | 证书 | 声明的规范版本 |
|---|---|---|---|---|---|---|---|
| 1 | 官方 MCP 文档和 server 教程 | 参考资料，以及你的第一个 server | 未标价；公开文档 | 文字指南；教程构建一个带两个 tool 的天气 server，并把它连到 Claude for Desktop | 教程有 Python、TypeScript、Java、Kotlin、C#、Ruby、Rust 和 Go | 未说明 | 我们读到的页面在 2026-07-28 下提供 |
| 2 | Hugging Face MCP Course | 带免费证书的引导课程 | 免费；需要一个免费 Hugging Face 账号 | 第 0 到 3 章加 bonus 单元；每章约一周、3 到 4 小时 | Python 或 TypeScript 示例 | 两张，都免费 | 未说明 |
| 3 | Microsoft MCP for Beginners | 多种语言，外加安全、测试和部署 | 免费；MIT 许可证 | 模块 00 到 12，文字课程带示例；例如第一个 server 需 45 到 90 分钟 | C#、Java、JavaScript、Python、TypeScript、Rust | 未说明 | 2026-07-28，截至 2026 年 12 月 4 日 |
| 4 | Claude Academy: Introduction to Model Context Protocol | 一条穿过 server 和 client 的简短 Python 路线 | 未标价 | 10 节课和 1 个测验，带一个文档管理项目 | Python SDK | 未说明 | 未说明 |
| 5 | DeepLearning.AI: MCP, Build Rich-Context AI Apps with Anthropic | 从聊天机器人到远程 server 的视频讲解 | 免费报名；页面说平台 beta 期间限时免费。评分作业需要 Pro | 1h58m：11 节视频课、6 个代码示例 | Python (FastMCP) | 成就证书仅随 Pro 提供 | 未说明；页面更新于 2026 年 8 月 13 日 |
| 6 | AI Hero: Model Context Protocol Tutorial (Matt Pocock) | 发布到 npm 的 TypeScript server | 免费 | 6 节课 | TypeScript | 未说明 | 未说明 |
| 7 | AI Engineering from Scratch 第 13 阶段（本站） | 亲手实现协议，然后给它加安全措施 | 免费 | 17 节 MCP 文字课，按其自身估计约 23 小时；每节课一个测验；没有视频 | Python 和 TypeScript；有些课加 Go | 没有课程证书。评分项目提供自我声明的完成证书，没有监考，也未经独立核验 | 2026-07-28 |

第 1 到 6 行来自各提供方自己的页面，这些页面列在本页的 sources 中，读取日期为 2026-12-09。页面没有说明的地方，单元格写"未说明"。第 7 行是发布者在描述自己的作品。

## 这份清单怎么排序

排序是我们会向在职开发者建议的路线：先看规范，然后上一门引导课程，再看更短或更窄的材料。这是我们的判断，不是测量结果，而且第 7 行由我们发布。

第 2 和 3 行排得靠前，因为它们都免费、结构化、覆盖广。Hugging Face 多了证书和基于成熟 MCP SDK 的动手单元。Microsoft 多了六种语言、安全模块，以及它针对哪个协议版本的书面声明，附带日期的测试结果。第 4 和 5 行更短，出自 Anthropic 或与 Anthropic 合作，适合快速起步；两个页面都没说教的是哪个协议版本。第 6 行是这里唯一 TypeScript 优先的系列，讲了发布到 npm，但其中一节课用 Redis 绕过有状态 server，而自 2026-07-28 版本起，协议本身不再携带会话。

我们自己的课程故意排在最后。它们用标准库构建 server 和 client，而不是官方 SDK。这能教你线路上传输的是什么，但多数人需要先用 SDK 交付，上面六个资源直接教这个。

## 先检查协议版本

MCP 使用带日期的协议版本，当前版本改变了请求的工作方式。Microsoft 的课程声明，2026-07-28 版本移除了 initialize 握手和会话 header：每个请求携带自己的协议版本和 client 能力，client 可以先问 server 它支持什么。许多更早写的教程以握手开头。它们教 tool、resource 和 prompt 仍然正确，但线路示例现在是旧行为。

在投入几小时上一门课之前，先看它针对哪个版本。如果页面没说，把它的第一个 server 和官方教程对比。MCP 相比普通 HTTP API 多了什么，见 [MCP vs API](/compare/mcp-vs-api)；它和检索的关系，见 [RAG vs MCP](/compare/rag-vs-mcp)。

## 如何选择

### 选官方文档和教程的情况

- 你最适合先构建一个能跑的小东西，再读架构页面。
- 你用的语言课程没覆盖，比如 Kotlin、Ruby 或 Go。

### 选 Hugging Face MCP Course 的情况

- 你想要结构和免费证书。基础证书只需要 Unit 1。
- 你想构建并部署一个应用、分享给社区；第 2 和 3 章是用例项目。

### 选 Microsoft MCP for Beginners 的情况

- 你写 C#、Java 或 Rust。
- 你需要安全、授权、测试和部署，不只是第一个 server。
- 你想确切知道示例遵循哪个规范。

### 选 Claude Academy 或 DeepLearning.AI 的情况

- 你有一个晚上，想听 Anthropic 自己的讲解。Claude Academy 是 10 节短课加一个测验；DeepLearning.AI 是带代码示例的视频。
- 你计划把 server 连到 Claude。两门课都用 Claude，Claude Academy 后面的课需要 Anthropic API key。

### 选 AI Hero 的情况

- 你写 TypeScript，想把 server 发布到 npm。

### 选 AI Engineering from Scratch 的情况

- 你已经用 SDK 构建过 server，想知道 SDK 替你做了什么。
- 你需要短课程省略的部分：传输层、带 PKCE 和 issuer binding 的授权，以及通过投毒 tool 元数据发起的攻击。

## 本课程较弱的地方

- **没有官方 SDK。** 课程亲手实现协议。你仍然需要从第 1 到 6 行学你所用语言的 SDK。
- **没有视频。** 第 5 和 6 行用视频授课，第 2 行在 Discord 上组织学习小组。这套课程是文字和代码。
- **没有课程证书。** 第 2 行提供两张免费证书。我们的是自我声明的项目证书。
- **没有社区频道。** Hugging Face 和 Microsoft 都把学习者指向 Discord server。这里的问题走 GitHub issues。
- **是更大课程的一部分。** MCP 课程位于一个讲工具和协议的 45 节课阶段里，并假设你学过它前五节讲 tool 和 function calling 的课。

## 一条穿过它们的路线

用你的语言构建官方的天气 server。把 Hugging Face 课程或 Microsoft 的课程学到第一个 server 和 client 结束。在把 server 暴露给其他人之前，读安全和授权材料，短课程正是在那里停下。想更广地看这个领域，见[免费 AI 工程课程清单](/compare/best-free-ai-engineering-courses)。

{{faq}}

## 边做边学

如果你想看 SDK 之下的协议，这些课按顺序来：

1. [MCP Fundamentals: Stateless Requests and JSON-RPC](/lessons/13-tools-and-protocols/06-mcp-fundamentals/)：一个请求必须携带什么。
2. [Building an MCP Server: Stateless Python and TypeScript](/lessons/13-tools-and-protocols/07-building-an-mcp-server/)：和官方教程同样的工作，不用 SDK。
3. [Building an MCP Client: Discovery, Routing, and Dual-Era Fallback](/lessons/13-tools-and-protocols/08-building-an-mcp-client/)：与当前和旧版 server 对话。
4. [MCP Transports: stdio and Stateless Streamable HTTP](/lessons/13-tools-and-protocols/09-mcp-transports/)：本地和远程 server。
5. [MCP Resources and Prompts: Addressable Context for Stateless Servers](/lessons/13-tools-and-protocols/10-mcp-resources-and-prompts/)：tool 之后的两个原语。
6. [MCP Security: Poisoned Metadata, Routing, and MRTR State](/lessons/13-tools-and-protocols/15-mcp-security-tool-poisoning/) 和 [MCP Authorization: CIMD, Issuer Binding, PKCE, and Step-Up](/lessons/13-tools-and-protocols/16-mcp-security-oauth-2-1/)：部署前要读的。
7. [Capstone: Stateless Tool Ecosystem](/lessons/13-tools-and-protocols/23-capstone-tool-ecosystem/)：把各部件合在一起。
