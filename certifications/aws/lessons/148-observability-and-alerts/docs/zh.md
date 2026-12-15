# 接入日志、指标、追踪和健康检查

> 想好事故发生时需要问哪些问题，在事故发生前就把相应信息记录下来。

**类型：** 动手构建
**语言：** Python
**前置要求：** 147 从日志、追踪和部署输出定位根因
**预计时间：** 约 45 分钟

## 学习目标

- 写出带关联 ID 且不含凭据的结构化日志
- 通过 CloudWatch 嵌入式指标格式上报自定义指标
- 用 X-Ray 注释为追踪添加可搜索字段
- 按最近 N 个数据点中有 M 个越界的规则评估告警并发送通知
- 在健康检查中区分存活和就绪

## 如何做决策

第 147 课能顺利定位原因，是因为已经有了结构化日志、追踪和告警。本课要把这些信号接入 RAG 助手代码，下次出故障时就有依据，不必靠猜。AI 工作负载还要关注普通服务没有的信号：影响费用的单次调用 token 数、占用大部分请求时间的模型延迟以及答案质量，例如缺少支撑段落的回答比例。

### 结构化日志

每个事件输出一个 JSON 对象。固定记录时间戳、级别、消息、服务、`requestId` 和跨服务传递的关联 ID。挑重要的事件记，而非打印所有变量。例如 `answer.generated` 事件可记录会话 ID、模型 ID、输入和输出 token 数、检索得分。不要记录凭据，按第 140 课的方法遮蔽 prompt 中的个人信息。

演示中的日志器在写入前去掉疑似凭据的字段。如果只要名称里带 `token` 就删，财务需要的 `inputTokens` 也会丢失。因此这里删除名称恰好为 `token` 的字段，以及 `sessionToken`、`apiKey` 等明确表示凭据的字段。

### 用 EMF 上报自定义指标

CloudWatch 嵌入式指标格式（EMF）把指标定义写进日志事件。CloudWatch 异步提取指标，函数就不用在请求处理路径上调用 `PutMetricData`。EMF 记录的 `_aws` 对象包含毫秒级 `Timestamp` 和 `CloudWatchMetrics` 列表，列表指定命名空间、维度集和指标，维度值和指标值放在顶层字段。参阅 [EMF 规范](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Embedded_Metric_Format_Specification.html)。维度的不同取值要尽量少。`ModelId` 和 `Service` 是好选择。若按会话 ID 区分，每个会话都会生成独立的指标序列。

### 追踪

可为 Lambda 或 API Gateway 阶段开启 X-Ray 追踪，也可通过 X-Ray SDK 或 AWS Distro for OpenTelemetry 在代码中埋点。注释是建有索引的键值对，可按 `tenant = "t-42"` 或 `model = "example-text-model"` 过滤追踪。元数据（如完整的检索段落 ID 列表）随追踪保存但不建索引。因此需检索的字段要放到注释中。

### 告警和通知

CloudWatch 告警跨多个周期比较指标与阈值。采用 M/N 规则时，最近 N 个数据点中至少有 M 个越界才进入 `ALARM`，有助于过滤偶发尖峰。告警操作可指向 SNS 主题，呼叫值班人员或发送聊天通知。CodeDeploy 部署状态变为 `SUCCESS` 或 `FAILURE` 之类的事件通知，则用 EventBridge 规则处理。

为 Service Quotas 用量指标设置提前告警，避免并发执行数或模型每分钟 token 数用尽后才发现服务中断。还要关注每小时的 token 开销，让失控循环在账单到来之前就被发现。

### 健康检查

存活检查回答“进程要不要重启”，就绪检查回答“现在能不能接流量”。一个还在把权重加载到 GPU 的模型容器已经存活，但尚未就绪。若此时判为不存活，它会反复重启，始终无法完成加载。负载均衡器的目标健康检查和 ECS 容器健康检查影响任务何时接流量或被替换。EKS 上的 Kubernetes 则提供独立的存活和就绪探针。

### 模型的限制

模拟告警没有考虑数据缺失规则，探针也不计时。遇到数据缺失时，请核对 CloudWatch 文档中的处理规则。

## 交互实验

```figure
aws-148-observability-and-alerts
```

先为每项需求选择合适的信号，再看答案。另举一个不适合用来做维度或注释的字段，解释原因。

## 实践实验

进入本课目录，在本地运行演示：

```bash
python3 code/main.py
```

演示给 `answer.generated` 日志事件传入一个凭据字段，构造含 token 指标的 EMF 记录，评估两组数据点的告警状态，再检查两个探针结果。把告警改成最近 3 个点中有 2 个越界，重新运行。加入 `conversationId` 维度，说明会生成多少条指标序列。

所有实验都在本地完成。改动参数前，写下输入、预期结果和判断依据。运行后把实际结果与预测对照。如果两者不同，先判断是自己理解有误，还是简化模型没有覆盖这种情况。这里使用固定的合成样例，相同输入再次运行应得到相同结果。

## 交付产物

把[可观测性计划模板](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/148-observability-and-alerts/outputs/observability-plan.md)复制到 `learning-artifacts/aws/dva/`，另选一个模拟场景填写，不要照抄默认演示。记录以下信息：

- 日志字段、关联 ID 和绝不能记录的字段
- 自定义指标的命名空间、维度和单位
- 追踪注释及采样方式
- 告警阈值、M/N 规则与通知目标
- 各组件的存活和就绪检查

把填好的文件交给同伴，不做口头说明。请对方仅凭书面输入复现一个结果，指出哪些假设不得不靠猜测，再把这些假设补进文件。不要包含账号标识、凭据、客户数据或从真实考试复制的内容。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

默认日志保留 token 数量，但去掉凭据字段 `token`。EMF 命名空间为 `RagAssistant`。持续越界序列返回 `ALARM`，单次尖峰返回 `OK`。探针分别给出 `restart` 和 `hold traffic`。测试检查 EMF 结构和 M/N 边界。

如果输出不符，先恢复原始样例，再逐个修改字段，直到找到改变结果的输入。完成本课测验，选出最容易误选的一项，在交付记录旁用一句话解释它为什么不合适。

## 综合项目关联

综合项目按 `ModelId` 上报 `InputTokens`、`OutputTokens` 和 `UngroundedAnswers` 三个 EMF 指标，在追踪中注释租户和模型，最近五分钟中有三分钟越界就向 SNS 主题告警。把指标、追踪、告警三项都记下来。

本地模型只能验证你的推理，不能证明云端部署的行为完全相同。若以后要做可选的线上实验，请先核对最新 AWS 文档，另行取得授权、设好支出上限并规划好资源清理步骤，再创建资源。

## 考纲对应

本课练习 [DVA-C03 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) 中的以下公开技能：

- 技能 4.2.1：为应用事件和用户操作记录结构化日志
- 技能 4.2.2：用代码上报自定义指标
- 技能 4.2.3：为配额限制与部署完成等事件配置通知
- 技能 4.2.4：通过 AWS 服务和工具实现追踪
- 技能 4.2.5：用健康检查、存活及就绪探针监控工作负载

本课程由社区独立编写，与 AWS 无隶属关系，也未获其背书、赞助或授权。
