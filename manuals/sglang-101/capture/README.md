# SGLang 101 捕获工具

本工具通过 MLX 后端在 Apple silicon 上启动真实的 SGLang 服务，发送请求、运行官方基准，并将观察结果写入 `out/`。手册中的 listing 和实测数字来自这些文件。仓库保留的是上游录制证据，中文维护不将其表述为本次重新实测。

本工具以 SGLang 1.0.0 为目标。上游于 2026-12-05 和 2026-12-06 在 SGLang 1.0.0 上重新录制了 L4 配置：`gpu/summary/l4.json`，`gpu/out-l4/` 中 `gpu/run.py` 列出的每个文件（包括 `bench-random-c1`、`c8`、`c32`、`c64` 的 `.jsonl` 记录及其 `.txt` 报告），下文列出的扫描切片，以及 `gpu/out-l4/smoke-1.0/`。`out/` 和 `gpu/out-gb10/` 中的每个文件，以及 `gpu/summary/gb10.json`、`gpu/summary/l4-throttled.json`、`gpu/summary/miles-gb10.json`、`gpu/incidents/` 和 `gpu/summary/v0.5.22/l4.json`（冻结的 0.5.22 L4 汇总，vLLM、降频和共享显卡几幅图读取它）仍是 SGLang 0.5.22 的记录。

### 1.0 上的 L4 重跑

- 主机：两张 NVIDIA L4，驱动 615.71.09，没有 CUDA toolkit。`sglang==1.0.0`、`sgl-router==0.1.0`，以及来自 `https://flashinfer.ai/whl/cu130` 的 `flashinfer-jit-cache==0.7.4+cu130` 和 `flashinfer-jit-cache-sm89`。`pd` 配置另用 `mooncake-transfer-engine-cuda13==0.3.14`，并把 `LD_LIBRARY_PATH` 设为 `CUDA_HOME` 下的 `lib64` 文件夹。
- 工具链：`C_INCLUDE_PATH` 指向 `uv` 构建的 Python 3.12 头文件。`CUDA_HOME` 指向一个文件夹，其中 `bin`、`include` 和 `nvvm` 链接到 site-packages 中的 `nvidia/cu13`，另有含 `libcudart.so` 的 `lib64` 文件夹。设置 `HF_HUB_OFFLINE=1`，并把 `SGLANG_KIT_DATASET` 指向本地 ShareGPT 文件。
- 扫描与 0.5.22 运行一样使用 `--cool 72`。单卡配置同时在两张卡上运行，端口为 30000 和 31000。双卡配置随后单独运行。
- 在 `l4` 配置上，`gpu/run.py` 把 `server-eagle3-no-env.log` 记录为一次正常启动，因为 L4 的草稿模型声明的上下文与目标模型相同。
- `pd` 每个点运行三个种子。`pd-swap` 在全部七个并发值上每点只运行一个种子（种子 1），正文在其数字旁注明“在 1.0 上每点只运行一次”。`tp2` 在两张空闲卡上启动后卡在 NCCL 初始化，没有运行结果，`gpu/incidents/l4-tp2-nccl-init-hang-1.0.txt` 记录了这一情况。
- `vllm` 配置不在本次重跑范围内。它们的 0.5.22 数字保留在 `gpu/summary/v0.5.22/l4.json`。
- `gpu/out-l4/` 中从 1.0 运行重新切出的扫描切片：`server-load-default.log`、`server-load-fp8.log`、`server-load-eagle3.log`、`server-load-triton.log`、`server-load-graphs-on-off.log`、`server-load-c64-scheduler.log`、`server-prefix-default.log`、`server-prefix-no-radix-cache.log`、`server-small-pool-bf16-fp8.log`、`server-waves-default.log`、`server-working-set-default.log`、`server-working-set-hicache.log`。该文件夹中的其他切片仍是 0.5.22 记录。

## 要求

- 运行 macOS 14 或更新版本的 Apple silicon Mac。
- 从 `v1.0.0` 标签安装 SGLang 1.0.0，使用 `python/pyproject_other.toml` 和 `srt_mps` extra，步骤见下文的重跑清单。
- `PATH` 中有 `sglang` 命令；首次运行需要网络，将 `mlx-community/Qwen3-0.6B-4bit` 下载到 Hugging Face 缓存。

## 运行

