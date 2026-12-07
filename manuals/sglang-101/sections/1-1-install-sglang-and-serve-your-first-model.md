# 安装 SGLang 并运行第一个模型

> 十分钟左右，我们在一张 GPU 上安装 SGLang 并启动服务，再把它的答案与记录中的结果对照。

我们从一台装有 NVIDIA GPU 和驱动的 Linux 机器开始，最后让 30000 端口上的服务同时响应 `curl` 和 OpenAI Python 客户端。

读完本节，你能用 uv 或 Docker 安装 SGLang 并启动服务，也能将第一次得到的答案与记录对照，并排查常见的启动错误。

## 准备环境 {#s-install-sglang-and-serve-your-first-model-what-you-need}

- Linux，以及支持 CUDA 13 的 NVIDIA GPU 驱动。SGLang 1.0.0 只发布了 CUDA 13 的 wheel 和镜像 {{docs}}。
- 至少 24 GB GPU 显存，用于运行本节的 `Qwen/Qwen3-8B`。显存更少时可改用 `Qwen/Qwen3-0.6B`。步骤相同，输出中的数值会变化。
- 约 16 GB 可用磁盘空间，用于下载 `Qwen/Qwen3-8B` 权重。
- 已安装 NVIDIA Container Toolkit 的 Docker，或 Python 3.11 及以上版本和 `uv`。

**实测版本：SGLang 1.0.0 与 0.5.22。** 本节的 L4 输出都记录于一张 24 GB NVIDIA L4，SGLang 版本为 1.0.0。结尾的 Mac 结果来自 SGLang 0.5.22。将你的运行结果与记录逐行对照，计时行会有细微差别。

## 检查 GPU {#s-install-sglang-and-serve-your-first-model-check-the-gpu}

先确认驱动能识别 GPU：

```bash
nvidia-smi
```

输出会显示 GPU 型号和驱动版本。如果系统找不到该命令，先安装 NVIDIA 驱动。没有驱动，SGLang 无法启动。

## 安装 SGLang {#s-install-sglang-and-serve-your-first-model-install-sglang}

选择一种安装方式。只有 GPU 驱动的机器适合用 Docker；如果机器已安装完整 CUDA 工具包（包括 `nvcc`），可以使用 uv。

