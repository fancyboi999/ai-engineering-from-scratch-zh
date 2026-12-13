# 07-05 完整 Transformer 视频设计

日期：2026-12-13。状态：设计确定，待写实施计划。

## 目标

在 hypit-productions 的 B 线（阶段 07 大画布白板）交付第 5 集：**07-05 完整的 Transformer —— Encoder 与 Decoder 如何拼装**。产出一集 1280×720 / 24 fps 的中文讲解片，含静音版与配音版、时间轴、字幕、逐场讲稿、构建与验收证据。

本集不改变既有产线结构：`lesson.json` + `deck.ts` + `episode.json` + `SCRIPT.md`，由 `tools/prepare-silent.mjs`、`tools/dub.py`、`hypit` CLI、`tools/validate-delivery.py` 串起来。

## 范围

- 只做 07-05 一集正片（16:9 主片）。不出 3:4 小红书发布包。
- 不改动 07-01 ~ 07-04、`packages/board-kit`、`self-attention-whiteboard`。
- 不 commit、不 push、不开 PR；改动留在工作区。
- 配音改用 **MiniMax**（用户 2026-12-13 指令），新增一个 TTS 后端；`volc` / `cosy` / `edge` 三条既有路径零改动。

## 内容设计

来源：`phases/07-transformers-deep-dive/05-full-transformer/docs/zh.md` 与 `code/main.py`。
档位：T-L。13 场 × 3 句 = 39 句，约 1900 字。

叙事主线：**六个部件 → 两种 block → 唯一非方阵的矩阵 → 参数账 → 选型**。

| 场 | 标题 | 必须立住的东西 |
|---|---|---|
| s01 | 三个部件已经就位 | 接住 07-02/03/04（Q/K/V、多头、位置）；抛出「一个注意力层不是模型，怎么叠 32 层不崩」 |
| s02 | 六个部件：把一层变成一块砖 | 前三个给能力（自注意力、FFN、cross），后三个保深度（残差、归一化、pre-norm 接线） |
| s03 | 一个向量的旅程：残差流 | `x + f(x)` 主干不断；没有残差梯度过不了约六层 |
| s04 | Encoder：两条子层，双向 | 接线图；无掩码；BERT / T5 编码器 / ModernBERT |
| s05 | Decoder：三条子层 | 掩码 `j ≤ i`；cross-attention 是编码器信息唯一入口 |
| s06 | Cross-attention：唯一不是方阵的矩阵 | 实跑 (5,6) vs 自注意力 (5,5) |
| s07 | Pre-norm vs post-norm | 2017 post-norm → warmup 难题 → 2026 pre-norm 为默认 |
| s08 | 2026 的 block：五个替换 | RMSNorm / SwiGLU / RoPE / GQA / 去偏置；骨架不变 |
| s09 | SwiGLU 的账：参数从哪来 | 同 d=8、r=2.0：512 → 640，FFN 256 → 384；所以 r 从 4 降到 2.6 |
| s10 | 参数量账：一层 198M，32 层 6.3B | `4d²=67M` + `3rd²=131M`；加约 1B 嵌入 ≈ 8B |
| s11 | 三种架构怎么选 | 纯编码器 / 纯解码器 / 编码器-解码器，各配真实模型名 |
| s12 | 回顾：六部件与两种 block | 相机回扫 s02→s04→s05→s06 |
| s13 | 小结 + 互动 | 结尾提问引导评论区，钩住下一课 BERT |

开场钩子在第 1 场第 1 句之前由标题卡承担：副标题「注意力是主角，其余都是让你能叠深的脚手架」。

## 证据与诚实边界

| 数字 | 来源 | 画面标注 |
|---|---|---|
| 编码 (6,8)→(6,8)、解码 (5,8)→(5,8)、首 3 行输出值 | `code/main.py` 实跑，写入 `evidence/course-run.txt` | 本机实跑，随机初始化，不宣称学到语义 |
| cross 分数 (5,6)、自注意力 (5,5) | 本机形状探针，写入 `evidence/shape-probe.txt` | 形状事实 |
| 512 / 640、FFN 256 / 384 | 同文件计数（d=8、r=2.0） | 同参数下的 toys |
| 67M / 131M / 198M / 6.3B / 8B | 课文正文算术 | 「按 Llama 3 8B 量级估算，非本机测量」 |
| 模型名单、2.6× 扩展、SwiGLU 增益、pre-norm 默认 | 课文正文与公开论文 | 不写成实测 |

**明确不做的一个镜头**：本课练习 2 声称 post-norm 叠 12 层激活会爆炸。2026-12-13 本机实跑（12 层、d=8）显示 post-norm 每层输出 RMS 恒为 1.0000——那是归一化的定义使然，不是测量所得，不能当「爆炸」的证据。因此 s07 只讲现象、原因与 2026 年的默认选择，不放该数字。

全片不训练，只做前向与参数计数。练习 3 的训练结论不入片。

## 画面设计

