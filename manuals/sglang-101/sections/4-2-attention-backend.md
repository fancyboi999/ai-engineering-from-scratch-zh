# --attention-backend

> SGLang 有多种注意力内核，因为没有哪一种能在所有 GPU 和模型上胜出；默认选择记录了别人已经付过代价的性能回退。

2026 年 1 月，一位用户升级 FlashInfer 后，在 H20 GPU 上服务 Qwen3-235B。token 间延迟中位数从 39.44 ms 上升到 283.52 ms，慢了七倍，而配置的其他部分都没变。同样测试下，FA3 内核为 56.73 ms。这就是 issue #17411，v0.5.22 选择注意力后端的代码仍引用它。

读完本节，你能说出 SGLang 为你的 GPU 和模型选择哪个后端，并解释原因。你也能为 prefill 和 decode 分别使用两个后端，判断何时应该覆盖默认值。

**实测版本：SGLang 1.0.0。** 本节的 L4 日志和数字来自上游在 SGLang 1.0.0 上的运行。

## 什么是注意力后端 {#s-attention-backend-what-an-attention-backend-is}

**注意力后端：** 为一个 batch 在分页 KV 缓存上计算注意力的类。每个后端实现同一个接口，构建页表、索引缓冲区等逐 batch 元数据，为 CUDA graph 捕获与重放准备状态，并分别运行 `forward_extend` 完成 prefill、`forward_decode` 完成 decode。

模型代码从不按名称调用内核。每个注意力层调用的都是模型执行器在启动时安装的后端。因此一个参数就能替换所有模型中每层的内核。

1.0.0 的参数接受 24 个名字，没有别名 {{code}}。0.5.22 还接受 `nsa`（对应 `dsa`）、`compressed`（对应 `dsv4`）和 `tokenspeed_mla`。在 1.0.0 上，传入这三个名字都会让启动停止，错误信息改为给出 `dsa`、`dsv4` 或 `cutedsl_mla`。1.0 也不再默认安装 `flash-attn-4` 包。

| 后端 | 用途 |
|---|---|
| `flashinfer` | 分页 MHA 和 MLA。支持大于 1 的推测 topk 和大于 1 的页大小。通用默认值。 |
| `fa3` | 面向 Hopper 的 FlashAttention 3。Hopper 的默认后端。 |
| `fa4` | 面向 Blackwell 的 FlashAttention 4。模型 K 与 V 的头宽度不同时选择它。 |
| `trtllm_mha`, `trtllm_mla` | 通过 FlashInfer 调用 TensorRT-LLM 内核，面向 Blackwell SM100 和 SM103。 |
| `flashmla`, `cutedsl_mla` | 面向 DeepSeek 等 MLA 模型的 decode 内核。 |
| `dsa`, `dsv4`, `qsa`, `minicpm_*`, `unlimited_ocr_v2`, `ernie55` | 各自服务一个模型家族的稀疏注意力或定制注意力。后两个是 1.0 新增的。 |
| `triton` | 可移植 Triton 内核。FlashInfer 无法运行模型时的默认值。 |
| `torch_native`, `flex_attention` | PyTorch 参考路径。Apple MPS 和 ARM64 CPU 默认使用 `torch_native`。 |
| `aiter`, `wave` | AMD ROCm 内核。AMD 上 MHA 默认使用 `aiter`。 |
| `intel_amx`, `intel_xpu`, `ascend`, `hpc_ops` | 分别面向支持 AMX 的 x86 CPU、Intel GPU、华为 NPU，以及面向 SM90 的腾讯内核。 |
| `llada2_cfg_flashinfer` | 扩散语言模型变体。 |

## 直观的选择为什么行不通 {#s-attention-backend-the-obvious-fix-and-why-it-fails}

直观做法是看一份基准，找出最快的内核，然后让所有服务器都使用它。这行不通，因为每个后端都有基准里未体现的限制。

`trtllm_mha` 不接受 topk 大于 1 的推测解码，也无法在 SM120 上运行。FlashInfer 无法运行使用 attention sink 的模型。`fa4` 的原生页大小为 128。有些后端接受 FP8 KV 缓存，有些不接受。某个内核在一种模型和 GPU 上胜出，换一种组合却可能根本无法启动。

