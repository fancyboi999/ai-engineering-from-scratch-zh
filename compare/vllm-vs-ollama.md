---
slug: vllm-vs-ollama
type: comparison
title: "vLLM vs Ollama：并发能力与选型"
description: "Ollama 一条命令就能在自己的机器上跑开源模型，vLLM 在 GPU 上把一个模型服务给很多用户。对比表、各自适用场景与命令。"
phrase: "vllm vs ollama"
searches: 1300
difficulty: 5
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-23"
updated: 2026-12-04
lessons:
  - phases/17-infrastructure-and-production/04-vllm-serving-internals
  - phases/17-infrastructure-and-production/28-self-hosted-serving-selection
  - phases/17-infrastructure-and-production/09-production-quantization
  - phases/17-infrastructure-and-production/08-inference-metrics-goodput
  - phases/17-infrastructure-and-production/22-load-testing-llm-apis
sources:
  - https://docs.vllm.ai/en/latest/
  - https://docs.vllm.ai/en/latest/getting_started/quickstart/
  - https://docs.ollama.com/
  - https://docs.ollama.com/quickstart
  - https://docs.ollama.com/faq
  - https://docs.ollama.com/context-length
  - https://docs.ollama.com/api/openai-compatibility
  - https://docs.ollama.com/import
  - https://docs.ollama.com/gpu
faq:
  - q: "vLLM 比 Ollama 快吗？"
    a: "取决于负载，没有一个通用数字。vLLM 为大量同时到来的请求而设计：它持续地对进来的请求做批处理，并按页管理注意力内存。只有一个用户、一台机器时，差距小得多。请在你的硬件上、按预期的并发度对两者做基准测试。"
  - q: "Ollama 能用于生产吗？"
    a: "Ollama 可以同时处理多个请求：2026 年 12 月 4 日查阅的 FAQ 列出了每个模型的并行请求数、已加载模型数和队列长度的设置，队列满时返回 503。课程的建议是：开发和单用户场景用 Ollama，由许多用户共享、跑在 GPU 上的服务用 vLLM。"
  - q: "vLLM 能在 Mac 上跑吗？"
    a: "2026 年 12 月 4 日，vLLM 快速入门把 Linux 列为必需的操作系统，并说明 vLLM 也可以通过 vLLM-Metal 在 macOS 上运行，它在 Apple Silicon 上借助 Apple 的 Metal 框架做 GPU 加速。这条路径用 MLX 而不是 PyTorch 作计算后端，需要来自 Hugging Face 的 MLX 优化模型。"
  - q: "vLLM 和 Ollama 用的是同一套 API 吗？"
    a: "两者都提供 OpenAI 兼容的 chat completions 端点，所以按这个格式写的客户端，只改 base URL 和模型名就能切换。Ollama 文档说明它支持 OpenAI API 的一个子集，同时也有自己的 API。vLLM 的服务器则直接实现 OpenAI 协议。"
  - q: "可以在 Ollama 上开发、在 vLLM 上部署吗？"
    a: "可以，课程也是这样描述这条流水线的。让客户端始终使用 OpenAI 兼容端点，这样只需要改 base URL。要预期有差异：两边的权重量化方式往往不同，所以在相信笔记本上的结果之前，先针对 vLLM 部署重新跑一遍评估集。"
---

在自己的机器上跑开源模型，用 Ollama：装一次，一条命令，切换模型时它自动加载和卸载。在 GPU 上把一个模型服务给很多并发用户，用 vLLM，这时它的 continuous batching 和分页注意力内存才派得上用场。常见的路径是开发用 Ollama，生产用 vLLM。

## vLLM vs Ollama 速览

| | vLLM | Ollama |
|---|---|---|
| 文档中的自我定位 | 快速、易用的 LLM 推理与服务库 | 在桌面应用和编码 agent 中使用开源模型，或把它们嵌入你的应用 |
| 安装 | 在 Python 环境里 `uv pip install vllm`；快速入门把 Linux 列为前提系统 | 下载 macOS、Windows 或 Linux 版应用 |
| 启动模型 | `vllm serve <Hugging Face model ID>` | `ollama pull <model>`，然后调用本地服务器，或 `ollama run <model>` |
| 默认地址 | `http://localhost:8000` | `http://localhost:11434` |
| API | OpenAI 兼容服务器，另有 Anthropic Messages API 和 gRPC | 自有 API，另有 OpenAI API 的子集和 Anthropic 兼容 API |
| 每个服务器的模型数 | 一个：服务器“currently hosts one model at a time” | 内存允许时可以有多个；空闲模型默认 5 分钟后卸载 |
| 并发请求 | 对进来的请求做 continuous batching，另有 PagedAttention、chunked prefill、前缀缓存 | 每个模型的并行请求数由 `OLLAMA_NUM_PARALLEL` 设置，默认为 1（Apple 硬件上的 MLX 后端除外）；多出的请求排队，默认最多 512 个 |
| 模型来源 | 默认来自 Hugging Face | Ollama 模型库；也可以用 Modelfile 导入 GGUF 或 Safetensors 权重 |
| 文档列出的硬件 | NVIDIA 和 AMD GPU、x86/ARM/PowerPC CPU，以及硬件插件（包括 Apple Silicon） | Nvidia 和 AMD Radeon GPU、通过 Metal 的 Apple GPU，以及 Vulkan；模型可以拆分到 CPU 和 GPU 内存中 |

表中每一行都来自本页 sources 里列出的 vLLM 与 Ollama 文档，2026-12-04 查阅。Ollama 也提供云端模型，本页只讨论本地使用。本页不给吞吐或延迟数字：它们取决于模型、硬件和流量，请自己测量。