```bash
python3 capture/run.py           # 将全部记录写入 capture/out/
python3 capture/run.py --check   # 记录到临时目录并比较
python3 capture/run.py --only small-pool   # 只记录一种服务器配置
```

使用 SGLang 环境中的 Python。完整运行会启动四个服务器，在上游录制的 Mac 上耗时 20–25 分钟。`--check` 用时相同。缺少 Apple silicon 上的 SGLang 1.0.0 和 MLX 时，`--check` 输出 `skipped` 及原因，以 0 退出。

## 记录内容

| 服务器 | 通用参数之外添加的参数 | 文件 |
|---|---|---|
| default | 无 | `generate.txt`, `cache-experiment.txt`, `bench-random-c1.txt`, `bench-random-c8.txt`, `bench-random-c32.txt`, `bench-shared-prefix.txt`, `metrics.txt` |
| no-radix-cache | `--disable-radix-cache` | `no-radix-cache-bench-shared-prefix.txt`, `no-radix-cache-metrics.txt` |
| no-overlap | `--disable-overlap-schedule` | `no-overlap-bench-random-c8.txt`（服务崩溃，见日志） |
| small-pool | `--max-total-tokens 4096` | `small-pool-bench-long-output-c16.txt`, `small-pool-metrics.txt` |

通用参数为 `--model-path mlx-community/Qwen3-0.6B-4bit --disable-decode-cuda-graph --disable-prefill-cuda-graph --enable-cache-report --enable-metrics --mem-fraction-static 0.4`，并设置 `SGLANG_USE_MLX=1`。`out/` 中的 0.5.22 记录显示的是 `--disable-cuda-graph`，SGLang 1.0 已移除该参数。每个服务器写入 `server-<name>.log`，`server-<name>.command.txt` 保存完整命令。`serve-help.txt` 是 `sglang serve --help` 的输出，`environment.json` 记录版本。每个 `.txt` 旁的基准 JSONL 文件保存基准程序写出的单次运行记录。

`one_request.py` 发送一个原生 `/generate` 请求和一个 OpenAI 聊天请求。`cache_experiment.py` 将同一个 3,000-token system prompt 以三种形式各发送五次：保持原样、开头添加随机请求 ID、末尾添加相同 ID。

## `--check` 比较什么

每次计时都会变化，检查只比较应保持稳定的事实：

- 温度为 0 时生成的文本和 token 数；
- 各缓存实验的缓存 token 中位数，以及两个 ID 实验是否分别低于 50、高于 2,900；
- 各基准的成功请求数、输入与输出 token 总数；
- 每个服务日志中的 `bytes_per_slot`、tree cache 行和所有 `RuntimeError` 行；
- 指标名集合与 `sglang serve` 选项集合；
- 服务启动命令。

基准输出中的主目录绝对路径替换为 `~`。

`oom-exploratory.log` 并非由本工具录制。它来自工具编写前使用默认内存比例的一次探索运行，第 3.2 节已注明。

## GPU 工具

`gpu/` 为单张 NVIDIA GPU 提供第二套工具。需要 Linux、NVIDIA 驱动、PyPI 的 `sglang==1.0.0`，以及 `PATH` 中的 `sglang` 命令。`pd` 和 `pd-swap` 配置还需要 PyPI 的 `sgl-router==0.1.0`，以及 `PATH` 中的 `sgl-router` 命令。上游在自己的机器录制，没有在 CI 运行。首个服务器启动前，`run.py` 和 `sweep.py` 下载模型，以及 `sglang.benchmark.serving` 的 `random` 数据集所需的 ShareGPT 文件，并通过 `--dataset-path` 传入。随后为每个服务器和基准设置 `HF_HUB_OFFLINE=1`，捕获过程中不访问 Hub。运行一次后，或模型已存在 Hugging Face 缓存时，自行设置 `HF_HUB_OFFLINE=1` 即可离线运行。将 `SGLANG_KIT_DATASET` 指向本地 `ShareGPT_V3_unfiltered_cleaned_split.json` 可跳过下载。用 `SGLANG_KIT_PROFILE` 选择硬件配置：

| 配置 | 模型 | 内存比例 | 输出 |
|---|---|---|---|
| `gb10` | `Qwen/Qwen3-30B-A3B-Instruct-2507`、其 FP8 checkpoint，以及 EAGLE-3 草稿模型 `lmsys/SGLang-EAGLE3-Qwen3-30B-A3B-Instruct-2507-SpecForge-Nex` | 0.7 | `gpu/out-gb10/`, `gpu/summary/gb10.json` |
| `l4` | `Qwen/Qwen3-8B`、`Qwen/Qwen3-8B-FP8`，以及 EAGLE-3 草稿模型 `Tengyunw/qwen3_8b_eagle3` | 0.85 | `gpu/out-l4/`, `gpu/summary/l4.json` |

