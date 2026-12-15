# 改写查询并将检索封装为工具

> 用户常把好几个问题混在一起，措辞也含糊。搜索前先改写查询，再给模型一个输入类型明确的统一检索接口。

**类型：** 构建
**语言：** Python
**前置要求：** [17](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)
**预计时间：** 约 55 分钟

## 学习目标

- 在检索前扩展和拆分用户查询
- 按设计需要选择 Retrieve 或 RetrieveAndGenerate
- 为函数调用定义带类型化输入结构的检索工具
- 把同一套检索能力作为 MCP 工具提供给 agent 客户端
- 限制工具输入，防止模型请求无限量或未过滤的结果

## 核心概念

技能 1.5.5 和 1.5.6 涵盖查询处理与统一的访问机制。用户的问题很少能直接拿来搜索。“比较一下公司在欧盟和美国的退款规则，再告诉我今年哪些条款变了”其实需要三次检索和一次比较。好的流水线会先改写、再拆分，为每个子问题配上合适的过滤条件进行检索。模型通过稳定的接口调用检索，不必每个应用都写一套衔接代码。

## 查询扩展和拆分

查询扩展是增加能提升召回的词语或改写形式，例如同义词、缩写背后的产品全名，甚至一段向量位置接近相关原文的假设答案。用小型 Bedrock 模型即可低成本地生成扩展。查询拆分则把复合问题分成多个可单独检索和回答的子查询，最后再组合。Knowledge Bases 可通过 RetrieveAndGenerate 的编排配置自动拆分。自建流水线可以让 Lambda 函数用 prompt 拆解问题，再用 Step Functions 的 Map 状态并行发出子查询，汇总结果后再生成回答。

让变换过程可追踪。记录原查询、改写后的各个查询及其过滤条件，以便日后排查错误答案。

## 选择 Retrieve 还是 RetrieveAndGenerate

知识库的 `Retrieve` API 返回排好序的块及其分数、来源位置与元数据。你自己构建 prompt 并调用模型，因此可以完全控制 prompt 格式、防护和模型路由。`RetrieveAndGenerate` 在一次托管调用中执行检索和生成，返回引用，并能保留会话供后续追问。如果它的 prompt 和模型选项符合需要，又想尽量少做开发，就选 RetrieveAndGenerate；若需要定制 prompt、多步推理或自定义路由，则选 Retrieve。

## 把检索封装成工具

agent 和支持函数调用的模型都需要检索工具。在 Converse API 的 `toolConfig` 中，用 `toolSpec` 声明工具，包含 `name`、`description` 和以 JSON Schema 写成的 `inputSchema`。模型返回带参数的 `toolUse` 块，代码验证参数、执行搜索并返回 `toolResult`。同一契约可以用名称、描述和 `inputSchema` 发布为 MCP 工具，供 Strands agent、IDE 助手等任意 MCP 客户端调用。

设计输入结构时要做好防护：

- 要求提供查询字符串，并限制长度。
- 给 `max_results` 设定范围，例如 1 到 10，避免模型把整个索引拉进上下文。
- 由代码根据调用方身份确定访问范围，绝不采信模型提供的权限参数。
- 用枚举或带类型的字段提供可选过滤条件，而非任意过滤表达式。

即使输入结构看起来很严格，也要在服务端验证参数。模型偶尔会发送定义范围之外的值，直接信任它们的工具就可能成为注入入口。

## 统一模式

跨应用复用一种检索 API：请求字段一致，响应统一包含块文本、来源 URI、分数和元数据。所有助手使用同一工具后，重排、缓存和访问日志就只需实现一次。

## 常见坑

- 允许模型把租户或访问标签当作工具参数传入。
- 直接用原始复合问题检索，只找到其中一部分的相关段落。
- 每个应用各写检索衔接代码，时间一长行为越来越不一致。

## 交互实验

```figure
aws-18-query-handling-and-retrieval-access
```

“查询处理”交互图可以切换场景。依次选择“用户查询”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考文件中添加自己设计的复合问题和预期的子查询。然后给工具输入结构加一个 `tenant` 属性，确认检查程序会拒绝由模型指定访问范围。

## 交付产物

从 [`outputs/retrieval-tool.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/18-query-handling-and-retrieval-access/outputs/retrieval-tool.json) 开始。其中包含 Converse 函数调用与 MCP 共用的工具规格，以及标注好的拆分案例。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/18-query-handling-and-retrieval-access
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证工具输入结构，并重放问题拆分案例。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)里的 MCP 工具使用本课的结构。访问范围取决于 AgentCore 传来的调用方身份，而不是模型。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [用 Retrieve 和 RetrieveAndGenerate 查询知识库](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-test-retrieve.html)
- [通过 Converse API 使用工具](https://docs.aws.amazon.com/bedrock/latest/userguide/tool-use.html)
- [模型上下文协议工具规范](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