## SGLang 如何选择默认值 {#s-attention-backend-how-sglang-picks-a-default}

不传 `--attention-backend` 时，启动过程会调用一个函数，读取 GPU、模型注意力类型和推测解码设置。

```figure
id: fig-4-3
kind: decision
title: 1.0 的默认注意力后端
claim: SGLang 根据 GPU 代际和模型注意力类型选择后端，每个分支都记录了实测限制。
caption: 从上往下读。MHA 模型走左侧路径，MLA 模型走右侧。Hopper 指 CUDA 12.3 及以上。在 1.0 上，T-Head SAIL PPU 也走 Hopper 路径。依据 v1.0.0 的 get_default_attn_backend。
```

对于 Llama、Qwen 等 MHA 模型，优先级如下：

1. Hopper 且 CUDA 12.3 及以上，或者 T-Head SAIL PPU，并且推测 topk 不大于 1 时，默认 `fa3`。代码注释引用了 issue #17411。
2. Blackwell SM100 或 SM103 默认 `trtllm_mha`；K 与 V 宽度不同时改用 `fa4`。
3. AMD 默认 `aiter`，Apple MPS 默认 `torch_native`。
4. 其余情况，如果安装了 FlashInfer 且模型没有 attention sink，则默认 `flashinfer`，否则为 `triton`。

对于 DeepSeek V3 等 MLA 模型，Hopper 选择 `fa3`，Blackwell 选择 `flashinfer`。AMD 在每个 rank 有 16 或 128 个 KV 头时选择 `aiter`。之后模型覆盖规则会将 SM100 上的 DeepSeek V3 改为 `trtllm_mla`。

同一函数的文档字符串称，页大小大于 1 时会避开 FA3。但代码没有检查页大小。注释与代码冲突时，实际运行的是代码。

## 一台服务器使用两个后端 {#s-attention-backend-two-backends-in-one-server}

Prefill 与 decode 对系统的压力不同。Prefill 读取长 query 块，decode 则用一个 query 读取长缓存。`--prefill-attention-backend` 和 `--decode-attention-backend` 分别设置两个阶段。两者不同时，SGLang 会用一个混合后端包装它们，根据 `ForwardMode` 分派。启用推测解码后，由 `--speculative-attention-mode` 决定两个后端中的哪一个运行验证，默认值为 `prefill`。

## 文档与代码不一致 {#s-attention-backend-docs-and-code-disagree}

在 0.5.22 上，文档的注意力后端页面仍列出了 Cutlass MLA 和 Dual Chunk FlashAttention。PR #32114 在 2026-09-10 删除了两者，该标签下这两个名字都不是有效选项。同一页面称 Blackwell MHA 使用 `trtllm_mha`，但 K 与 V 宽度不对称的模型实际选择 `fa4`。这两种情况都以代码为准，本手册遵循代码。

## 应该测什么 {#s-attention-backend-what-to-measure}

做基准前，先读启动日志里最终选定的后端。然后每次只改一个参数，以真实并发重跑相同基准，比较 p50 和 p99 的 token 间延迟。注意力只占 decode 步骤的一部分，因此内核自身基准中的加速，未必会等比例反映在端到端指标上。

我们在 Mac 上捕获运行时，SGLang 走 MLX runtime。服务参数解析出 `torch_native`，但 MLX 使用自己的注意力路径，因此没有运行这里列出的后端。

## 上游在 L4 上测到了什么 {#s-attention-backend-what-we-measured-on-an-l4}