```bash
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py --check
python3 capture/gpu/sweep.py --profile gb10 --sweep load --configs default fp8 eagle3 no-cuda-graph
python3 capture/gpu/summarize.py gb10
```

| 文件 | 作用 |
|---|---|
| `gpu/run.py` | 启动八种服务器：默认配置、关闭 CUDA graph、关闭基数缓存、关闭重叠调度、4,096-token 池、FP8 权重与 FP8 KV 缓存、EAGLE-3、确定性推理。`eagle3-no-env` 在 `gb10` 配置上检查 EAGLE-3 上下文长度拒绝，在 `l4` 上记录一次正常启动，因为其草稿模型声明的上下文与目标模型相同；`--only idle-probe` 运行 `ttft_idle_probe.py` |
| `gpu/offline.py` | 一次下载模型与 ShareGPT 文件，随后设置 `HF_HUB_OFFLINE=1`，为每个 `random` 基准添加 `--dataset-path` |
| `gpu/sweep.py` | 使用种子 1、2、3 和 `--output-details` 运行 `load`、`rate`、`prefix`、`waves`、`working-set`、`mixed` 扫描，写入 `gpu/runs/<profile>/<sweep>/<config>/`。`dp2`、`dp2-tokens`、`tp2`、`moe-tp2`、`pd`、`pd-swap` 配置要求 `CUDA_VISIBLE_DEVICES` 中有两张 GPU；`vllm` 在同一显卡上以与 SGLang 相同的 KV 池启动 vLLM。`pd` 和 `pd-swap` 启动 `sgl-router --model-id <model> --worker-urls <prefill> <decode>`，并等待其 `/readyz` |
| `gpu/miles_grpo.py` | 在 `radixark/miles` 镜像中运行短 GRPO 任务，使用普通模式或 `MILES_TRUE_ON_POLICY=1`，运行 `MILES_NUM_ROLLOUT` 步（默认 12），可用 `MILES_SEED` 设置训练和 rollout 种子 |
| `gpu/miles_summary.py` | 将 Miles 日志归约为 `gpu/summary/miles-gb10.json`：每步奖励、响应长度、rollout 时间、rollout 与训练对数概率差，以及阶段计时 |
| `gpu/summarize.py` | 将运行记录归约为 `gpu/summary/<profile>.json`：每个点的中位数、最小值、最大值、goodput，以及 TTFT 和 TPOT 分位数 |
| `gpu/determinism_probe.py` | 将同一个温度为 0 的 prompt 单独发送五次，再放入 16 个请求的批次发送五次，统计不同答案的数量 |
| `gpu/structured_probe.py` | 先不带 schema 发送问题，再使用新 JSON schema、重复使用该 schema 两次，最后使用第二个新 schema |
| `gpu/incidents/` | 手册事故的证据：L4 工具链失败、热降频、GB10 内存保护，以及驱动内存消息 |

每次扫描前，`gpu/sweep.py` 最多等待 900 秒，让 GPU 冷却到 65 C。运行中每秒采样一次 `nvidia-smi`，写入运行记录旁的 `.gpu.csv`。`gpu/summarize.py` 为每个点添加 SM 时钟中位数、最高温度，以及热降速标志置位的样本比例。Goodput 只统计首 token 延迟低于 1 秒且平均每 token 时间低于 100 ms 的请求。

`vllm` 配置要求独立的 vLLM 环境，由 `VLLM_BIN` 指定。它用 `--num-gpu-blocks-override` 固定为 SGLang 在同一显卡上获得的池容量：干净 L4 上为 1,506 个 16-token 块。它还将 `--max-model-len` 限为 8,192，因为池无法容纳一个完整上下文请求时，vLLM 会拒绝启动。它同时设置 `VLLM_USE_FLASHINFER_SAMPLER=0`。在上游 L4 上，`pip install vllm` 带来的 FlashInfer 0.7.0.post1 sampler 无法使用同次安装的 CUDA 13.4 编译器编译，基准则使用贪心采样。

