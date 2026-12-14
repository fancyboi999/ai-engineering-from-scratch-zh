---
id: router-decides-hit-rate
title: 第二个副本让前缀缓存失效
card: cost-capacity
kind: design
level: 3
roles: [inference-engineer, applied-ai-engineer]
rounds: [system-design, ml-depth]
tags: [routing, prefix-cache, replicas, session-affinity]
minutes: 15
lessons: [phases/17-infrastructure-and-production/19-ai-gateways]
manuals: [sglang-101#s-sgl-model-gateway, vllm-101#s-run-vllm-on-kubernetes]
practice: []
cheatsheet: [sglang-serving, llm-routing-gateways, gpu-kubernetes]
related: [cost-capacity/hit-rate-gauge-lies, inference-serving/prefix-cache-order]
updated: 2026-12-05
---

你加了第二个服务副本，想把容量翻倍。吞吐上去了，长聊天会话的首 token 时间却变差了，两台服务器的缓存命中率都下降了。请解释原因，并设计路由，让第二个副本不再抵消缓存的效果。

## Short answer

每个副本都有自己的 KV cache，路由器如果随机或轮流分发请求，就会把一段聊天的第五轮发给从没见过第一到第四轮的副本。那个副本要把整段历史重新 prefill 一遍。用缓存感知的策略把每段对话送回持有它前缀的副本，比如 SGLang 1.0 `sgl-router` 里的 `--policy cache_aware`，它要求引擎发布 KV 事件。然后在服务器本身读命中率，因为路由器看到的信息可能滞后，也可能漏掉某个事件。

## Full answer

### 机制

普通的 Kubernetes Service 随机分发请求。SGLang 服务器内的数据并行控制器默认用轮询，不考虑前缀。无论哪种，一段对话的各轮都会落到不同的副本上，每个副本都在计算另一个副本已经持有的历史。SGLang 手册里的一份现场报告测出了损失：逐轮路由时，23% 的输入 token 被重新计算。加了一个把每段对话固定到一块 GPU 的请求头后，缓存命中率从 64.7% 升到 92.1%，首 token 时间的中位数减半。

### 缓存感知路由器怎样选服务器

SGLang 1.0 用 `sgl-router` 0.1.0 在服务器之间路由。它是一个 Rust 路由器，取代了 0.5 系列的 `sgl-model-gateway`。它需要 `--model-id`，默认策略是 `round_robin`，所以不带 `--policy cache_aware` 启动的路由器会忽略前缀。文档里的启动命令加了 `--chat-routing reorg --policy cache_aware`。

`cache_aware` 会对请求分词，优先选择持有最长缓存前缀的服务器，最小匹配长度由路由器的一个参数设定。它的前缀树由各服务器发布的 KV 事件构建，淘汰事件也包括在内。服务器只有在带 `--kv-events-config` 启动时才会发布这些事件。没有这个参数，路由器就没有可匹配的树。

负载检查围绕着匹配进行。达到准入上限的服务器会被跳过。没有偏好的服务器时，路由器在随机抽取的两台服务器中选负载较低的一台。加上 `--affinity-mode balanced` 后，如果偏好的服务器比另一台负载高出很多，路由器也会离开它。没有负载检查的前缀优先策略，会把所有长对话都堆到一台热点服务器上。

### 这棵树跟着服务器走，但有滞后

0.5 的网关记录的是它把文本发到了哪里，从不问服务器现在还持有什么。1.0 的路由器会读取每台服务器存入和淘汰了什么。仍有两处缺口。共享冷前缀的突发流量可能在第一个事件到达之前就已分散出去。ZMQ 还会在发布端的高水位线处丢事件，丢掉一条移除事件后，路由器会把已经不在的块记在这台服务器名下。给 `--kv-events-config` 加上 `replay_endpoint`，路由器就能重新取回丢掉的事件。要在服务器本身上检查命中率，用它们的计数器在一个窗口上计算，不能只看路由决策。

### 按流量选策略

聊天和 agent 流量的各轮共享很长的前缀，用缓存感知路由。prompt 各不相同的 batch 流量，用二选一（power-of-two）或轮询策略，因为没有缓存前缀超过最小匹配长度的 prompt 本来就没有亲和性。不要把多轮对话流量放在默认轮询的服务器内数据并行后面。

### vLLM 这一层里的同一个思路

vLLM 手册列出了一些读取引擎指标来选择副本的路由器，其中一个还读取引擎用 `--kv-events-config` 发布的 KV cache 事件，让请求去到持有它前缀的副本。production stack 的路由器把一个会话固定在一个副本上。用网关课程的说法，这是下沉了一层的提供商路由：AI 网关在提供商之间路由，引擎路由器在副本之间路由。

### 把路由器和引擎一起固定版本

SGLang 手册记录过一次事故：同一个引擎构建，配一个版本的路由器跑出每秒 132,140 个 token，配下一个版本只有 69,767。把路由器和引擎当作一个系统做基准测试，并固定两者的版本。

## Follow-ups

- **Level 3:** 为什么路由器先检查负载均衡，再看前缀匹配？ Expected: 前缀优先的策略会把所有长对话都送到一台热点服务器。准入上限会跳过已满的服务器，均衡亲和性会离开负载高出很多的偏好服务器。
- **Level 3:** 哪类流量不该用缓存感知策略？ Expected: prompt 各不相同的 batch 流量。没有 prompt 能达到最小匹配长度，基于负载的策略能用更少的状态做同样的事。
- **Level 4:** 路由器一直把某台服务器的对话路由给它，它的命中率却还是很低。为什么？ Expected: 路由器的树来自 KV 事件，而 ZMQ 会在高水位线处丢事件。丢掉一条移除事件后，路由器会把已淘汰的块记在这台服务器名下，请求到了也要 prefill。加上 replay endpoint，并读服务器自己的计数器。
- **Level 4:** 你升级了路由器，没动引擎。要测什么？ Expected: 把路由器和引擎当作一个系统，测吞吐和命中率，因为在一次已报告的事故中，光是换路由器就让吞吐减半。

## Wrong answers

- "加一个副本，每台服务器的命中率不会变。" 每个副本都有自己的缓存，随机路由会把每段对话拆到两个副本上。
- "按用户 ID 哈希到一台服务器就完事了。" 这能把用户留在一台服务器上，但不管负载。带准入上限的缓存感知路由器会把负载从热点服务器移走，所以一个重度用户不会把一个副本压满而得不到任何缓解。
- "不用路由器，打开服务器内的数据并行。" 它默认用轮询，不考虑前缀，而这正是你要解决的问题。

## Taught in

[SGLang 101 的模型网关一节](../../../manuals/sglang-101/sections/6-4-sgl-model-gateway.md)讲解用 `sgl-router` 做缓存感知路由，以及那份现场报告，[vLLM 101 的 Kubernetes 一节](../../../manuals/vllm-101/sections/6-4-run-vllm-on-kubernetes.md)列出读取引擎指标和缓存事件的路由器，[AI 网关课程](../../../phases/17-infrastructure-and-production/19-ai-gateways/)把路由放在网关的各项功能中介绍。
