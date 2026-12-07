---
slug: sglang-vs-vllm
type: comparison
title: "SGLang vs vLLM：前缀缓存与选型"
description: "SGLang 和 vLLM 都能用 OpenAI 风格的 API 部署开源模型。对比两者前缀缓存的差异、各自适用场景，附启动命令和玩具演示。"
phrase: "sglang vs vllm"
searches: 1000
difficulty: 10
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-12"
updated: 2026-12-05
lessons:
  - phases/17-infrastructure-and-production/04-vllm-serving-internals
  - phases/17-infrastructure-and-production/06-sglang-radixattention
  - phases/17-infrastructure-and-production/28-self-hosted-serving-selection
  - phases/17-infrastructure-and-production/08-inference-metrics-goodput
  - phases/17-infrastructure-and-production/22-load-testing-llm-apis
sources:
  - https://docs.vllm.ai/en/latest/
  - https://docs.vllm.ai/en/latest/getting_started/quickstart/
  - https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/
  - https://docs.vllm.ai/en/latest/design/prefix_caching/
  - https://docs.vllm.ai/en/latest/cli/serve/
  - https://github.com/vllm-project/vllm/blob/v0.34.0/vllm/config/cache.py
  - https://github.com/vllm-project/vllm/blob/v0.34.0/vllm/engine/arg_utils.py
  - https://arxiv.org/abs/2312.07104
  - https://docs.sglang.io/
  - https://docs.sglang.io/docs/get-started/quickstart
  - https://docs.sglang.io/docs/get-started/install
  - https://docs.sglang.io/docs/advanced_features/radix_eviction_policy
  - https://docs.sglang.io/docs/advanced_features/session_radix_cache
  - https://docs.sglang.io/llms.txt
  - https://github.com/sgl-project/sglang/blob/v1.0.0/python/sglang/srt/arg_groups/fields/schedule.py
  - https://github.com/sgl-project/sglang/releases/tag/v1.0.0
faq:
  - q: "SGLang 比 vLLM 快吗？"
    a: "取决于每个 prompt 有多少内容是重复的，没有一个通用数字。SGLang 围绕共享 prompt 前缀的缓存复用来设计，请求之间共享得越多，能跳过的计算就越多。prompt 各不相同时，可复用的内容很少，课程预期两者表现相近。"
  - q: "vLLM 支持前缀缓存吗？"
    a: "支持。vLLM 称之为 Automatic Prefix Caching，在 vLLM v0.34.0（2026 年 11 月）中，支持它的模型默认开启。vLLM 对每个缓存块连同它之前的所有 token 一起做哈希。新请求会复用其 prompt 开头已缓存的、最长的连续完整块。"
  - q: "RadixAttention 是什么？"
    a: "RadixAttention 是 SGLang 索引注意力缓存的方式。token 序列存放在一棵基数树里，每个节点持有其路径上那些 token 的缓存。新请求沿树向下走，复用所有匹配的节点，只需计算 prompt 里新增的部分。"
  - q: "不改客户端，能在 SGLang 和 vLLM 之间切换吗？"
    a: "基本可以。两者都提供 OpenAI 兼容 API，使用 chat completions 的客户端只需换 base URL 和模型名。2026 年 12 月 4 日时，快速入门里 vLLM 用 8000 端口，SGLang 用 30000 端口。引擎专有的选项无法迁移，例如 SGLang 为会话感知缓存提供的 session ID。"
  - q: "怎样在任一引擎上获得较高的前缀缓存命中率？"
    a: "把 prompt 模板当作缓存键。永远不变的内容放最前面：system prompt、工具定义、schema。接着放检索到的上下文，用户的问题放最后。不要在靠前的位置放时间戳、请求 ID 或用户名，因为第一处差异之后的所有内容都要重新计算。"
---

当请求共享很长的前缀时选 SGLang，例如带固定工具 schema 的 agent、多轮对话，或带公共开场白的 RAG：它的基数树缓存就是围绕复用这些前缀设计的。prompt 混杂或各不相同时，选 vLLM 作通用服务器。两者都提供 OpenAI 兼容 API，也都缓存前缀，区别在于缓存的索引方式。

## SGLang vs vLLM 速览