## 如何选择

### 选 Ollama 的情况

- 你是一个开发者，用笔记本或工作站，想在几分钟内让模型开始回答。
- 一天里要在几个模型之间切换。Ollama 按需加载，并卸载空闲的模型。
- 模型无法完全放进 GPU 显存。Ollama 可以把一部分放进系统内存，代价是速度变慢。
- 你想在桌面应用或编码 agent 里用开源模型，又不想写服务器配置。
- 在任何基础设施就绪之前，先针对 OpenAI 风格的端点做原型。

### 选 vLLM 的情况

- 许多用户或许多 agent 会同时调用一个模型。continuous batching 让请求在解码步骤之间加入和离开正在运行的批次，而不是排队等待。
- 你有专用 GPU，关心每块 GPU 每秒的 token 数和尾部延迟。
- 你通过 Hugging Face 模型 ID 加载权重，希望服务器跟随这个生态。
- 你需要结构化输出、工具调用解析器，或在同一个基础模型上挂多个 LoRA 适配器等服务特性，vLLM 文档都列出了这些。
- 你在集群上部署，每个服务进程一个模型本来就是常态。

### 两者都用的情况

针对 Ollama 开发，在 vLLM 上部署。两者都支持 OpenAI chat completions 格式，客户端代码保持不变。迁移后要重新测试质量：同一个模型，两边跑的量化版本往往不同。

## 代码：两边各一个例子

命令和模型名来自各项目的快速入门。

模型名、端口和默认值以 2026-12-04 所链文档中显示的为准。

Ollama：拉取模型，然后调用本地的 OpenAI 兼容端点。

```bash
ollama pull gemma4:e2b
curl http://localhost:11434/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "gemma4:e2b", "messages": [{"role": "user", "content": "Say hello in one sentence."}]}'
```

vLLM：启动服务器，然后在它的端口上调用同类端点。

```bash
uv pip install vllm --torch-backend=auto
vllm serve Qwen/Qwen2.5-1.5B-Instruct
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen2.5-1.5B-Instruct", "messages": [{"role": "user", "content": "Say hello in one sentence."}]}'
```

用标准库 Python 写的同一个客户端，两边通用。只有 base URL 和模型名不同。运行时需要其中一个服务器已启动。

```python
import json
import sys
import urllib.request

SERVERS = {
    "ollama": ("http://localhost:11434/v1", "gemma4:e2b"),
    "vllm": ("http://localhost:8000/v1", "Qwen/Qwen2.5-1.5B-Instruct"),
}

base_url, model = SERVERS[sys.argv[1] if len(sys.argv) > 1 else "ollama"]
payload = {"model": model, "messages": [{"role": "user", "content": "Say hello in one sentence."}]}
request = urllib.request.Request(
    f"{base_url}/chat/completions",
    data=json.dumps(payload).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(request) as response:
    print(json.load(response)["choices"][0]["message"]["content"])
```

## 常见错误

- **一次只发一个请求做基准测试。** 这会掩盖两者的主要差别。按预期的并发度测试，报告首 token 时间和 token 间隔时间，不要只给平均值。
- **比较不同的权重。** 一边是 4-bit GGUF，另一边是全精度权重，比的是量化，不是引擎。
- **忽略 Ollama 的默认上下文长度。** Ollama 文档在 FAQ 里给的是 4096 个 token，在 context-length 页面给的是按显存决定的默认值（低于 24 GiB 为 4k，24 到 48 GiB 为 32k，48 GiB 及以上为 256k），两处都是 2026-12-04 查阅。用 `ollama ps` 查看你的安装实际使用多少，在比较回答之前，把 `OLLAMA_CONTEXT_LENGTH` 或 `num_ctx` 设成 prompt 所需的值。
- **调高 `OLLAMA_NUM_PARALLEL` 却不算内存。** Ollama 文档指出，并行请求会成倍增加上下文的内存分配：2K 上下文配 4 个并行请求，就变成 8K。
- **指望 vLLM 按请求切换模型。** 一个服务器只托管一个模型。每个模型跑一个服务器，在前面加路由。
- **给 GPU 定容量时忽略 KV cache。** 量化后的权重只是内存的一部分，每个活跃请求的注意力缓存也需要空间。
- **直接把任一服务器暴露在公网上。** 要加认证和网关。vLLM 的服务器接受 `--api-key` 参数，把它当作最低限度，而不是安全方案。
- **照搬别人的基准测试结论。** 结果取决于模型、硬件、量化和流量形态。自己跑一遍。

{{faq}}

## 边做边学

这些免费课程讲解推理服务引擎的工作原理，以及如何选型：

1. [Serving Engine Internals: PagedAttention, Continuous Batching, Chunked Prefill](/learn/infrastructure-and-production/vllm-serving-internals)：vLLM 调度器做了什么，附一个用标准库 Python 写的玩具版 continuous batcher。
2. [Self-Hosted Serving Selection: Matching Engine to Hardware and Scale](/learn/infrastructure-and-production/self-hosted-serving-selection)：覆盖 llama.cpp、Ollama、vLLM 和 SGLang 的决策树。
3. [Production Quantization: AWQ, GPTQ, GGUF K-quants, FP8](/learn/infrastructure-and-production/production-quantization)：哪种权重格式适合哪种引擎和硬件。
4. [Inference Metrics: TTFT, TPOT, ITL, Goodput, P99](/learn/infrastructure-and-production/inference-metrics-goodput)：比较引擎时该测什么。
5. [Load Testing LLM APIs](/learn/infrastructure-and-production/load-testing-llm-apis)：怎样自己做这个对比。
