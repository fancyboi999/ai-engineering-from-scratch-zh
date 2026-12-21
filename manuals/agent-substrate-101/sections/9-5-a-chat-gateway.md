# 聊天网关：一轮对话何时算完成

> 采集记录里的 16 轮对话都返回了 HTTP 200，却有 4 轮超过 1 秒。

路由器把请求转给 actor 之后，用户还在等。actor 可能要等 worker、恢复状态、调用模型，再把回复写进 SQLite。只在路由转发成功时记一笔，会把这些等待漏掉。

读完本节，你能选定网关的计时起止点、离线回放会话，并从指标中区分按时、晚到和失败的轮次。

## 先定时限，再看结果

以 1 秒为例。在网关转发有效的 `POST /chat` 时开始计时，完整读到 actor 响应时结束。这段时间包含等待 worker、恢复、模型调用和写入，不含用户到网关的网络耗时。

| 结果 | 判断条件 |
|---|---|
| `on_time` | HTTP 200，耗时不超过 1 秒。 |
| `late` | HTTP 200，耗时超过 1 秒。 |
| `failed` | 非 200、连接失败或请求超时。 |

五秒后返回 503，也只计一次失败。`/note` 不是聊天请求，不纳入统计。如果用流式回复，另记首 token 时间。

## 离线回放两段会话

从课程仓库根目录执行下面的命令。只需要 Python 3 和标准库，不连接集群或模型。回放读取原客户端计时，不发网络请求，也不把网关开销加到旧记录上。

```bash
cd manuals/agent-substrate-101/capture/demos/turn-gateway
runs=../../lab/N-demos/stateful-agent
python3 gateway.py --replay "$runs/session-memory.tsv"
python3 gateway.py --replay "$runs/session-volumes.tsv"
python3 -m unittest -v
```

数据来自 [有状态 agent actor](#s-a-stateful-agent-actor) 一节：上游在第二台 x86 来宾机（16 vCPU、31 GB）记录两段会话，每种环境各一段。

| 会话 | 按时完成 | 晚到 | 失败 | 按时占比 |
|---|---:|---:|---:|---:|
| Memory | 8 | 0 | 0 | 8 / 8 |
| Volumes | 4 | 4 | 0 | 4 / 8 |

用下面的命令找出超过时限的轮次。只看步名、状态码和时间，第四列是对话文本，不输出。

```bash
awk -F '\t' '$1 ~ /^turn / && $2 == 200 && $3 > 1 {print $1, $2, $3}' \
  "$runs/session-volumes.tsv"
```

首次启动和三次挂起后恢复都错过了时限，四轮热请求都按时完成。先为启动路径计时。记录使用的是模拟模型，不能直接拿这组数字给真实用户定目标。

```figure
id: fig-9-5
kind: comparison
title: 两段会话的八轮对话是否在 1 秒内完成
claim: Volumes 会话的四次晚到都发生在启动路径：首次创建一次，挂起后恢复三次。
caption: 每行比较两段会话中的同一步，单位为秒。来源：capture/lab/summary/demos-x86.json。
```

## 在本机试一次成功和失败

在演示目录启动网关。它绑定 `127.0.0.1`，使用同一进程里的模拟 actor；不运行集群命令，不保存消息，不发起外部请求。若端口被占用，换一个空闲端口，或传入 `--listen 0` 让系统分配，以终端打印的端口为准。

```bash
python3 gateway.py --demo --listen 8090
```

保持网关运行，在另一个终端执行：

```bash
curl -sS -H 'Content-Type: application/json' \
  -d '{"message":"hello"}' http://127.0.0.1:8090/chat
curl -si -H 'Content-Type: application/json' \
  -d '{"message":"demo-failure"}' http://127.0.0.1:8090/chat
curl -fsS http://127.0.0.1:8090/metrics
```

模拟 actor 用普通消息返回 200，用 `demo-failure` 返回 503。查看 `/metrics`：失败应计一次，三个计数相加应为 2。无效输入和指标读取不会计入聊天回合。试完在启动网关的终端按 Ctrl+C。

演示只把消息内容传给模拟 actor。真实系统应服务端认证用户并查找对方有权访问的 actor；用户提交的 header 不能指定目标。actor 请求模型又是另一条权限边界，见 [凭据注入](#s-credential-injection) 和 [EgressPolicy 与默认拒绝](#s-egresspolicy-and-default-deny)。如果响应丢失，写入可能已经成功。演示不自动重试。

## 用按时比例做告警

`/metrics` 返回 Prometheus 文本。每种结果用一个计数器，别把 prompt、用户或 actor 名写成标签。分子只看 `on_time`，分母是所有已登记的轮次，失败也在内。

```promql
sum(rate(agent_turns_total{outcome="on_time"}[10m]))
/
sum(rate(agent_turns_total[10m]))
```

这段查询假设所选数据仅来自一个目标。若目标是 99% 按时完成，可以在这项比例连续 5 分钟低于 0.99、且窗口内至少有 100 轮时告警。流量门槛要按实际请求量选；没有请求时分母为零，不表示全部按时。采集丢失也应单独检查。

告警触发后，先看 [WorkerPool 指标](#s-workerpool-metrics) 上有没有排队，再沿 [一条轨迹](#s-actor-logs-and-traces) 找慢在哪一步。若 actor 已经在运行，先分别测模型调用和数据库写入，别直接扩 worker 池。

```takeaways
- 每轮只记一个结果，按时比例的分母包含失败。
- 把首次启动、挂起恢复和热请求分开看。
- 用用户身份在服务侧解析 actor，把模型地址留在受控配置里。
- 看按时比例前，先排除低流量与采集丢失。
```

来源：capture/demos/turn-gateway/gateway.py、capture/demos/turn-gateway/test_gateway.py、capture/demos/stateful-agent/agent.py、capture/lab/N-demos/stateful-agent/session-memory.tsv、capture/lab/N-demos/stateful-agent/session-volumes.tsv、capture/lab/summary/demos-x86.json；v1.0.0 的 docs/guides/network-egress.md、docs/guides/observability.md。
