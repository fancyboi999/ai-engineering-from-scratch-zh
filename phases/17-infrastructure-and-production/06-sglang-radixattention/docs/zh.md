# 前缀缓存推理服务——RadixAttention 与 KV 复用

> 把 KV cache 视为存放在 radix 树中的一等可复用资源后，调度方式也随之变化。vLLM 的默认策略是 FCFS（先到先服务），而缓存感知调度器会优先服务共享前缀更长的请求，本质上是一次深度优先的 radix 遍历，让热分支常驻 HBM。SGLang 正是围绕这个思路构建推理服务的引擎，不过它出厂的默认策略是 `fcfs`，要按最长前缀调度需要加 `--schedule-policy lpm`（对照 SGLang v1.0.0，2026 年 12 月）。它的论文报告，在各项基准任务上吞吐最高达 2023 年基线系统的 6.4 倍，缓存命中率在 50% 到 99% 之间。SGLang 的文档称它运行在 400,000 多块 GPU 上。坑在于：当前缀顺序不一致时，这份收益会消失，顺序才是工程师手里的杠杆。

**类型：** Learn
**语言：** Python、TypeScript（标准库，一个玩具级 radix 树缓存 + 缓存感知调度器）
**前置要求：** 阶段 17 · 04（推理服务引擎内部机制）、阶段 14（Agentic RAG）
**预计时间：** ~75 分钟

## 学习目标

- 画出 RadixAttention：前缀怎么存在一棵 radix 树里，KV block 怎么在挂在同一分支下的序列之间共享。
- 解释缓存感知调度，以及为什么 FCFS 对 prefix 重的流量是错的。
- 给定前缀缓存命中率和 prompt 长度分布，算出一个工作负载的预期加速比。
- 说出让那个 6.4 倍数字成真、而不是白白错失的 prompt 排序纪律。

## 问题背景

没有前缀缓存的推理引擎，会把每个请求的 prompt 当成不透明的。哪怕 5,000 个 RAG 请求全都以相同的 2,000 token 系统 prompt 加相同的检索前言开头，它也会把那 2,000 token 的前缀 prefill 5,000 次。GPU 一遍又一遍做着同样的活儿。2023 年 SGLang 发表时，开源推理服务就是这个状态。vLLM 自 v0.4.0（2024 年 3 月）起就有了 Automatic Prefix Caching，现在的 vLLM 对支持的模型默认开启它。

观察到的现象是：agentic 和 RAG 工作负载里的 prompt 几乎总是共享长前缀。系统 prompt、工具 schema、few-shot 示例、检索头、对话历史 —— 都在请求间重复。如果你把那个前缀的 KV cache 存一次再复用，你就不用再 prefill 它了。

RadixAttention 正是这么做的。token 被索引进一棵 radix 树；每个节点拥有它从根到该节点这条路径上 token 序列的 KV block。新请求走这棵树：任何 token 匹配的节点都复用该节点的 KV block。prefill 成本变得正比于"新"的后缀，而不是整个 prompt。

挑战在调度。如果两个请求共享一个 2,000 token 的前缀，第三个只共享该前缀的 200 token，你想把那两个长共享的请求放在一起服务，好让长前缀留在 HBM 里。FCFS 干的是反的 —— 它服务先到的那个，可能在下一个长前缀请求到来之前就把热分支驱逐掉。

## 核心概念

### radix 树作为 KV 索引

一棵 radix 树（紧凑 trie）存 token 序列。每个节点拥有一个 token 区间和为该区间算出的 KV block。子节点把序列延长一个或多个 token。

```
root
 |- "You are a helpful assistant..."  (2,000 个 token, 124 个 KV block)
      |- "Context: <doc A>..."        (500 个 token, 31 个 block)
           |- "Question: Alice..."    (80 个 token, 5 个 block)
           |- "Question: Bob..."      (95 个 token, 6 个 block)
      |- "Context: <doc B>..."        (520 个 token, 33 个 block)
```