上游在单张 L4 上用 `Qwen/Qwen3-8B` 运行[第 5.1 节](#s-sglang-benchmark-serving) 的负载扫描，每点三个 seed。两台服务器都于 2026-12-05 在 SGLang 1.0.0 上运行。默认服务器选择 `flashinfer` 后端，运行在节点的第一张 L4 上；另一台设置 `--attention-backend triton`，同时运行在第二张 L4 上。两者池容量均为 24,094 token，最多为 48 个运行请求捕获 decode graph。每次运行的 SM 时钟中位数不低于 1,000 MHz。

```listing
title: 负载下的 Triton 服务器
source: capture/gpu/out-l4/server-load-triton.log
lang: text
note: 启动时的池，以及 33 个运行中请求时的一行 decode 日志。
---
[2026-12-05 15:37:33 PID2563954] KV Cache is allocated. dtype: torch.bfloat16, #tokens: 24094, K size: 1.65 GB, V size: 1.65 GB
[2026-12-05 16:42:42 PID2563954] Decode batch, #running-req: 33, #token: 17782, token usage: 0.74, cuda graph: True, gen throughput (token/s): 403.55, #queue-req: 0
```

| 并发 | 输出 tok/s，flashinfer / triton | TPOT 中位数，flashinfer / triton | TTFT 中位数，flashinfer / triton |
|---|---|---|---|
| 1 | 13.62 / 16.37 | 60.16 / 60.01 ms | 188 / 186 ms |
| 8 | 112.48 / 112.68 | 66.01 / 65.88 ms | 167 / 178 ms |
| 32 | 271.17 / 270.26 | 96.04 / 97.27 ms | 2,931 / 2,878 ms |
| 64 | 255.40 / 283.29 | 106.98 / 101.03 ms | 18,328 / 17,649 ms |

**上游实测**在 2 到 32 个用户之间，两者的吞吐量和每 token 耗时持平。吞吐量差距不超过 1%，TPOT 中位数差距不超过 1.3 ms。1 个用户时，Triton 服务器吞吐量高 20%，每 token 耗时相同，因此这个差距不在 decode 步骤里。64 个用户时它高 11%，而它所在的显卡时钟更高。TTFT 中位数最多相差 8%，两个方向都有，在 16 和 32 个用户时超出 seed 波动范围。

两台服务器运行在两张显卡上。在 SGLang 0.5.22 上，同一张卡上的同一对服务器也持平。可能的解释是：稠密 8B 模型的上下文长度低于 1,000 token，注意力内核只占每步的一小部分，权重读取决定速度。

## 我们的建议 {#s-attention-backend-our-position}

除非已经在自己的流量上测过，否则不设置 `--attention-backend`。默认值包含了其他用户发现的回退，例如 #17411，也包含 SM100 上 DeepSeek V3 这样的模型覆盖规则。同一个 issue 也是例外：用户认真测量后，可能找到比库升级后失效的默认值更好的选项。先测量，再覆盖，并在参数旁记录原因。

优先选择支持全部所需功能的后端，而非微基准最快的后端。页大小大于 1 时，topk 大于 1 的推测解码需要 `flashinfer`、`fa3` 或 `triton`。

## 事故 {#s-attention-backend-incidents}

**库升级使 Hopper 慢了七倍。** Issue #17411（2026-01-20）：FlashInfer 0.6.1 的 Hopper 注意力内核发生回退，H20 上 token 间延迟中位数从 39.44 ms 上升到 283.52 ms。两天后，SGLang 将 `fa3` 设为 Hopper MHA 默认后端。

**另一个引擎没有使用计算图。** Varad More 的实践报告 {{field Varad More 2026-04}} 在单张 A10G 上测试 Gemma 3 4B，SGLang 为 149 tok/s，vLLM 为 84 tok/s。原因不在注意力速度：由于模型交错使用滑动窗口注意力，vLLM 采用了 `--enforce-eager`，未启用 CUDA graphs。只有两台服务器都重放计算图，后端比较才公平。

```takeaways
- 每次做基准前，读取启动日志中最终选定的注意力后端。
- 先在自己的流量上测出更好的选择，再设置 --attention-backend。
- 选择后端前，检查推测 topk、页大小等功能限制。
- 固定内核库版本，每次升级后重跑延迟测试。
```

来源： python/sglang/srt/arg_groups/model_override_base.py (get_default_attn_backend), arg_groups/choices.py (ATTENTION_BACKEND_CHOICES), layers/attention/base_attn_backend.py, layers/attention/attention_registry.py, model_executor/model_runner_components/attention_backend_setup.py, arg_groups/fields/spec.py, docs/docs/advanced_features/attention_backend.mdx（v1.0.0）; PR #32114; issue #17411; Varad More 的实践报告（2026-04-22）; capture/gpu/out-l4/server-load-triton.log, capture/gpu/summary/l4.json (load.default, load.triton); 捕获文件录制于 SGLang 1.0.0; 正文提到 0.5.22 行为时，依据 v0.5.22 的同一批文件; SGLang v1.0.0 发布说明.