| | SGLang | vLLM |
|---|---|---|
| 文档中的自我定位 | 面向生产级服务的推理框架 | 快速、易用的 LLM 推理与服务库 |
| 启动服务 | `sglang serve MODEL_PATH --host 0.0.0.0 --port 30000` | `vllm serve <Hugging Face model ID>`（默认端口 8000） |
| API | OpenAI 兼容 API，另有 Anthropic 兼容的 `/v1/messages` | OpenAI 兼容服务器，另有 Anthropic Messages API 和 gRPC |
| 核心技术 | RadixAttention、前缀缓存、多 GPU 并行 | PagedAttention、continuous batching、chunked prefill、前缀缓存 |
| 前缀缓存的索引方式 | 基数缓存：一棵由已缓存前缀组成的树 | 每个缓存块一个哈希，并与前一块的哈希链接 |
| 文档中的缓存控制 | 淘汰策略（`--radix-eviction-policy`，默认 `lru`；另有 `lfu`、`slru`、`priority`、`tlru`、`state_cost`、`joint_lru`）；会话感知模式（`--enable-session-radix-cache`） | 用 cache salt 隔离租户；可选哈希算法（`--prefix-caching-hash-algo`）；只缓存完整块 |
| 请求调度 | v1.0.0 中 `--schedule-policy` 默认是 `fcfs`；论文里的缓存感知顺序（最长匹配前缀优先）需要 `--schedule-policy lpm` | `--scheduling-policy` 默认是 `fcfs`（先来先服务）；另一个选项是 `priority` |
| 文档列出的硬件 | NVIDIA、AMD、Intel Xeon、Google TPU、Ascend NPU、Moore Threads | NVIDIA 和 AMD GPU、x86/ARM/PowerPC CPU，以及硬件插件 |
| 安装说明 | 快速入门面向带 NVIDIA GPU 的 Linux；pip 安装还需要 CUDA 13 Toolkit 和 C/C++ 编译器，或者直接用 Docker 镜像 | `uv pip install vllm`；快速入门把 Linux 列为前提系统 |

表中每一行都来自本页 sources 里列出的 SGLang 与 vLLM 文档（2026-12-04 查阅），只有 SGLang 的调度一行例外：它来自 SGLang 论文（arXiv:2312.07104）和 v1.0.0 的 SGLang 源码（2026-12-05 核对）。两个项目也都有结构化输出和 LoRA 服务的文档。本页不给吞吐数字：前缀缓存带来的收益取决于你自己的命中率。

## 如何选择

### 选 SGLang 的情况

- 大多数请求以同一段长文本开头：system prompt、工具 schema、few-shot 示例、检索开场白。
- 你在跑 agent 或多轮对话，每一轮都会重复此前的整段对话。
- 你想在内存紧张时控制缓存保留什么。SGLang 文档提供多种淘汰策略和会话感知模式。
- 你能让所有客户端采用固定的 prompt 顺序。否则就没有可复用的共享前缀。

### 选 vLLM 的情况

- prompt 大多互不相同：单次生成、代码补全、system prompt 很短的开放式对话。
- 你想用一个通用服务器应对混合流量。课程把 vLLM 视为生产环境的通用默认选择。
- 你服务多个租户，需要在租户之间隔离缓存。vLLM 文档为此提供了 cache salt。
- 团队已经在跑 vLLM。对支持的模型，它的前缀缓存默认开启（v0.34.0 源码，2026 年 11 月核实）。对比 `vllm:prefix_cache_hits` 与 `vllm:prefix_cache_queries` 可以确认它是否生效。换引擎之前先测量。

### 先测量，再决定

两者并非严格的竞争关系，而且都在快速变化。最可靠的测试是你自己的流量：把一批真实 prompt 以预期并发度分别重放到两个引擎上，比较首 token 时间、token 间隔时间和缓存命中率。

## 代码：两边各一个例子

服务器命令来自各项目的快速入门。模型名、端口和默认值以 2026-12-04 快速入门所示为准。

```bash
sglang serve Qwen/Qwen3-0.6B --host 0.0.0.0 --port 30000
curl http://localhost:30000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen3-0.6B", "messages": [{"role": "user", "content": "What is the capital of France?"}]}'
```

```bash
vllm serve Qwen/Qwen2.5-1.5B-Instruct
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen2.5-1.5B-Instruct", "messages": [{"role": "user", "content": "What is the capital of France?"}]}'
```

下面用标准库 Python 写两个玩具，演示两种缓存设计。每个玩具先缓存一个请求（40 个 token 的 system prompt 加一个问题），再统计第二个请求有多少 token 可以复用。它们只说明两种索引结构，并不是对 SGLang 或 vLLM 的测量，每行输出里也都这样标明。第二个玩具的结果取决于块大小，这里设为 16 个 token。

