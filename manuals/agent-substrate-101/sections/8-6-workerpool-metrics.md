# WorkerPool 指标

> 一个 worker 就算还空着 999 个 actor 名额，只要 CPU 已分完，就接不下一个需要 CPU 的 actor。

两台 worker 都显示 `partial`。第三个 actor 等了约五秒，调用方收到 503。该放宽 actor 数量上限、多等一会儿，还是加一台 worker？

读完本节，你能认出真正缺的是哪种资源，并判断扩容赶不赶得上请求的等待时限。

## 先查已预留资源

在课程仓库根目录执行下面的命令。它只读取[请求等待记录](#s-request-parking)，不连接集群。先猜一下：再来一个需要 1 CPU 的 actor，放得下吗？

```bash
cd manuals/agent-substrate-101
cd capture/lab/I-capacity
awk '$2 == "parking" {print $4, $5, $6}' 14-workers-full.txt
cat 13-parking-trace.tsv
```

```listing
title: 等待池里的两台 worker
source: capture/lab/I-capacity/14-workers-full.txt
lang: text
note: 只保留 actor 名额、CPU 和内存，省略下方的 actor 表。
---
… ACTORS   CPU(MILLICORES)   MEMORY …
… 1/1000   1000/1000         512Mi/960Mi …
… 1/1000   1000/1000         512Mi/960Mi …
```

每台还有 999 个 actor 名额，但可用 CPU 都是 0；内存各剩 448 MiB，也不足以再放一个需要 512 MiB 的同规格 actor。CPU 的 1000 millicores 相当于 1 CPU。

上游在 24 vCPU、47 GB 的 x86 虚拟机上记录了两次访问 `p3`：第一次 5.06 秒后失败；第二次等候期间挂起 `p1`，2.65 秒后完成。提高 actor 数上限解决不了这次容量不足。

```figure
id: fig-8-6
kind: decision
title: p3 什么时候能开始运行
claim: 挂起 p1 后，一台 worker 空出 1 CPU 和足够的内存，等候中的 p3 才有位置。
caption: 两行从同样的 worker 配置出发；第二行才释放了已预留的资源。来源：capture/lab/I-capacity/14-workers-full.txt 和 capture/lab/summary/parking-x86.json。
```

## 同一批 worker 不要重复计数

读下面的 PromQL 时，假定查询范围是一个集群。拿已经保存的监控数据分析时，先看 `up{app="ate-api-server"}`：每个预期目标应有一条值为 1 的时间序列。查不到时先核对采集目标和标签，不能从空结果推断池里没有 worker。

```promql
avg by (ate_workerpool_namespace, ate_workerpool_name,
        ate_sandbox_class, ate_worker_state) (
  ate_workerpool_workers
)
```

每个 API 副本观察的都是整个池 {{code}}。拿两条模拟观测作对照：一个副本看到两台 `idle`；另一个刷新早一点，看到一台 `idle`、一台 `partial`。把两个副本相加会得到四台；按状态取最大值再相加会得到三台；分别取平均则是 1.5 台 `idle` 和 0.5 台 `partial`。小数说明观测暂时不一致，两个副本各自看到的总数都是二。

将池所属命名空间和池名一起分组。抓取目标的 Pod `namespace` 可能是 `ate-system`，而池属于 `ate-demo-counter`。

| 状态 | 能判定什么 |
|---|---|
| `idle` | 暂无 actor；还要确认 worker 的资源上限能容纳下一位。 |
| `partial` | 有空名额；仍需检查 CPU 和内存。 |
| `at_capacity` | actor 名额已满。 |
| `unschedulable` | 调度器不能在这里放置 actor；检查注册和 worker 状态。 |

若历史指标来自共享后端，先把范围限定在同一个项目、位置和集群。采集器可能保留点号，例如 `{"ate.workerpool.workers"}` 和标签 `ate.worker.state`。以实际指标名为准 {{docs}}。

## 路由请求另算一笔

下面的查询按结果和唤醒方式统计每秒新路由尝试。计算速率至少需要两个采样点。本节保留查询作为读法参考，不发请求，也不启动 Prometheus。

```promql
sum by (ate_router_outcome, ate_router_resume) (
  rate(atenet_router_route_duration_seconds_count{
    app="atenet-router"
  }[5m])
)
```

`triggered` 表示请求发起并等到了成功激活；`joined` 表示请求共享已有的激活操作；`none` 表示 actor 已在运行；`unknown` 表示唤醒没有完成。交叉查看路由结果，尤其是 `no_capacity`。路由成功后，应用仍可能报错。

要读唤醒耗时的 P95（约 95% 的操作不超过该值，单位为秒），先合并直方图桶，再取分位数。`le` 是桶的上界，必须保留。查询也统计失败的尝试；延迟下降时先看看失败数有没有上升。

```promql
histogram_quantile(0.95,
  sum by (le) (
    rate(ate_actor_lifecycle_operation_duration_seconds_bucket{
      ate_actor_operation_name="resume"
    }[5m])
  )
)
```

查询不包括遇到已运行 actor 的请求 {{code}}。没有操作的时间段可能得不出分位数；查具体某次慢请求时，去看 [Actor 日志与 trace](#s-actor-logs-and-traces)。

## 判断是否值得扩容

`atenet_router_parking_active` 统计路由器里正在等待的请求，指标没有 pool 标签 {{code}}。十次请求可能全在等同一个 actor 唤醒，也可能各等一个；按请求数加 worker 会放大前一种需求。

在 actor 规格相同的池里，把已经运行和等待分配的 actor 一起去重，重试不再加一次。每台能装几个，用 [WorkerPool 容量规划](#s-sizing-a-pool) 的方法算。

```python
from math import ceil

running = {"p1", "p2"}
waiting = ["p3", "p3", "p3", "p4"]
places_per_worker = 1
demand = len(running.union(waiting))
print(ceil(demand / places_per_worker))
```

这组示例需要四台 worker；如果等待列表里全是 `p3`，则只需三台。只汇报每个池的聚合数字，不把 actor 名放进指标标签。

WorkerPool 有 Kubernetes `scale` 子资源 {{code}}。如果另外接 HPA，应用得先算出 `required_workers`，由适配器对每个池恰好暴露一条序列。Substrate 不会生成这个指标。目标设为 `AverageValue: 1` 时，四个单位的需求对应四副本的期望值，实际调整仍受控制器上下限和容差影响。上线前还要先验证[移除 worker 会发生什么](#s-a-failure-drill)，不要把演算当成扩缩容实测。

| 观测 | 下一步 |
|---|---|
| `spec.replicas` 长时间高于 `status.readyReplicas` | 先查 Pod 事件、节点余量与配额。 |
| 就绪的 worker 比注册到 API 的多 | 查注册过程和 sandbox class。 |
| worker 到位时调用方已经超时 | 为下一波流量留出就绪余量，或在客户端排队。 |

这版 Substrate 的 kind 安装示例附带的 Prometheus 配置未采集控制器的期望数和就绪数 {{docs}}。有 WorkerPool 对象快照，就核对上表的两个字段；若后端已收到控制器指标，则对照 `ate.workerpool.desired_workers` 和 `ate.workerpool.ready_workers`。接入自动扩容前，量一量「需求变化到 worker 完成注册」是否短于五秒。

```takeaways
- 逐台核对 CPU、内存和 actor 名额。
- 同一集群内按池、sandbox class 和状态对 API 副本取平均，再汇总。
- 每个池按不同的待分配 actor 计量，不按等待请求数计。
- 把 worker 注册耗时与调用方实际能等多久放在一起看。
```

来源：capture/lab/I-capacity/12-pool-spec.yaml, capture/lab/I-capacity/13-parking-trace.tsv, capture/lab/I-capacity/14-workers-full.txt, capture/lab/summary/parking-x86.json; docs/guides/observability.md, docs/metrics/registry/metrics.yaml, cmd/ateapi/internal/controlapi/metrics.go, cmd/atenet/internal/router/ingress/metrics.go, internal/e2e/collector_metrics_test.go, manifests/ate-install/kind/prometheus.yaml, manifests/ate-install/atenet-router.yaml and manifests/ate-install/generated/ate.dev_workerpools.yaml at v1.0.0; Kubernetes Horizontal Pod Autoscaling, Google Cloud PromQL for Cloud Monitoring, 上游于 2026-12-18 核对。
