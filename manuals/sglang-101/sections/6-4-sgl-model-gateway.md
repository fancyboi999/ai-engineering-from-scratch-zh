# sgl-router 与缓存感知路由

> 运行多台服务器时，路由器决定缓存命中率，因此应将每段对话送回已经持有其前缀的服务器。

你启动第二台服务器，希望容量翻倍。吞吐量上升，长对话的首 token 时间却变差。每台服务器都有自己的 KV 缓存，聊天第 5 轮却落到没见过前 1 至 4 轮的服务器，它就要重新 prefill 整段历史。[第 3.4 节](#s-prefix-friendly-prompts)测量了单服务器前缀未命中的代价。忽略前缀的路由器会主动制造这种未命中。

读完本节，你能解释 `sgl-router` 如何为每个请求选择服务器。你也能按流量选择路由策略，并检查 router 能否保持命中率。

**实测版本：SGLang 1.0.0。** 本节对 router 的观察来自我们在 L4 上用 SGLang 1.0.0 和 `sgl-router` 0.1.0 的运行。

## 请求在两个位置被路由 {#s-sgl-model-gateway-two-places-where-requests-get-routed}

SGLang 在两个位置路由请求，默认行为不同。

**单服务器内部：** `--dp-size` 大于 1 时，数据并行控制器把请求交给各副本。其默认方法 `auto` 在非分离模式下解析为 `round_robin` {{code}}。轮询忽略前缀，如[图 6.1b](#fig-6-1b)所示。

**多服务器前方：** `sgl-router` 是独立的 Rust 程序，向多台 SGLang 服务器路由 {{code}}。0.1.0 版是 SGLang 1.0 的 router，在 PyPI 上名为 `sgl-router`，SGLang 1.0 镜像也已包含它。它取代了 `sgl-model-gateway`，1.0 已从仓库中移除后者。0.5 系列使用那个网关，本节最后一部分说明有哪些变化。

一份实践报告展示了差异。Jarvislabs 发现，默认路由依次把请求发往下一张 GPU，不考虑对话缓存的位置 {{field Jarvislabs 2026-08}}。

他们的流量中，23% 的输入 token 被重复计算。增加一个将对话固定到同一 GPU 的请求头后，缓存命中率从 64.7% 提升至 92.1%，TTFT 中位数减半。[文章](https://jarvislabs.ai/blog/managed-endpoints)没有指出哪个组件执行轮询。服务器内部的默认行为符合其描述。

## 启动 router {#s-sgl-model-gateway-start-the-router}

router 需要模型名和服务器地址。每台 SGLang 服务器都用 `--kv-events-config` 启动，让它发布 KV 缓存的变化。`cache_aware` 策略根据这些事件构建前缀树 {{code}}。

```bash
CUDA_VISIBLE_DEVICES=0 sglang serve --model-path Qwen/Qwen3-8B --port 31000 \
  --kv-events-config '{"publisher":"zmq","endpoint":"tcp://*:5557","topic":"kv"}'
CUDA_VISIBLE_DEVICES=1 sglang serve --model-path Qwen/Qwen3-8B --port 32000 \
  --kv-events-config '{"publisher":"zmq","endpoint":"tcp://*:5567","topic":"kv"}'
pip install "sgl-router==0.1.0"
sgl-router --model-id Qwen/Qwen3-8B --host 127.0.0.1 --port 30000 \
  --worker-urls http://127.0.0.1:31000 http://127.0.0.1:32000 \
  --chat-routing reorg --policy cache_aware
```

两台服务器分别运行在两张 GPU 上，本例为 GPU 0 和 GPU 1，每条命令在各自的终端中运行。`--model-id` 是必填项，必须与服务器提供的模型名一致，router 会按该名称加载分词器。客户端把请求发往 30000 端口；服务器能提供服务之前，router 对 `/readyz` 返回 503 {{code}}。

我们在 L4 节点上用 SGLang 1.0.0 运行了 `sgl-router` 0.1.0，前面是两台 Qwen3-0.6B 服务器，每张 GPU 一台。不加 `--model-id` 时，router 拒绝启动。两台服务器都没有 `--kv-events-config`。使用 `--policy cache_aware` 时，router 为每台服务器记录一次下面这行日志，然后按负载路由：

```listing
title: 服务器没有 KV 事件时的 router 日志
source: capture/gpu/out-l4/smoke-1.0/router.txt
lang: text
note: cache_aware 运行中 router 日志的一行，SGLang 1.0.0 与 sgl-router 0.1.0，省略时间戳。
---
… INFO sgl_router::state::kv_events::index: kv-events: worker is not publishing; cache-aware routing disabled for this worker worker_url=http://127.0.0.1:30011
```

所以使用 `cache_aware` 时，每台服务器都必须设置 `--kv-events-config`。缺少它，router 照样启动、照样应答，唯一的迹象就是启动时的这行日志。

**停止 router。** 收到 SIGTERM 后，`sgl-router` 会保留端口并继续应答 30 s，即 `--shutdown-drain-secs` 的默认值。我们的运行中，排空期间在同一端口启动第二个 router，报错 `Address already in use`。等旧进程退出后再在同一端口启动新 router，或者换一个端口。pod 的宽限期应大于排空时间加上最长请求的时间，并通过 `--termination-grace-secs` 把这段时间告诉 router {{code}}。

## cache_aware 如何选择服务器 {#s-sgl-model-gateway-how-cache-aware-picks-a-server}

router 会对每个请求分词，并为每台服务器维护一棵 token 前缀的 radix tree。这棵树根据服务器的 KV 事件构建，包括驱逐事件 {{code}}。因此，树跟踪的是每台服务器当前持有的内容，而不只是 router 把文本发到了哪里。

`cache_aware` 优先选择持有 prompt 最长缓存前缀的服务器。匹配长度至少要达到 `--cache-affinity-min-matched-tokens`，默认 1,024 token {{code}}。没有服务器满足条件，或首选服务器未通过准入时，策略在其余服务器中使用 `power_of_two`。`power_of_two` 随机抽取两台服务器，选负载较低的那台。

`--affinity-mode` 决定亲和性能在多大程度上压过负载。默认值 `prefer` 只要首选服务器通过准入，就把请求发给它。`balanced` 还会再抽一台服务器，首选服务器明显更忙时就改发过去 {{code}}。

## 关键设置 {#s-sgl-model-gateway-settings-that-matter}

| 参数 | 默认值 | 作用 |
|---|---|---|
| `--model-id` | 无，必填 | router 服务并用于分词的模型名 |
| `--worker-urls` | 无 | 服务器地址，角色和端口从各自的 `/server_info` 读取 |
| `--chat-routing` | `legacy` | `reorg` 是 router 文档描述的路由路径 |
| `--policy` | `round_robin` | `reorg` 下为 `power_of_two`；还支持 `random`、`load_based`、`cache_aware`、`session_aware`、`sticky` 等 |
| `--cache-affinity-min-matched-tokens` | 1024 | 赢得亲和性所需的最短 token 匹配 |
| `--affinity-mode` | `prefer` | `balanced` 在负载与亲和性之间权衡 |
| `--retry-max-attempts` | 1 | 每个请求的派发次数，因此默认不重试 |
| `--request-timeout-secs` | 300 | 上游超时，限制流式聊天的首 token 时间 |
| `--cb-threshold` | 3 | 连续失败多少次后打开服务器的断路器 |
| `--port` | 30000 | router 端口，同时提供 `/metrics` |
| `--shutdown-drain-secs` | 30 | 收到 SIGTERM 后 router 继续服务的秒数，期间 `/readyz` 返回 503 |

默认值均来自 SGLang 1.0.0 中 `sgl-router` 0.1.0 的源码 {{code}}。router 端口默认 30000，与 SGLang 服务器的默认端口相同，因此要给服务器换用其他端口。

## 我们的建议 {#s-sgl-model-gateway-our-position}

聊天和 agent 流量的各轮共享长前缀，使用 `cache_aware`，并用 `--kv-events-config` 启动服务器。缺少它，策略没有可匹配的树，只能按负载路由。prompt 各不相同的批处理流量使用 `power_of_two` 或 `round_robin`，因为共享前缀不足 1,024 token 的 prompt 本来也得不到亲和性。不要将多轮流量放在默认轮询的服务器内 `--dp-size` 后面。改为在 router 后运行独立服务器，或设置其他 `--load-balance-method`。

SGLang 团队在 v0.4 引入缓存感知路由器 {{team 2024-12}}。团队报告吞吐量最高达到 1.9 倍，命中率达到 3.8 倍。这是他们用当时的路由器、在自身负载下得到的数字。你应测量修改前后的自身命中率。

## 将路由器与引擎一起固定 {#s-sgl-model-gateway-pin-the-router-with-the-engine}

一名用户报告，在 GB200 NVL72 上用 SGLang 运行 DeepSeek-R1 时，吞吐量退化两倍（[issue #22095](https://github.com/sgl-project/sglang/issues/22095)）。退化实际来自 SGLang 外部的路由器。同一 SGLang 构建下，Dynamo router 0.8.1 为每秒 132,140 token，1.0.0 为 69,767。应将路由器和引擎作为一个系统测试，并固定两者版本。

第二起事故说明路由会与服务发现相互影响。采用分离模式和 Kubernetes 服务发现时，`cache_aware` 报错 `Failed to select prefill/decode worker`，用户改用轮询（[issue #10608](https://github.com/sgl-project/sglang/issues/10608)）。这份报告早于 `sgl-router` 0.1.0。依赖一种策略前，先测试自己的具体部署模式。

## 与 0.5 网关相比有何变化 {#s-sgl-model-gateway-what-changed-from-the-0-5-gateway}

直到 0.5.22，router 都是 `sgl-model-gateway`，用 `python -m sglang_router.launch_router` 启动。它的 `cache_aware` 策略保存的是请求字符的树，而不是 token。它只记录把文本发到了哪里，从不询问服务器还持有什么。所以服务器可能已经驱逐了前缀，网关仍把下一轮发过去。在那个版本里，树只是估计。图 6.4 展示网关如何选择服务器。

```figure
id: fig-6-4
kind: decision
title: 0.5.22 网关如何选择服务器
claim: 0.5.22 网关先检查负载均衡，只有请求文本超过 30% 匹配时，才将请求发往匹配最长的服务器。
caption: 从上往下读。琥珀色框表示判断，蓝色框表示结果，两种结果都会将请求文本插入树。默认值来自 v0.5.22 的网关命令行。SGLang 1.0 的 sgl-router 不按这种方式工作。
```

`sgl-router` 在启动时拒绝网关参数，包括 `--cache-threshold`、`--balance-abs-threshold`、`--balance-rel-threshold`、`--eviction-interval`、`--max-tree-size` 和 `--prometheus-port` {{code}}。

它也拒绝 `--pd-disaggregation`、`--prefill` 和 `--decode`，因为它从 `/server_info` 读取每台服务器的角色。SGLang 1.0 镜像中的 router 会在报错里给出替代参数，PyPI 上的 0.1.0 包则不会。在我们的节点上，它停在 `unexpected argument '--cache-threshold' found`，并建议 `--cb-threshold`，而这是含义完全不同的断路器参数。发布说明也指出，网关的部分功能尚未进入 `sgl-router`。

## 要测量什么 {#s-sgl-model-gateway-what-to-measure}

变更策略前后，用[第 5.2 节](#s-the-metrics-endpoint)的指标比较每台服务器的 `sglang:cache_hit_rate`。查看 router 自身端口上的 `/metrics`，观察重试和断路器打开情况。TTFT 上升且命中率下降，表示请求不再到达持有其前缀的服务器。KV 事件可能延迟到达，所以共享一个新前缀的突发请求可能分散到多台服务器。生产网关的更多内容见 [AI 网关课程](phases/17-infrastructure-and-production/19-ai-gateways)。

```takeaways
- 聊天流量应将多台 SGLang 服务器放在采用 cache_aware 的 sgl-router 后。
- router 使用 cache_aware 时，每台服务器都用 --kv-events-config 启动。
- 多轮对话避免使用服务器内部轮询数据并行。
- prompt 不共享长前缀时，使用 power_of_two 或 round_robin。
- 检查服务器的 sglang:cache_hit_rate，不能只看路由决策。
- 一起测试并固定路由器和引擎。
```

来源：capture/gpu/out-l4/smoke-1.0/router.txt、sgl-router/src/config/cli.rs、sgl-router/src/config/types.rs、sgl-router/src/config/gateway_flags.rs、sgl-router/src/discovery/static_urls.rs、sgl-router/Cargo.toml、sgl-router/README.md 和 sgl-router/EXAMPLES.md、python/sglang/srt/arg_groups/fields/observability.py (kv_events_config)、python/sglang/srt/arg_groups/serving_hook.py (handle_load_balance_method) 和 python/sglang/srt/managers/data_parallel_controller.py，均为 v1.0.0；SGLang v1.0.0 发布说明（sgl-router 取代 sgl-model-gateway）；v0.5.22 的 sgl-model-gateway/src/main.rs 和 sgl-model-gateway/src/policies/cache_aware.rs，用于网关与图 6.4。PR #14312，issue #22095 和 #10608。Jarvislabs，Managed Endpoints，2026-08-26。LMSYS，SGLang v0.4，2024-12-04。