基数树：沿着树逐 token 匹配。

```python
class Node:
    def __init__(self):
        self.children = {}


root = Node()


def insert(tokens):
    node = root
    for token in tokens:
        node = node.children.setdefault(token, Node())


def match(tokens):
    node, depth = root, 0
    for token in tokens:
        if token not in node.children:
            break
        node, depth = node.children[token], depth + 1
    return depth


system = [f"sys{i}" for i in range(40)]
insert(system + ["question", "one"])

request = system + ["question", "two", "please"]
print(f"toy radix index: matched {match(request)} of {len(request)} prompt tokens (not an engine measurement)")
```

玩具输出，不是 SGLang 的结果：

```text
toy radix index: matched 41 of 43 prompt tokens (not an engine measurement)
```

链式块哈希：只有哈希（包含它之前的全部内容）已被缓存的完整 16-token 块才算命中。

```python
BLOCK = 16


def block_hashes(tokens):
    hashes, parent = [], None
    for start in range(0, len(tokens) - len(tokens) % BLOCK, BLOCK):
        parent = hash((parent, tuple(tokens[start:start + BLOCK])))
        hashes.append(parent)
    return hashes


system = [f"sys{i}" for i in range(40)]
cached = set(block_hashes(system + ["question", "one"]))

reused = 0
for block_hash in block_hashes(system + ["question", "two", "please"]):
    if block_hash not in cached:
        break
    reused += BLOCK

print(f"toy block-hash index, {BLOCK}-token blocks: matched {reused} of 43 prompt tokens (not an engine measurement)")
```

玩具输出，不是 vLLM 的结果：

```text
toy block-hash index, 16-token blocks: matched 32 of 43 prompt tokens (not an engine measurement)
```

41 与 32 的差距来自玩具的 43-token prompt 和 16-token 块，与两个引擎无关。vLLM 在 v0.34.0 源码里的默认块大小是 64 个 token；把 `BLOCK = 64`，这个玩具会打印 0 of 43。对几千 token 的真实 prompt 来说，末尾不足一块的部分占比很小。真正决定生产表现的，是下一个匹配的请求到达时，缓存的前缀是否还在内存里，这是调度与淘汰问题。

## 常见错误

- **prompt 顺序不一致。** 有的请求按 system、tools、context 发送，有的按 system、context、tools 发送，缓存看到的就是两条不同的序列。固定顺序。
- **动态内容放在靠前位置。** 开头几行里的时间戳或用户 ID，会让此后每个 prompt 都变得独一无二。
- **用互不相同的 prompt 做基准测试。** 这样测不出任何一种缓存。要用与真实流量相同程度前缀共享的 prompt。
- **以为 vLLM 没有前缀缓存。** 它有，而且在当前版本中，对支持的模型默认开启。文档称之为 Automatic Prefix Caching。
- **把公开的加速比当成自己的。** 前缀缓存的收益取决于你的命中率。要自己测。
- **一次打开所有优化。** 各特性会相互影响，哪些能组合使用也会随版本变化。以你所用版本的文档为准。
- **比较不同的权重。** 两边用同一个模型、同一种量化。
- **只看平均吞吐。** 并发负载下，要看首 token 时间和 token 间隔时间的尾部。

{{faq}}

## 边做边学

这些免费课程把上述机制做成可运行的玩具：

1. [Serving Engine Internals: PagedAttention, Continuous Batching, Chunked Prefill](/learn/infrastructure-and-production/vllm-serving-internals)：vLLM 的内存分配器与调度器，附一个玩具版 continuous batcher。
2. [Prefix-Cache Serving: RadixAttention and KV Reuse](/learn/infrastructure-and-production/sglang-radixattention)：一个玩具版基数树缓存和缓存感知调度器。
3. [Self-Hosted Serving Selection: Matching Engine to Hardware and Scale](/learn/infrastructure-and-production/self-hosted-serving-selection)：按硬件、规模和工作负载选型。
4. [Inference Metrics: TTFT, TPOT, ITL, Goodput, P99](/learn/infrastructure-and-production/inference-metrics-goodput)：用来比较的指标。
5. [Load Testing LLM APIs](/learn/infrastructure-and-production/load-testing-llm-apis)：怎样跑这个测试。