- board-kit 大画布：世界坐标 4400×3400，`spotifyCamera` 平移巡览，`style:{hand:true}` 手绘抖动。
- 图形全部程序化 SVG：`isoBox`（卡片体积 + 落影）、`isoHeat`（注意力 / 掩码矩阵）、子层块 + 箭头接线图、参数量三格柱。
- 密度：每场 8–14 个图元，铺满 100–1180 × 120–560（00-01 的教训：图元太少缩略图像空画布）。
- 场内镜头只推拉 `local.z`，中心不动，避免标题被切。
- `camera.recap` 回扫 s02、s04、s05、s06；`local.z` 数组长度必须等于场景数。

## 配音：新增 MiniMax 后端

接口已验证（2026-12-13）：

- `POST https://api.minimax.chat/v1/t2a_v2`，`Authorization: Bearer <key>`。
- `api.minimaxi.com` 同一后端可用；`api.minimax.io` 返回 2049，不使用。
- `model=speech-02-hd`，`output_format=hex`，32000 Hz / 128 kbps / mp3 / 单声道。
- 实测 30 字约 6.4 秒（≈4.7 字/秒），与配音版实测语速同一量级，时间轴公式不变。
- 音色：`Chinese (Mandarin)_News_Anchor`（用户 2026-12-13 选定）。

新增 `tools/minimax_tts.py`：

```python
class MinimaxTTS:
    def __init__(self, voice='Chinese (Mandarin)_News_Anchor', speed=1.0,
                 token='', model='speech-02-hd', endpoint='https://api.minimax.chat'): ...
    def synthesize(self, text, out_path) -> Path: ...   # 与 VolcTTS / CosyTTS 同签名
```

- 凭证只读环境变量：`MINIMAX_TTS_TOKEN`，回落到 `MINIMAX_API_KEY`。
- **已知陷阱**：本机环境里的 `MINIMAX_API_KEY` 是另一个服务的无效 key（`sk-c…`，三套域名一律 2049）。因此 2049 必须报成明确诊断，而不是「failed」。
- 校验：`base_resp.status_code == 0`、hex 非空、字节数在 500 B – 32 MiB、写盘后再核对文件存在。
- `dub.py` 只加一行：`'minimax': {'cls': MinimaxTTS, 'voice': 'Chinese (Mandarin)_News_Anchor', 'ext': 'mp3', 'mode': 'dubbed-minimax-v1', 'label': 'MiniMax speech-02-hd'}`。缓存目录自动落到 `tools/tts-cache/minimax-<voice>-s<speed>/`。

语速：默认 1.0。若成片总时长明显超出 6–7 分钟目标，按实测调整到 1.1 并重跑（缓存按速度隔离）。

## 交付物

新建：

- `episodes/07-05/{lesson.json, deck.ts, episode.json, SCRIPT.md}`

由 `prepare-silent.mjs` 生成：

- `timing-silent.json`、`authors/{look.svs,silent.svml}`、`runs/{silent,probe}.svrun`、`src/activation.ts`、`package.json`、`assets/subtitles-silent.srt`、`evidence/camera-silent.json`

配音轮生成：

- `timing-dubbed.json`、`assets/narration-dubbed.wav`、`assets/subtitles-dubbed.srt`、`authors/dubbed.svml`、`runs/dubbed.svrun`

成片（不入库）：

- `output/07-05-silent-v1.mp4`、`output/07-05-dubbed.mp4`

证据（入库）：

- `evidence/course-run.txt`、`evidence/shape-probe.txt`、`evidence/final-contact-sheet.jpg`、`evidence/final-frames/`、`evidence/media-validation.json`、`evidence/dubbed-validation.json`

记录：

- `episodes/07-05/REVIEW.md`（验收）、`PROGRESS.md` 追加一节

## 验证

按顺序执行，全部通过才算交付：

1. `cd ai-engineering-zh && npm test`（board-kit 用例）
2. `node tools/prepare-silent.mjs 07-05`（`assertDeck` + 相机连续性）
3. `hypit runtime up`、`hypit check runs/silent.svrun`、`hypit build runs/silent.svrun --follow`、`hypit get <build> --output final.video --to output/07-05-silent-v1.mp4`
4. `python3 tools/validate-delivery.py 07-05 silent-v1`（含无内嵌字幕轨、无同目录外挂字幕）
5. `python3 tools/dub.py 07-05 --backend minimax`，再 build `runs/dubbed.svrun`
6. `python3 tools/validate-delivery.py 07-05 dubbed`（额外断言旁白母带时长与时间轴一致）
7. 全片解码零错误 + 逐场抽帧目视（重叠、越界、孤字、字幕压画面）+ 生成联系表

## 风险

- **渲染时长**：约 400 秒 × 24 fps ≈ 9600 帧，本机约 25 分钟/版，两版约 50 分钟。分段跑，中途抽静帧自审。
- **长英文术语**：旁白含 Transformer / cross-attention / RMSNorm 等，MiniMax 混读需在合成后抽 2–3 句回听，必要时改写为中文读法。
- **MiniMax 字符上限**：单句远低于上限，无需分片；但 39 句逐句调用要保证缓存命中与断点续跑（`dub.py` 已有按句缓存）。