一个新请求带着 系统 prompt + "Context: <doc A>" + "Question: Carol" 进来。调度器走树：系统前缀匹配（复用 124 个 block），doc-A 分支匹配（复用 31 个 block），然后只为 "Question: Carol" 分配新 block（4 个 block）。prefill 成本：4 个 block 的新 token。没有树时：160 个 block。prefill 上约 40 倍的节省。

### 缓存感知调度

如果缓存来回翻搅，radix 树支撑的复用就毫无意义。两条关键策略：

1. **深度优先分派**。从队列挑下一个请求时，偏好挂在当前运行集合同一分支下的请求。这把热分支钉住。
2. **分支级 LRU，不是 block 级**。驱逐整条分支（从使用时间最短的叶子开始）而不是单个 block，让缓存形状匹配 radix 形状。

FCFS 两条都违反。一个共享 2,000 token 的请求排在一个只共享 50 token 的请求后面，然后那条 2,000 token 的分支被驱逐去接纳那个 50 token 的。

### 你该背下来的基准数字

以下数字除最后一条外，都来自 SGLang 论文（arXiv:2312.07104），它对比的是 2023 年的基线系统。

- 在论文的各类任务上吞吐最高提升 6.4 倍：agent 控制、逻辑推理、few-shot 基准、JSON 解码、RAG 流水线和多轮聊天。
- 这些基准上的缓存命中率：50% 到 99%。缓存感知调度平均能达到最优命中率的 96%。
- 在 Chatbot Arena 上服务一个月：LLaVA-NeXT-34B 的命中率为 52.4%，Vicuna-33B 为 74.1%，使 Vicuna-33B 的首 token 延迟平均降低 1.7 倍。
- 与当前的 vLLM 相比，没有值得背下来的一手来源数字。两个引擎现在都缓存前缀，请在你自己的流量上测。
- 据 SGLang 文档，有超过 400,000 块 GPU 在运行 SGLang（2026 年 12 月查阅）。

### 排序的坑

这种量级的收益依赖一致的 prompt 模板排序。如果你的客户端在某些请求里把 prompt 拼成 `[system, tools, context, history, question]`，在另一些里拼成 `[system, context, tools, history, question]`，树就找不到共享前缀。在人看来是共享前缀的东西，对 radix 树来说是两个不同的序列。

工程师手里的杠杆：你的 prompt 模板就是一个缓存键。固定顺序。把所有不变的东西（system、tools、schema）放最前。把检索上下文放其次。把用户问题放最后。别把动态内容穿插进前缀。

论文的消融实验说明了为什么这很重要：缓存命中率越高，batch 越大，吞吐越高，延迟越低（图 8）。

一个已公开的案例：ProjectDiscovery 写道，把动态内容移出可缓存的前缀后，它的部署在一次改动里把缓存命中率从 7% 提到了 74%。这是该公司针对自身流量给出的数字，不是本课程做的测量。

### RadixAttention 哪里赢、哪里输

赢：
- RAG（相同检索前言、问题不同）。
- Agent（相同工具 schema、查询不同）。
- 带长系统 prompt 的聊天。
- 带重复前言的语音/视觉工作负载。

输（没有可复用的共享前缀）：
- 带唯一 prompt 的单次生成（代码补全、没有系统 prompt 的开放式聊天）。
- 每个请求都把唯一内容穿插进前缀的动态 prompt。

### 为什么这是调度问题，不只是 kernel 问题

你可以把 KV 复用实现成一个 kernel 技巧。SGLang 的洞见是：只有调度器把热分支留住，复用才划算。一个朴素的"有就复用"策略会在混合负载下把缓存搅来搅去。radix 树索引的调度器，才是把 kernel 技巧变成生产收益的东西。

### 与 vLLM 的相互作用