`gb10` 配置的 EAGLE-3 服务需要 `SGLANG_ALLOW_OVERWRITE_LONGER_CONTEXT_LEN=1`，因为草稿声明的上下文为 2,048 token，目标模型为 262,144。工具设置该变量，并写入 `server-eagle3.command.txt`。

GPU 工具的 `--check` 比较每个基准的 token 与请求数、生成 token 数、结构化答案是否合法、温度为 0 单独运行时不同答案的数量、指标名、服务命令，以及每个服务日志的 `max_running_requests` 行。缺少 Linux、CUDA 或对应配置所需的 GPU 内存时，输出 `skipped` 及原因，以 0 退出。跳过不构成 GPU 验证通过。

## SGLang 1.0 重跑清单

手册记录的是 SGLang 1.0.0，原先的实测来自 0.5.22，这次重跑用来替换它们。使用录制运行，不要用 `--check`。检查会与 0.5.22 文件比较，因此按设计就会报告偏差。

### Mac，Apple silicon

```bash
git clone --branch v1.0.0 --depth 1 https://github.com/sgl-project/sglang.git
cd sglang
uv venv -p 3.12 .venv && source .venv/bin/activate
cp python/pyproject_other.toml python/pyproject.toml
uv pip install -e "python[srt_mps]"
cd <this repository>/manuals/sglang-101
python3 capture/run.py
python3 capture/shutdown_probe.py capture/out/shutdown-exploratory.log > capture/out/shutdown-exploratory.txt
```

`capture/run.py` 会重写 `out/` 中除 `oom-exploratory.log` 和两个关停文件之外的每个文件，包括 `serve-help.txt`、`environment.json` 和每个 `server-*.command.txt`。`serve-help.txt` 预计会变化，因为 1.0 删除并新增了选项。`shutdown_probe.py` 把服务日志写入参数指定的文件，并打印客户端看到的内容，重定向会保存这部分输出。

### GPU 配置，l4 与 gb10

在每台机器的同一个环境中安装 `sglang==1.0.0` 和 `sgl-router==0.1.0`。从 `gpu/runs/<profile>/` 中没有 0.5.22 结果的工具副本开始。`sweep.py` 会跳过 `.jsonl` 已存在的每个点，`summarize.py` 会读取该目录下的每个文件夹，所以旧运行会与新运行混在一起。L4 重跑时，上游把本分支的工具复制到节点上一个没有 `gpu/runs/` 的新文件夹，0.5.22 的运行保留在旧副本中。把 `gpu/runs/<profile>/` 移到 `gpu/runs/` 之外的文件夹也可以。当前会话的运行留在原处，因此中断的扫描可以续跑。然后在 `manuals/sglang-101` 下运行以下命令，把 `SGLANG_KIT_PROFILE` 和 `--profile` 设为 `l4` 或 `gb10`：

```bash
SGLANG_KIT_PROFILE=l4 python3 capture/gpu/run.py
python3 capture/gpu/sweep.py --profile l4 --sweep load --configs default fp8 eagle3 no-cuda-graph triton graphs-on-b graphs-off-b sglang-h2h vllm dp2 dp2-tokens
python3 capture/gpu/sweep.py --profile l4 --sweep rate --configs default fp8 sglang-h2h vllm dp2
python3 capture/gpu/sweep.py --profile l4 --sweep prefix --configs default no-radix-cache small-pool fp8-small-pool sglang-h2h vllm vllm-no-prefix-cache
python3 capture/gpu/sweep.py --profile l4 --sweep waves --configs default fp8 mixed-chunk sglang-h2h vllm
python3 capture/gpu/sweep.py --profile l4 --sweep working-set --configs default hicache
python3 capture/gpu/sweep.py --profile l4 --sweep mixed --configs default chunk-1024 mixed-chunk
python3 capture/gpu/sweep.py --profile l4 --sweep load --configs pd pd-swap tp2
python3 capture/gpu/summarize.py l4
```

```bash
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py
python3 capture/gpu/sweep.py --profile gb10 --sweep load --configs default fp8 eagle3 no-cuda-graph default-kv-max fp8-kv-max graphs-on-b graphs-off-b
python3 capture/gpu/sweep.py --profile gb10 --sweep rate --configs default fp8 default-kv-max fp8-kv-max
python3 capture/gpu/sweep.py --profile gb10 --sweep prefix --configs default no-radix-cache
python3 capture/gpu/sweep.py --profile gb10 --sweep waves --configs default fp8 graphs-on-b mixed-chunk
python3 capture/gpu/sweep.py --profile gb10 --sweep working-set --configs default
python3 capture/gpu/sweep.py --profile gb10 --sweep mixed --configs default chunk-1024 chunk-8192 graphs-on-b mixed-chunk
python3 capture/gpu/summarize.py gb10
```

