# 从日志、追踪和部署输出定位根因

> 先找到最早的实质性失败，别让随后涌出的连锁报错遮住它。

**类型：** 动手构建
**语言：** Python
**前置要求：** 136 按事件来源处理 Lambda 调用失败、146 安全切换流量与自动回滚
**预计时间：** 约 45 分钟

## 学习目标

- 查询结构化日志，分组统计错误
- 读懂 X-Ray 追踪，区分客户端错误、服务端故障与限流，找出最慢的片段
- 在 CloudFormation 和 CodeBuild 输出中找到首次失败的事件
- 把 AI 的排障建议视为有待验证的假设

## 如何做决策

14:05，RAG 助手的响应时间变成了原来的三倍，5% 的问题回答失败。值班开发者手头有日志、指标、链路追踪和 14:00 刚刚结束的部署输出。那次部署把问答函数切换到了新模型。分析根因就是从症状出发，利用每种信号的长处逐步缩小范围，找出最早出问题的环节。

### 查询日志

CloudWatch Logs Insights 支持查询结构化日志。下面的查询按错误类型分组，每五分钟统计一次数量：

```text
fields @timestamp, level, errorType, requestId
| filter level = "ERROR"
| stats count(*) as errors by errorType, bin(5m)
| sort errors desc
```

日志中只要有 `errorType`、`requestId` 这样的 JSON 字段，写一句查询就能统计。自由文本则需要正则表达式。参阅 [Logs Insights 查询语法](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CWL_QuerySyntax.html)。演示用内存中的记录模拟简化版 `filter` 和 `stats count(*) by`。

### 阅读追踪

AWS X-Ray 将一次请求的片段和子片段组织在一起。4xx 客户端错误标记为 error，429 响应标为 throttle，5xx 服务端错误标记为 fault。如果 Bedrock 的 `InvokeModel` 子片段显示限流，函数大半时间都耗在 SDK 重试上，应先查模型每分钟的 token 或请求数配额，而非直接修改代码。如果相同现象出现在 DynamoDB 子片段，要检查表容量。排查延迟时先看耗时最长的子片段，再从服务地图上看哪个下游节点最先变红。

### 部署失败

CloudFormation 更新失败时，栈事件中往往有一串失败记录，大部分只是首次失败引发的取消和回滚。按时间排序，找到第一条原因不属于取消的 `CREATE_FAILED` 或 `UPDATE_FAILED`。对 CodeBuild，查看构建日志中失败的阶段（`INSTALL`、`PRE_BUILD`、`BUILD` 或 `POST_BUILD`）及命令退出码。对 CodeDeploy，根据出错的生命周期事件，例如某个钩子，确定下一步查哪里。

### 先查集成，再查代码

技能 4.1.1 同时涉及代码缺陷和集成问题。先排查成本低的集成原因。日志有没有 `AccessDeniedException`？角色可能只获准调用旧模型 ARN。超时时长是否恰好等于某个配置值？有没有模型返回的 `ThrottlingException`？是否因 prompt 超出模型上下文窗口触发了 `ValidationException`？事件结构是否出错？接下来用第 143 课保存的事件复现。

### AI 辅助排障

AI 工具可以汇总日志组、归并相似错误、提出可能的原因。CloudWatch 也提供 AI 辅助调查。每条建议都要当作可检验的假设：哪一行日志、哪项指标或哪条追踪可以证实它，又有什么能排除它？最终记录的是确认原因的证据，不能只记 AI 的建议。

### 模型的限制

样例只用了几个由字典组成的小列表。真实的 Logs Insights 查询会扫描时间范围，日志组过大时可能只返回部分结果。真实的追踪还有注释、元数据和采样机制。

## 交互实验

```figure
aws-147-root-cause-analysis
```

逐条说明看过当前证据后，下一步要读什么才能确认原因。再用一句话写下应当录入事故时间线的内容。

## 实践实验

进入本课目录，在本地运行演示：

```bash
python3 code/main.py
```

演示按类型统计问答函数的错误，为四个状态码分类，找出 `/ask` 追踪中最慢的子片段，并从 RAG 栈事件中选出最早的实质性失败。添加一条时间更早、原因为 `Resource creation cancelled` 的事件，确认结果不变。

所有实验都在本地完成。改动参数前，写下输入、预期结果和判断依据。运行后把实际结果与预测对照。如果两者不同，先判断是自己理解有误，还是简化模型没有覆盖这种情况。这里使用固定的合成样例，相同输入再次运行应得到相同结果。

## 交付产物

把[根因记录模板](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/147-root-cause-analysis/outputs/root-cause-record.md)复制到 `learning-artifacts/aws/dva/`，另选一个模拟场景填写，不要照抄默认演示。记录以下信息：

- 症状、起始时间和受影响比例
- 查询、追踪和部署证据及其精确标识
- 考虑过的假设，包括 AI 的建议，以及证实或排除每项假设的办法
- 最早的原因、修复措施和原本能发现问题的检查项

把填好的文件交给同伴，不做口头说明。请对方仅凭书面输入复现一个结果，指出哪些假设不得不靠猜测，再把这些假设补进文件。不要包含账号标识、凭据、客户数据或从真实考试复制的内容。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

默认输出每种错误的数量，四个状态码依次对应 `error`、`throttle`、`fault` 和 `ok`。最慢的是 Bedrock 子片段，首次实质性失败是 `ConversationsTable`。测试覆盖取消事件和空输入。

如果输出不符，先恢复原始样例，再逐个修改字段，直到找到改变结果的输入。完成本课测验，选出最容易误选的一项，在交付记录旁用一句话解释它为什么不合适。

## 综合项目关联

仅在测试环境中故意移除综合项目问答函数调用模型的权限，记录帮助你定位原因的查询、追踪和日志证据。

本地模型只能验证你的推理，不能证明云端部署的行为完全相同。若以后要做可选的线上实验，请先核对最新 AWS 文档，另行取得授权、设好支出上限并规划好资源清理步骤，再创建资源。

## 考纲对应

本课练习 [DVA-C03 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) 中的以下公开技能：

- 技能 4.1.1：调试代码和服务集成问题
- 技能 4.1.2：解读应用指标、日志与追踪
- 技能 4.1.3：查询日志找出相关数据
- 技能 4.1.4：通过输出日志排查部署失败
- 技能 4.1.5：用 AWS AI 工具分析错误并生成排查建议

本课程由社区独立编写，与 AWS 无隶属关系，也未获其背书、赞助或授权。