在只有驱动的 L4 主机上，`pip install sglang==0.5.22` 虽然没有报错，但随后启动服务时连续遇到四种不同的工具包缺失错误。同一主机安装 `sglang==1.0.0` 时也需要相同的修复。[第 7.1 节](#s-operating-sglang)列出这四个错误和对应的修复方法。1.0.0 的发布说明与此一致：PyPI 包需要系统中有 CUDA 工具包 13.0 或更新版本，镜像只需要驱动。

### 使用 Docker {#s-install-sglang-and-serve-your-first-model-with-docker}

拉取本手册验证的版本：

```bash
docker pull lmsysorg/sglang:v1.0.0
```

这里固定了版本标签。`latest` 会随新版本移动，而每个新版本都可能改变默认值。2026-12-05 时，`latest` 与 `v1.0.0` 是同一个镜像。

### 使用 uv {#s-install-sglang-and-serve-your-first-model-with-uv}

创建环境并安装指定版本的 SGLang：

```bash
uv venv --python 3.12
source .venv/bin/activate
uv pip install --prerelease=allow "sglang==1.0.0"
```

保留 `--prerelease=allow`，也保留精确的版本固定 `sglang==1.0.0`。SGLang 的某些依赖需要预发行版。0.12.0 之前的 uv 不会选择依赖所要求的预发行版，因此缺少这个选项时，固定版本的安装无法完成依赖解析。如果同时去掉版本固定，这样的 uv 会在没有任何警告的情况下安装 SGLang 0.5.9 {{docs}}。从 0.12.0 起，没有合适的稳定版时 uv 会选择预发行版。

检查版本：

```bash
sglang version
```

```listing
title: 已安装的版本
source: capture/gpu/out-l4/sglang-version.txt
lang: text
---
$ sglang version
sglang version: 1.0.0
git revision: N/A
```

如果显示的是其他版本，说明安装过程选中了别的发布版。重新运行固定版本的安装命令。

## 启动服务 {#s-install-sglang-and-serve-your-first-model-start-the-server}

在安装 SGLang 的环境中启动服务。下面是我们记录的 L4 命令：

```bash
sglang serve --model-path Qwen/Qwen3-8B --host 127.0.0.1 --port 30000 \
  --enable-cache-report --enable-metrics --mem-fraction-static 0.85
```

使用 Docker 时，可以在容器中运行相同的服务命令。挂载 Hugging Face 缓存后，权重只需下载一次：

```bash
docker run --rm --gpus all --ipc=host --shm-size 32g -p 127.0.0.1:30000:30000 \
  -v "$HOME/.cache/huggingface:/root/.cache/huggingface" \
  lmsysorg/sglang:v1.0.0 \
  sglang serve --model-path Qwen/Qwen3-8B --host 0.0.0.0 --port 30000 \
  --enable-cache-report --enable-metrics --mem-fraction-static 0.85
```

记录中的运行使用 uv，SGLang 版本为 1.0.0。Docker 命令参考了 SGLang 安装文档 {{docs}}。容器内的服务使用 `--host 0.0.0.0` 才能从容器外访问；`-p` 中的 `127.0.0.1:` 则将端口限制在本机。服务没有配置 API key，因此不要将它发布到网络接口。

命令中的三个选项是我们的选择：

- `--enable-cache-report` 会在每个响应中加入 `cached_tokens`。不启用时，客户端无法看到自己的请求命中了多少缓存。
- `--enable-metrics` 会开启 `/metrics` 端点，[第 1.2 节](#s-check-that-the-server-is-healthy)会检查它。
- `--mem-fraction-static 0.85` 用于设置 SGLang 可以使用的 GPU 显存比例。[第 3.2 节](#s-mem-fraction-static-and-startup-sizing)会说明如何选这个值。

首次启动会下载权重。之后服务会规划显存并准备内核。等待日志出现最后一行：

```listing
title: 我们的 L4 服务启动日志
source: capture/gpu/out-l4/server-default.log
lang: text
note: 从启动日志截取五行；其间的导入、下载和警告信息略去。
---
[2026-12-05 15:30:40 PID2560356] KV Cache is allocated. dtype: torch.bfloat16, #tokens: 22939, K size: 1.58 GB, V size: 1.58 GB
…
[2026-12-05 15:31:12 PID2560356] max_total_num_tokens=22939, chunked_prefill_size=4096, max_prefill_tokens=16384, max_running_requests=2048, context_len=40960, available_gpu_mem=1.39 GB
…
[2026-12-05 15:31:12 PID2560356] Tree cache initialized: source=default impl=UnifiedRadixCache hybrid_swa=False hybrid_ssm=False hicache_attached=False
[2026-12-05 15:31:12] Engine startup timings (s): load_weight=3.64, kv_cache_allocation=0.45, scheduler_e2e=40.48, cuda_graph={prefill=29.33, decode=2.13, target_verify=0.00, draft_prefill=0.00, draft_decode=0.00, draft_extend=0.00}, tokenizer_e2e=51.63
…
[2026-12-05 15:31:14] The server is fired up and ready to roll!
```

权重已在磁盘上，所以加载只花了 3.64 秒。启动仍用了约 52 秒，其中一半以上（29.33 秒）用于捕获 prefill 的 CUDA graph。在 0.5.22 上，同一张卡的同样启动用了 69 秒，其中 prefill graph 捕获占 48.33 秒。同一台机器再次启动时，可以复用 `~/.cache/sglang` 中编译好的内核。

### 服务启动失败时 {#s-install-sglang-and-serve-your-first-model-if-the-server-does-not-start}

查看日志最后一行错误，再按现象排查：

- **日志提到 `Python.h`、`nvcc` 或 `-lcudart`。** 主机缺少完整 CUDA 工具包。使用 Docker，或按[第 7.1 节](#s-operating-sglang)修复四个依赖问题。
- **日志报告 GPU 显存不足。** 模型和缓存放不进显存。调低 `--mem-fraction-static`，或换更小的模型。[第 3.2 节](#s-mem-fraction-static-and-startup-sizing)展示了崩溃和修复过程。
- **下载失败。** 检查网络和模型名称。启用 `HF_HUB_OFFLINE=1` 时，模型必须已在本地缓存。
- **其他程序占用了 30000 端口。** 使用 `--port 30001` 启动，并在下文的每个请求中使用相同端口。

## 用 curl 发送请求 {#s-install-sglang-and-serve-your-first-model-send-a-request-with-curl}

打开第二个终端，将请求发送给 SGLang 原生 API：

```bash
curl -s http://127.0.0.1:30000/generate \
  -H 'Content-Type: application/json' \
  -d '{"text": "The capital of France is", "sampling_params": {"max_new_tokens": 12, "temperature": 0}}'
```

我们的 L4 服务返回了以下结果：

```listing
title: 原生 API 返回的答案
source: capture/gpu/out-l4/generate.txt
lang: json
note: 从 /generate 响应截取；省略 token ID、请求 ID，以及 e2e_latency 之外的计时字段。
---
  "text": " Paris. The capital of Italy is Rome. The capital of",
…
  "meta_info": {
…
    "finish_reason": {
      "type": "length",
      "length": 12
…
    "prompt_tokens": 5,
…
    "completion_tokens": 12,
    "cached_tokens": 2,
…
    "e2e_latency": 0.7250392073765397,
```

温度设为 0 时，`Qwen/Qwen3-8B` 可能会生成与记录完全相同的文本。回答在 12 个 token 后停止，因为请求就要求生成 12 个；`finish_reason` 显示停止原因为 `length`。

五个 prompt token 中有两个已在缓存里。启动时服务先向自己发送了 “The capital city of France is”。我们的请求与预热 prompt 前两个 token 相同，所以前缀缓存跳过了它们。

## 用 OpenAI API 发送相同的问题 {#s-install-sglang-and-serve-your-first-model-send-the-same-question-through-the-openai-api}

大多数客户端使用 OpenAI 聊天 API，SGLang 在同一个端口提供了该接口。先用 curl 发送聊天请求：

```bash
curl -s http://127.0.0.1:30000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model": "default", "messages": [{"role": "user", "content": "Name one planet. Answer in one word."}], "max_tokens": 64, "temperature": 0, "chat_template_kwargs": {"enable_thinking": false}}'
```

```listing
title: OpenAI 聊天 API 返回的答案
source: capture/gpu/out-l4/generate.txt
lang: json
note: 从 /v1/chat/completions 响应截取；省略 ID、时间戳和元数据块。
---
  "model": "default",
…
      "message": {
        "role": "assistant",
        "content": "Earth",
…
      "finish_reason": "stop",
…
  "usage": {
    "prompt_tokens": 21,
    "total_tokens": 23,
    "completion_tokens": 2,
    "prompt_tokens_details": {
      "cached_tokens": 0
    },
    "reasoning_tokens": 0,
    "completion_tokens_details": {
      "reasoning_tokens": 0
    }
  },
```

问题包含七个英文单词，转换后是 21 个 prompt token。聊天模板在消息前后加入角色标记，规划上下文长度时也要计入它们。`"enable_thinking": false` 关闭 Qwen3 的思考模式，因此答案只有一个词，`reasoning_tokens` 为 0。1.0.0 的 usage 块还总会包含 `completion_tokens_details`，在 OpenAI 使用的位置重复给出 `reasoning_tokens` {{code}}。

现在用 Python 的 OpenAI 客户端发送相同请求：

```python
from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:30000/v1", api_key="none")
response = client.chat.completions.create(
    model="default",
    messages=[{"role": "user", "content": "Name one planet. Answer in one word."}],
    max_tokens=64,
    temperature=0,
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
)
print(response.choices[0].message.content)
```

脚本会打印响应中的 `content` 字段。记录中的捕获使用 Python 标准库发送相同 JSON，也得到了 `Earth`。服务器没有设置 `--api-key`，因此不会检查 key；请求里的值可以是任意字符串。

## 停止服务 {#s-install-sglang-and-serve-your-first-model-stop-the-server}

在服务终端按 **Ctrl+C** 停止服务 {{docs}}。生产环境只向主进程发送停止信号。[第 7.1 节](#s-operating-sglang)解释原因。

## 在 Apple silicon Mac 上运行 {#s-install-sglang-and-serve-your-first-model-on-an-apple-silicon-mac}

SGLang 也能通过 MLX 后端在 Apple silicon 上运行。你需要 macOS 14 或更新版本，以及约 8 GB 可用磁盘空间。从固定标签安装带 MLX extra 的 SGLang 1.0.0：

```bash
git clone --branch v1.0.0 --depth 1 https://github.com/sgl-project/sglang.git
cd sglang
uv venv -p 3.12 .venv && source .venv/bin/activate
cp python/pyproject_other.toml python/pyproject.toml
uv pip install -e "python[srt_mps]"
```

在记录所用的 Mac 上，安装 0.5.22 耗时 3 分 15 秒。使用小型 4-bit 模型启动服务：

```bash
SGLANG_USE_MLX=1 sglang serve --model-path mlx-community/Qwen3-0.6B-4bit \
  --disable-decode-cuda-graph --disable-prefill-cuda-graph \
  --enable-cache-report --mem-fraction-static 0.4
```

两个 graph 选项依据 1.0.0 文档中的 Apple 页面 {{docs}}。我们的 Mac 运行使用的是 `--disable-cuda-graph`：0.5.22 接受它，1.0.0 会在启动时拒绝它。我们的 Mac 结果来自那次 0.5.22 运行。

随后发送上面的同一个 `/generate` 请求。在 0.5.22 上，记录中的 Mac 回答为 " Paris, and the capital of Germany is Berlin. The capital"。小模型生成的文本不同，token 数相同。如果这台 Mac 还用于其他工作，应设置 `--mem-fraction-static`。[第 3.2 节](#s-mem-fraction-static-and-startup-sizing)展示未设置时遇到的崩溃。

```takeaways
- 在安装命令和镜像标签中固定 SGLang 版本。
- 只有 GPU 驱动的主机使用 Docker 镜像。
- 启动服务时加上 --enable-cache-report 和 --enable-metrics。
- 看到就绪日志后，再发送首个请求。
- 修改设置前，先将第一次回答与记录中的结果对照。
```

来源： capture/gpu/out-l4/sglang-version.txt, capture/gpu/out-l4/server-default.command.txt, capture/gpu/out-l4/server-default.log, capture/gpu/out-l4/generate.txt, capture/gpu/out-l4/environment.json, capture/one_request.py, capture/gpu/incidents/l4-toolchain-failures.txt, capture/out/generate.txt; docs/docs/get-started/install.mdx 和 docs/docs/get-started/quickstart.mdx，v1.0.0; docs/docs/hardware-platforms/apple_metal.mdx 和 python/pyproject_other.toml，v1.0.0; python/sglang/srt/entrypoints/openai/protocol.py（UsageInfo），v1.0.0; SGLang v1.0.0 发布说明（安装）; Docker Hub 标签 latest 和 v1.0.0，2026-12-05 读取; L4 捕获文件记录于 SGLang 1.0.0，Mac 捕获文件记录于 SGLang 0.5.22; 正文提到 0.5.22 行为之处，对应 v0.5.22 的同一文件; SGLang v1.0.0 发布说明.