这些配置列表与 `gpu/summary/l4.json` 和 `gpu/summary/gb10.json` 当前包含的配置一致。L4 汇总的 `mixed` 扫描还有 `default-second`，它是第二次 `default` 运行，以单独名称保存。重现它时，先把第一次的 `default` 文件夹移开，再运行一次 `default`。

各项运行的前提：

- `dp2`、`dp2-tokens`、`tp2`、`moe-tp2`、`pd` 和 `pd-swap` 要求 `CUDA_VISIBLE_DEVICES` 中有两张 GPU。上游的 L4 节点在 0.5.22 运行期间与他人共享第二张 GPU，1.0 运行期间则空闲，所以要先预约它。
- 每个 `vllm` 配置都要求独立的 vLLM 环境，由 `VLLM_BIN` 指定。`vllm-lock-*` 配置还需要 `SWEEP_LOCK_CLOCK`。
- `pd` 配置要求同一环境中装有 Mooncake：`mooncake-transfer-engine-cuda13`（上游 1.0 运行使用 0.3.14），且 `LD_LIBRARY_PATH` 中有 `libcudart.so.13`。在上游 L4 主机上，它位于上文 `CUDA_HOME` 的 `lib64` 文件夹。
- `pd` 配置需要 `sgl-router` 命令。它们使用 router 的默认策略，因此服务器启动时不带 `--kv-events-config`。使用 `--policy cache_aware` 的 router 要求每个服务器都带该参数，否则会记录 `kv-events: worker is not publishing; cache-aware routing disabled for this worker`，并按负载路由。
- `sgl-router` 收到 SIGTERM 后仍会占用端口并应答 30 s，这是其 `--shutdown-drain-secs` 的默认值。在此期间，同一端口上的新 router 会因 `Address already in use` 启动失败。所以 `sweep.py` 在启动服务器或 router 前，最多等待 90 s 让每个端口空出来。

### 重建与检查

```bash
cd ../..
node manuals/_shared/figkit.js build manuals/sglang-101
node scripts/audit_manuals.js --manual sglang-101
```

这两条命令在仓库根目录运行，即 `manuals/sglang-101` 往上两级。

以下文件会重新生成：

- Mac 上的 `out/*`，以及 `gpu/run.py` 写出的 `gpu/out-l4/*` 和 `gpu/out-gb10/*`。
- `gpu/summarize.py` 写出的 `gpu/summary/l4.json` 和 `gpu/summary/gb10.json`。
- 读取这两份汇总的 13 幅图表：fig-3-2c、fig-3-3c、fig-3-5c、fig-4-3b、fig-4-3c、fig-4-4b、fig-4-4c、fig-5-1c、fig-5-1d、fig-5-1e、fig-5-1g、fig-5-1h 和 fig-6-2c。
- 另有五幅图表读取冻结的 `gpu/summary/v0.5.22/l4.json`，重跑后不会变化：fig-5-1f（另读 `gpu/summary/l4-throttled.json`），vLLM 对比的 fig-5-3c、fig-5-3d 和 fig-5-3e，以及共享显卡事故的 fig-6-1c。只有当图所在章节改用新运行时，才把它指向 `gpu/summary/l4.json`。

本工具不写以下文件，所以在有人手动重做之前，它们仍是 0.5.22 记录：

- `gpu/incidents/`、`out/oom-exploratory.log`、`gpu/summary/l4-throttled.json`，以及 `gpu/out-miles/` 和 `gpu/summary/miles-gb10.json`。
- `gpu/out-l4/` 和 `gpu/out-gb10/` 中 `gpu/run.py` 不列出的文件，例如 `bench-pd-swap.txt`。每个这样的文件都是从某次扫描运行切出的片段，需要从 `gpu/runs/` 中的新运行重新切出。

重跑之后，把 `manual.json` 中的 pin 改为运行日期。再修改每节开头的版本标注，写明各台机器的数字对应的版本：Mac、GB10、vLLM 和事故记录保留 0.5.22 标注。最后对照新的来源文件逐一核对每段 listing。