这两套系统不是严格的竞品，而且都缓存前缀。vLLM 在 v0.4.0（2024 年 3 月）通过 `--enable-prefix-caching` 加入了 Automatic Prefix Caching；在当前的 vLLM 中，对支持的模型它默认开启（对照 v0.34.0，2026 年 11 月；`--no-enable-prefix-caching` 可关闭）。两者的设计不同。vLLM 把每个 KV block 连同它之前的全部内容一起哈希，复用 prompt 开头最长的一段完整 block；它的默认调度器是先到先服务。SGLang 则把缓存索引成一棵 radix 树，它默认的 `--schedule-policy` 同样是 `fcfs`（对照 v1.0.0，2026 年 12 月）；`--schedule-policy lpm` 按最长共享前缀调度请求。对前缀复用主导的工作负载，先用 `--schedule-policy lpm` 测试 SGLang。对没有强前缀模式的通用服务，vLLM 通常是默认选择。两个都在你自己的流量上测一遍。

```figure
roofline
```

## 实际使用

[Inside an LLM Serving GPU](https://aieng-zh.cn/inside-an-llm-serving-gpu.html?workload=shared&shared=4096) 展示了一个真实的 L4 run：四组请求各有自己的 4096-token system prompt。每组第一次请求计算 prompt；只要它仍在缓存中，后续请求就只计算 128-token 的问题。关闭 radix cache 后，median first token 从 479 ms 增到 14,706 ms。

`code/main.py` 实现一个玩具级 radix 树 KV cache 加一个带两种策略的调度器：FCFS 和缓存感知。把同一个工作负载跑两遍，报告前缀缓存命中率和吞吐差值。然后跑一个"打乱顺序"的工作负载，展示这份收益是怎么崩掉的。

## 拿去用

这一课产出 `outputs/skill-radix-scheduler-advisor.md`。给定一段工作负载描述（prompt 模板形状、检索模式、并发租户数），它产出一份 prompt 排序处方和一个是否采用 SGLang 的 go/no-go。

## 练习

1. 跑 `code/main.py`。在同一个工作负载上对比 FCFS 和缓存感知。差值从哪来 —— prefill 节省、decode 节省，还是队列延迟？
2. 改造工作负载，让 prompt 随机排列 `[system, tools, context]`。重跑。命中率怎么样了？为什么？
3. 算一算在 Llama 3.1 8B 上把一个 2,000 token 系统 prompt 当一条 radix 分支常驻的 HBM 成本。和一个没有前缀复用的 16 序列批次的成本对比。
4. 读 SGLang RadixAttention 论文。用三句话解释为什么在 prefix 重的负载下，树形 LRU 驱逐胜过 block 形 LRU。
5. 一个客户报告只有 8% 缓存命中率。说出三个可能原因，以及你会为每个原因跑的诊断。

## 关键术语

| 术语 | 大家嘴上怎么说 | 它实际是什么 |
|------|----------------|------------------------|
| RadixAttention | "SGLang 那玩意" | 把 KV cache 索引成 radix 树，让共享前缀复用 block |
| Radix 树 | "紧凑 trie" | 每个节点拥有一个 token 区间及其 KV block 的树 |
| 缓存感知调度器 | "热分支优先" | 偏好共享常驻分支的请求的调度器 |
| 前缀缓存命中率 | "你的 prompt 有多少是免费的" | 由复用 KV block 服务的 prompt token 比例 |
| FCFS | "先到先服务" | 破坏前缀局部性的默认调度 |
| 分支级 LRU | "驱逐叶子" | 匹配 radix 形状的驱逐策略 |
| prompt 模板排序 | "缓存键" | prompt 各部分的顺序决定树能共享什么 |
| 系统 prompt 钉住 | "常驻前缀" | 把不变的系统部分钉住，避免驱逐抖动 |

## 延伸阅读

- [SGLang GitHub](https://github.com/sgl-project/sglang) —— 源码和文档。
- [SGLang documentation](https://sgl-project.github.io/) —— RadixAttention 和调度细节。
- [SGLang paper — Efficiently Programming Large Language Models (arXiv:2312.07104)](https://arxiv.org/abs/2312.07104) —— 设计参考。
- [LMSYS blog — SGLang with RadixAttention](https://www.lmsys.org/blog/2024-01-17-sglang/) —— 基准数字和调度器理由。
- [vLLM — Automatic Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) —— vLLM 基于哈希的实现（每个 KV block 一个哈希，并链接到它之前的前缀），用于对比。
