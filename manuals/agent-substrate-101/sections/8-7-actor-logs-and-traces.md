# Actor 日志与 trace

> worker 只记录恢复流程中的一段；节点日志能解释交给 worker 之前时间花在哪儿。

节点记录的恢复时间超过一秒，worker 的两条生命周期日志却只差不到 300 毫秒。它们计的是不是同一段时间？

读完本节，你能用 trace ID 关联两处日志，定位恢复耗时，还能用 actor UID 跨 worker 查历史。

## 在两份日志里找到同一次恢复

用课程仓库和 `jq` 分析[挂起与恢复实验](#s-suspendactor-and-resumeactor)的固定记录。里面的 actor `lab-c/o500` 保存了 500 MiB 随机数据。从仓库根目录执行：

```bash
cd manuals/agent-substrate-101/capture/lab/C-resume-vs-size
trace=$(jq -r 'select(.message == "Actor restored") | .trace_id' \
  lifecycle-o500.log | tail -1)
jq -c --arg id "$trace" 'select(.trace_id == $id)' lifecycle-o500.log
```

```listing
title: worker 日志里最后一次恢复
source: capture/lab/C-resume-vs-size/lifecycle-o500.log
lang: text
note: 按字段拆成多行，省略更早的恢复与 checkpoint。
---
…
{"time":"2026-11-12T11:37:57.202548579Z","message":"Actor restoring",
 "span_id":"dfc0642078b24086","trace_flags":"00",
 "trace_id":"b336aa055af904c557a5c22d9c9f70f6"}
{"time":"2026-11-12T11:37:57.493207729Z","message":"Actor restored",
 "span_id":"dfc0642078b24086","trace_flags":"00",
 "trace_id":"b336aa055af904c557a5c22d9c9f70f6"}
```

这两条 worker 记录相差 0.291 秒。在同一个终端里，拿刚才的 `trace_id` 找节点记录：

```bash
jq --arg id "$trace" '
  select(.trace_id == $id and .msg == "Restore timing breakdown") |
  {actor: .["ate.actor.name"], span: .span_id,
   download: .["ate.actor.restore.duration.download"],
   worker: .["ate.actor.restore.duration.worker_restore"],
   total: .["ate.actor.restore.duration.total"]}
' 33-atelet-upload-detach.log
```

```listing
title: 匹配到同一 trace ID 的节点记录
source: capture/lab/C-resume-vs-size/33-atelet-upload-detach.log
lang: text
note: 按字段拆成多行，省略额外元数据与较短的阶段。
---
{"time":"2026-11-12T11:37:57.494358715Z",…
 "msg":"Restore timing breakdown",
 "ate.atespace":"lab-c","ate.actor.name":"o500",…
 "ate.actor.restore.duration.download":1.053020708,…
 "ate.actor.restore.duration.worker_restore":0.293386751,
 "ate.actor.restore.duration.total":1.352596806,
 "trace_id":"b336aa055af904c557a5c22d9c9f70f6",
 "span_id":"e0126250f0d6a090","trace_flags":"00"}
```

一条 trace 串起同一次请求；一个 span 只描述其中一项操作。若用 `span_id` 关联，节点和 worker 的记录就对不上。

```figure
id: fig-8-7
kind: structure
title: 从 atelet 和 worker 分别看同一次恢复
claim: 在 worker 记录的 0.291 秒恢复之前，快照下载已用去 1.053 秒。
caption: 先核对顶部的 trace ID。节点计量调用 worker 的整个过程；worker 记录调用内部的起止事件。来源：capture/lab/C-resume-vs-size/33-atelet-upload-detach.log 和 capture/lab/C-resume-vs-size/lifecycle-o500.log。
```

上游这次实测来自 24 vCPU、47 GB 的 x86 虚拟机。节点的总耗时为 1.353 秒，下载约占 78%。节点计下的 worker 调用耗时 0.293 秒，worker 自身的日志覆盖其中 0.291 秒。

先看快照大小和存储路径。即使把 worker 内部耗时降到零，下载也还在。部分阶段可能重叠，算比例以节点的 `total` 为分母，不要自己累加各阶段；这个 `total` 也不包括调用方等 worker 的时间。

再试 `lifecycle-o500.log` 中更早的一次恢复。节点归档起得更晚，按 ID 查不到匹配项。这只说明没有足够的记录计算下载耗时。

## 有 trace ID，不一定能看到 span

固定样本里的两条 worker 日志标着 `trace_flags="00"`，采样位没有开启。日志里有 trace ID，可以据此把记录串起来；在追踪后端没有找到对应 span 时，还得核对采样、导出器和采集器 {{docs}}。不要从查询为空推断请求没有发生。

要准备可离线复查的诊断包，从已有记录保存 actor UID、worker Pod、trace ID 和覆盖的时间段。不要启动新的 resume 来填前一次操作的证据缺口。

## 通过客户端确认 actor 身份

如果网关需要知道「现在这个名字指向哪个 actor」，用 v1.0.0 的 `go.ate.dev/substrate/api/ateapi/v1` 生成的 `Control` 客户端查询 `GetActor`，传入 atespace 和 actor 名，读取 `GetMetadata().GetUid()`。使用[客户端认证](#s-client-authentication)里说明的已认证连接，按目标 atespace 授权读取，复用连接，但给每次请求单设截止时间。本节只说明读取接口，不调用在线服务。

查询超时就把身份记为未知。删除再创建后，同一个名字可能对应新的 UID，不能沿用上一次查到的值。

## actor 换 worker 后怎么查历史

每次恢复可能落到不同 worker。当前 worker 的日志无法覆盖迁移前的行为。分析已导出的集中日志时，先限定项目、集群和时间段，再根据要查的问题选关联键：

| 问题 | 用哪个键 | 容易踩的坑 |
|---|---|---|
| 现在是谁在服务这位用户？ | Atespace 和 actor 名 | 名字可能在另一个 atespace 重复。 |
| 此 actor 自创建以来发生了什么？ | Actor UID | 删除重建可以复用名字，但 UID 不同。 |
| 哪些步骤都属于同一次请求？ | Trace ID | 同一 worker 可能同时处理多个请求。 |
| 这一行来自哪项操作？ | 同一 trace 内的 span ID | 另一个组件通常有自己的 span。 |

不同采集器保存字段的方式有差异。例如容器日志可能用 `labels."ate.actor.uid"`，组件的 JSON 日志可能用 `jsonPayload."ate.actor.uid"`。按请求查跨组件记录可改用 `jsonPayload.trace_id`，保留原来的范围过滤。先查一条导出的记录，确认字段在哪里。

定位单个 actor 时，在日志中查带 `ate.actor.uid` 的使用事件；汇总趋势时再按模板或池归组。不要把 actor ID 放进指标标签。要让应用自己的日志也能按 trace ID 查到，应用必须把收到的 trace 上下文写进日志。

```takeaways
- 用 trace ID 关联 worker 与节点记录。
- 以节点记下的总耗时为分母，定位最慢的恢复阶段。
- 跨 worker 追同一 actor 用 UID，跨组件追同一次请求用 trace ID。
- 找不到存储的 trace 时，先查采样和导出设置。
```

来源：capture/lab/C-resume-vs-size/lifecycle-o500.log, capture/lab/C-resume-vs-size/33-atelet-upload-detach.log, capture/lab/C-resume-vs-size/32-object-store.tsv; docs/guides/observability.md, docs/metrics/registry/events.yaml, cmd/kubectl-ate/internal/cmd/actor.go, cmd/kubectl-ate/internal/cmd/actor_test.go, internal/ateclient/builder.go, api/ateapi/v1/ateapi.proto and api/ateapi/v1/ateapi_grpc.pb.go at v1.0.0; Cloud Logging query language, 上游于 2026-12-18 核对。
