# 07-05 完整 Transformer 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 hypit-productions 交付 07-05《完整的 Transformer —— Encoder 与 Decoder 如何拼装》一集 1280×720 中文讲解片，含静音版、MiniMax 配音版、时间轴、字幕、证据与验收记录。

**Architecture:** 一集一个 hypit 大画布工程：`lesson.json`（13 场 × 3 句）驱动 `deck.ts`（13 个绘制函数），`tools/prepare-silent.mjs` 按字数推算时间轴并生成 svml/svrun/SRT；`tools/dub.py` 新增 `minimax` 后端，用真实语音时长重写时间轴后再构建配音版。

**Tech Stack:** TypeScript / HTML / SVG（board-kit）、Hypit CLI 0.2.17、Node 20+、Python 3.14 stdlib、MiniMax `speech-02-hd` T2A、FFmpeg / ffprobe。

**Spec:** `docs/superpowers/specs/2026-12-13-phase-07-05-full-transformer-design.md`

## Global Constraints

- 工作目录 `hypit-productions/ai-engineering-zh/`；不建 worktree、不切分支、不 commit、不 push、不开 PR。
- 不修改 07-01 ~ 07-04、`packages/board-kit/`、`self-attention-whiteboard/`；`primitives.ts` 若必须改，先 `npm test` 且非手绘模式输出逐字节不变。
- 成片 1280×720 / 24 fps / H.264+AAC；`audio: false` 的静音版与配音版分别导出，不互相覆盖。
- 配音后端 MiniMax：`model=speech-02-hd`、`voice=Chinese (Mandarin)_News_Anchor`、`output_format=hex`、32000 Hz / 128 kbps / mp3 / 单声道，`speed=1.0`。
- 凭证只经环境变量 `MINIMAX_TTS_TOKEN`（回落 `MINIMAX_API_KEY`）；本机环境变量 `MINIMAX_API_KEY` 是**无效 key**（2049），不得写入仓库或落盘。
- 仓库源码、注释、文档用英文；旁白与画面教学文案用中文。
- 字幕只落 `assets/`，绝不落 `output/`；成片无内嵌字幕轨。
- 每个画面数字必须能回溯到 `evidence/course-run.txt`、`evidence/shape-probe.txt` 或课文正文；估算值必须在画面标注。
- 全片不训练模型，只做前向与参数计数。
- `evidence/` 入库；`output/`、`.hypit/`、`*.wav`、`tools/tts-cache/` 不入库。

---

### Task 1: MiniMax TTS 后端

**Files:**
- Create: `hypit-productions/ai-engineering-zh/tools/minimax_tts.py`
- Create: `hypit-productions/ai-engineering-zh/tools/test_minimax_tts.py`
- Modify: `hypit-productions/ai-engineering-zh/tools/dub.py:44-54`（BACKENDS 表与文件头 usage）

**Interfaces:**
- Produces: `MinimaxTTS(voice='Chinese (Mandarin)_News_Anchor', speed=1.0, token='', model='speech-02-hd', endpoint='https://api.minimax.chat')`，方法 `build(text) -> (url, headers, body_bytes)`、`synthesize(text, out_path) -> Path`、`preflight()`；`dub.py` 中 `BACKENDS['minimax'] = {'cls': MinimaxTTS, 'voice': 'Chinese (Mandarin)_News_Anchor', 'ext': 'mp3', 'mode': 'dubbed-minimax-v1', 'label': 'MiniMax speech-02-hd'}`。
- Consumes: `dub.py` 已有的 `tts.synthesize(text, out_path)` 契约（与 `VolcTTS` / `CosyTTS` / `EdgeTTS` 相同）。

- [ ] **Step 1: 写失败测试**

```python
# tools/test_minimax_tts.py
import json, sys, unittest
from pathlib import Path
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from minimax_tts import MinimaxTTS, MinimaxError

HEX = "49443304000000000000" * 60  # 600 bytes, above the minimum accepted payload

class BuildTest(unittest.TestCase):
    def test_build_shape(self):
        t = MinimaxTTS(token="k-123", voice="Chinese (Mandarin)_News_Anchor", speed=1.1)
        url, headers, body = t.build("你好。")
        self.assertEqual(url, "https://api.minimax.chat/v1/t2a_v2")
        self.assertEqual(headers["Authorization"], "Bearer k-123")
        payload = json.loads(body)
        self.assertEqual(payload["model"], "speech-02-hd")
        self.assertEqual(payload["output_format"], "hex")
        self.assertAlmostEqual(payload["voice_setting"]["speed"], 1.1)
        self.assertEqual(payload["voice_setting"]["voice_id"], "Chinese (Mandarin)_News_Anchor")

    def test_preflight_rejects_missing_token(self):
        t = MinimaxTTS(token="")
        with self.assertRaises(MinimaxError) as ctx:
            t.preflight()
        self.assertIn("MINIMAX_TTS_TOKEN", str(ctx.exception))

    def test_decode_writes_mp3(self):
        t = MinimaxTTS(token="k")
        with tempfile.TemporaryDirectory() as d:
            out = t._write_hex(HEX, Path(d) / "a.mp3")
            self.assertEqual(out.stat().st_size, 600)

    def test_truncated_payload_is_rejected(self):
        t = MinimaxTTS(token="k")
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(MinimaxError) as ctx:
                t._write_hex("49443304", Path(d) / "a.mp3")
            self.assertIn("outside", str(ctx.exception))

    def test_bad_status_is_diagnosed(self):
        t = MinimaxTTS(token="k")
        with self.assertRaises(MinimaxError) as ctx:
            t._check({"base_resp": {"status_code": 2049, "status_msg": "invalid api key"}})
        msg = str(ctx.exception)
        self.assertIn("2049", msg)
        self.assertIn("MINIMAX_API_KEY", msg)

if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: 跑测试确认失败**

Run: `cd hypit-productions/ai-engineering-zh && python3 -m unittest tools/test_minimax_tts.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'minimax_tts'`

- [ ] **Step 3: 实现后端**

```python
#!/usr/bin/env python3
"""MiniMax T2A backend for dub.py.

Same interface as VolcTTS / CosyTTS / EdgeTTS: synthesize(text, out_path) -> Path.

Verified 2026-12-13 against the live API:
    POST https://api.minimax.chat/v1/t2a_v2
    Authorization: Bearer <key>
    {"model":"speech-02-hd","text":"...","stream":false,
     "voice_setting":{"voice_id":"Chinese (Mandarin)_News_Anchor","speed":1.0},
     "audio_setting":{"sample_rate":32000,"bitrate":128000,"format":"mp3","channel":1},
     "output_format":"hex"}
    -> {"base_resp":{"status_code":0},"data":{"audio":"<hex>"},"extra_info":{...}}

api.minimaxi.com serves the same backend; api.minimax.io rejected the same key
with 2049, so the default stays api.minimax.chat.

Credentials come from the environment only. The ambient MINIMAX_API_KEY on this
machine belongs to a different service and is rejected with 2049 — that is why
2049 must produce an actionable message instead of a bare "failed".
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_ENDPOINT = "https://api.minimax.chat"
DEFAULT_MODEL = "speech-02-hd"
DEFAULT_VOICE = "Chinese (Mandarin)_News_Anchor"
MAX_TEXT = 3000
MIN_AUDIO, MAX_AUDIO = 256, 32 * 1024 * 1024


class MinimaxError(RuntimeError):
    pass


class MinimaxTTS:
    def __init__(self, endpoint="", token="", voice=DEFAULT_VOICE, model="",
                 speed=1.0, sample_rate=32000, timeout=120):
        self.endpoint = (endpoint or os.environ.get("MINIMAX_TTS_ENDPOINT", "")
                         or DEFAULT_ENDPOINT).rstrip("/")
        self.token = (token or os.environ.get("MINIMAX_TTS_TOKEN", "")
                      or os.environ.get("MINIMAX_API_KEY", ""))
        self.voice = voice or os.environ.get("MINIMAX_TTS_VOICE", DEFAULT_VOICE)
        self.model = model or os.environ.get("MINIMAX_TTS_MODEL", "") or DEFAULT_MODEL
        self.speed = speed
        self.sample_rate = sample_rate
        self.timeout = timeout

    @property
    def url(self):
        return self.endpoint + "/v1/t2a_v2"

    def preflight(self):
        if not self.token:
            raise MinimaxError(
                "missing token: set MINIMAX_TTS_TOKEN (falls back to MINIMAX_API_KEY)")

    def build(self, text):
        if not isinstance(text, str) or not text.strip():
            raise MinimaxError("text must be a non-empty string")
        if len(text) > MAX_TEXT:
            raise MinimaxError(f"MiniMax accepts at most {MAX_TEXT} characters, got {len(text)}")
        body = json.dumps({
            "model": self.model,
            "text": text,
            "stream": False,
            "voice_setting": {"voice_id": self.voice, "speed": self.speed,
                              "vol": 1.0, "pitch": 0},
            "audio_setting": {"sample_rate": self.sample_rate, "bitrate": 128000,
                              "format": "mp3", "channel": 1},
            "output_format": "hex",
        }, ensure_ascii=False).encode("utf8")
        headers = {"Content-Type": "application/json",
                   "Authorization": f"Bearer {self.token}"}
        return self.url, headers, body

    def _check(self, payload):
        base = payload.get("base_resp") or {}
        code = base.get("status_code")
        if code == 0:
            return payload
        msg = base.get("status_msg", "")
        hint = ""
        if code == 2049:
            hint = (" — the key was rejected. The ambient MINIMAX_API_KEY on this "
                    "machine belongs to another service; pass a MiniMax console key "
                    "via MINIMAX_TTS_TOKEN instead.")
        raise MinimaxError(f"MiniMax status {code}: {msg}{hint}")

    def _write_hex(self, audio_hex, out_path):
        if not audio_hex:
            raise MinimaxError("MiniMax returned no audio")
        raw = bytes.fromhex(audio_hex)
        if not (MIN_AUDIO <= len(raw) <= MAX_AUDIO):
            raise MinimaxError(f"MiniMax returned {len(raw)} bytes, outside "
                               f"{MIN_AUDIO}..32MiB")
        out_path = Path(out_path)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(raw)
        return out_path

    def synthesize(self, text, out_path):
        url, headers, body = self.build(text)
        self.preflight()
        req = urllib.request.Request(url, data=body, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                payload = json.loads(r.read())
        except urllib.error.HTTPError as e:
            raise MinimaxError(f"MiniMax HTTP {e.code}: "
                               f"{e.read()[:400].decode('utf8', 'replace')}") from None
        except urllib.error.URLError as e:
            raise MinimaxError(f"MiniMax transport failed ({e.reason})") from None
        self._check(payload)
        return self._write_hex((payload.get("data") or {}).get("audio"), out_path)


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    tts = MinimaxTTS()
    if "--dry-run" in argv:
        url, headers, body = tts.build("你好，测试。")
        print(json.dumps({"url": url,
                          "headers": {k: ("Bearer ***" if k == "Authorization" else v)
                                      for k, v in headers.items()},
                          "body": json.loads(body)}, ensure_ascii=False, indent=2))
        return
    if "--text" in argv:
        text = argv[argv.index("--text") + 1]
        out = Path(argv[argv.index("--out") + 1]) if "--out" in argv else Path("/tmp/minimax-probe.mp3")
        p = tts.synthesize(text, out)
        print(json.dumps({"out": str(p), "bytes": p.stat().st_size}, ensure_ascii=False))
        return
    sys.exit(__doc__)


if __name__ == "__main__":
    main()
```

- [ ] **Step 4: 注册到 dub.py**

在 `BACKENDS` 表加一行，并在文件头 usage 加一行：

```python
from minimax_tts import MinimaxTTS  # noqa: E402
...
    'minimax': {'cls': MinimaxTTS, 'voice': 'Chinese (Mandarin)_News_Anchor',
                'ext': 'mp3', 'mode': 'dubbed-minimax-v1', 'label': 'MiniMax speech-02-hd'},
```

```text
    MINIMAX_TTS_TOKEN=... python3 tools/dub.py <slug> --backend minimax   # MiniMax speech-02-hd
```

- [ ] **Step 5: 跑测试确认通过**

Run: `cd hypit-productions/ai-engineering-zh && python3 -m unittest tools/test_minimax_tts.py -v`
Expected: 5 tests PASS

- [ ] **Step 6: 真实接口冒烟**

Run:
```bash
MINIMAX_TTS_TOKEN='<user key>' python3 tools/minimax_tts.py --text "测试一句。" --out /tmp/mm-smoke.mp3
ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/mm-smoke.mp3
```
Expected: 写出 mp3，`ffprobe` 报出正数时长；若报 2049，说明用的是无效 key，换 `MINIMAX_TTS_TOKEN` 而不是改代码。

---

### Task 2: 讲稿、元数据与课程证据

**Files:**
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/lesson.json`
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/episode.json`
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/SCRIPT.md`
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/evidence/course-run.txt`
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/evidence/shape-probe.txt`

**Interfaces:**
- Produces: `lesson.json` 为 13 个对象的数组，每个对象有 `id`（`s01`…`s13`）、`title`、`lines`（**恰好 3 条**字符串）；`episode.json` 字段与 07-04 相同（`slug` `phase` `lesson` `title` `chapter` `tier` `reason` `sceneCount` `source` `code` `sourceCommit` `targetDurationSeconds` `narrationEvents` `audio` `previewMode` `hook`）。
- Consumes: 无（本任务只写内容与证据）。

- [ ] **Step 1: 采集真实证据**

Run:
```bash
cd /Users/lirichen/Work/GithubRepo/ai-engineering-from-scratch-zh
python3 phases/07-transformers-deep-dive/05-full-transformer/code/main.py \
  > hypit-productions/ai-engineering-zh/episodes/07-05/evidence/course-run.txt
```
Expected 内容（必须原样出现）：`source shape:           (6, 8)`、`encoder output shape:   (6, 8)`、`target shape:           (5, 8)`、`decoder output shape:   (5, 8)`、`+0.263  -1.338  -0.318  -0.039`、`+0.578  -1.118  +2.352  -1.453`。

- [ ] **Step 2: 采集形状与参数计数证据**

写一个只读探针（不入库脚本，输出入库），内容：

```python
# 从 code/main.py 导入，不改它
import sys, random
sys.path.insert(0, "phases/07-transformers-deep-dive/05-full-transformer/code")
import main as M
rng = random.Random(42); d, nh, r = 8, 2, 2.0
def count(p):
    n = 0
    for k in ("Wq", "Wk", "Wv", "Wo"):
        m = getattr(p, k); n += m.rows * m.cols
    for k in ("W1", "W2", "W3"):
        m = getattr(p, k); n += m.rows * m.cols
    return n
print("swiglu_block_params:", count(M.BlockParams(d, nh, r, rng, use_swiglu=True)))
print("relu_block_params:  ", count(M.BlockParams(d, nh, r, rng, use_swiglu=False)))
print("attn_4d2:", 4*d*d, "ffn_swiglu_3dh:", 3*d*int(d*r), "ffn_relu_2dh:", 2*d*int(d*r))
src, tgt = M.randn(6, d, rng, 0.5), M.randn(5, d, rng, 0.5)
enc = src
for i in range(2):
    enc = M.encoder_block(enc, M.BlockParams(d, nh, r, random.Random(100+i)))
dec = tgt
for i in range(2):
    dec = M.decoder_block(dec, enc, M.BlockParams(d, nh, r, random.Random(200+i)))
p = M.BlockParams(d, nh, r, random.Random(1))
h = M.rms_norm(dec)
Q, K = M.matmul(h, p.Wq_x), M.matmul(enc, p.Wk_x)
print("cross_scores_shape:", (M.matmul(Q, M.transpose(K)).rows, M.matmul(Q, M.transpose(K)).cols))
Qs, Ks = M.matmul(h, p.Wq), M.matmul(h, p.Wk)
print("decoder_self_scores_shape:", (M.matmul(Qs, M.transpose(Ks)).rows, M.matmul(Qs, M.transpose(Ks)).cols))
```

Run 后把 stdout 写进 `evidence/shape-probe.txt`。
Expected：`swiglu_block_params: 640`、`relu_block_params:   512`、`attn_4d2: 256 ffn_swiglu_3dh: 384 ffn_relu_2dh: 256`、`cross_scores_shape: (5, 6)`、`decoder_self_scores_shape: (5, 5)`。

- [ ] **Step 3: 写 lesson.json（13 场 × 3 句）**

```json
[
 {"id":"s01","title":"三个部件已经就位","lines":[
  "上一课讲完位置编码，注意力终于知道谁在前、谁在后，顺序信息有了着落。",
  "但到现在我们手里其实只有一个注意力层：它能提取关系，还不是一个能堆起来的模型。",
  "问题就来了：2017 年那篇论文到底补了什么，让一层注意力可以叠到 32 层还不崩？"]},
 {"id":"s02","title":"六个部件：把一层变成一块砖","lines":[
  "那篇论文打包了六个部件：嵌入加位置、自注意力、前馈网络、残差、归一化，还有解码器专用的 cross-attention。",
  "前三个负责能力：谁和谁相关、每个位置怎么变换、信息从哪里来。",
  "后三个负责深度：残差把信号接住，归一化把尺度稳住，接线方式决定能不能一直堆下去。"]},
 {"id":"s03","title":"一个向量的旅程：残差流","lines":[
  "看一个向量怎么穿过一个 block：注意力跨位置混合，残差把它往前带，前馈逐位置变换，归一化稳住整条残差流。",
  "关键在残差：输出等于输入加上子层的输出，主干那条线从第一层到最后一层不断。",
  "没有它，梯度传不过大约六层就消失了，这才是深度真正的天花板，不是注意力不够聪明。"]},
 {"id":"s04","title":"Encoder：两条子层，双向","lines":[
  "编码器 block 只有两条子层：自注意力和前馈网络，各自外面包一层残差。",
  "它不加掩码，所以是双向的：每个位置都能看到所有位置，包括它后面那些。",
  "BERT、T5 的编码器、ModernBERT，用的都是这张图。"]},
 {"id":"s05","title":"Decoder：三条子层","lines":[
  "解码器 block 有三条子层：带掩码的自注意力、cross-attention，还有前馈网络。",
  "掩码让位置 i 只能看到小于等于 i 的位置，生成的时候看不到未来。",
  "中间那条 cross-attention，是编码器信息流进解码器的唯一通道，删掉它解码器就无从知道源句。"]},
 {"id":"s06","title":"Cross-attention：唯一不是方阵的矩阵","lines":[
  "它和自注意力只差一处：Q 来自解码器，K 和 V 来自编码器输出。",
  "实跑的形状：解码器隐状态是 5 行 8 列，编码器输出是 6 行 8 列，分数矩阵就是 5 乘 6。",
  "解码器自注意力给的是 5 乘 5 的方阵，cross 给的是 5 乘 6——多出来的这一列，就是源序列的身份。"]},
 {"id":"s07","title":"Pre-norm vs post-norm","lines":[
  "原论文用的是 post-norm：先做残差相加，再对结果做归一化。",
  "它在 2019 年前后失宠，原因很实际：不仔细做 warmup 就很难训深，学习率一高就发散。",
  "pre-norm 把归一化挪到子层之前，Llama、Qwen、GPT-3 之后的模型、Mistral 现在全都用它。"]},
 {"id":"s08","title":"2026 的 block：五个替换","lines":[
  "2017 年出厂配置是 LayerNorm 加 ReLU，2026 年的生产 block 把这两个都换掉了。",
  "归一化换 RMSNorm，砍掉均值中心化；前馈换 SwiGLU；位置换 RoPE；注意力换 GQA；线性层干脆去掉偏置。",
  "骨架一模一样，零件全部升级——这就是这节课只讲骨架、不讲具体零件的原因。"]},
 {"id":"s09","title":"SwiGLU 的账：参数从哪来","lines":[
  "SwiGLU 是把输入乘两个矩阵，一个过 Swish 当门，再乘第三个矩阵——三个矩阵，不是两个。",
  "同样 8 维、扩展比 2.0，本机计数：ReLU 的 block 是 512 个参数，SwiGLU 是 640，前馈部分从 256 涨到 384。",
  "所以扩展比从 4 降到 2.6：用更窄的前馈，换更好的激活，总参数才对得上。"]},
 {"id":"s10","title":"参数量账：一层 198M，32 层 6.3B","lines":[
  "取 4096 维：注意力四个投影是 4 倍的 4096 平方，大约 6700 万参数。",
  "SwiGLU 前馈是 3 乘 2.6 乘 4096 平方，大约 1.31 亿；加上注意力，一层合计约 1.98 亿。",
  "32 层就是 63 亿，再加约 10 亿的词嵌入和输出头，总量就接近公布的 80 亿——这是按 Llama 3 8B 量级估算，不是本机测量。"]},
 {"id":"s11","title":"三种架构怎么选","lines":[
  "纯编码器做分类、嵌入、文本问答：BERT、DeBERTa、ModernBERT。",
  "纯解码器做生成、聊天、代码、推理：GPT、Llama、Claude、Qwen——它干脆把 cross-attention 整个省掉了。",
  "编码器-解码器留给输入有明确源序列身份的任务：翻译、摘要、语音识别，T5、BART、Whisper。"]},
 {"id":"s12","title":"回顾：六部件与两种 block","lines":[
  "回顾一下：六个部件里，三个提供能力，三个保证深度。",
  "编码器两条子层、双向；解码器三条子层、带掩码和 cross；两者外面都包着残差流。",
  "全片唯一不是方阵的矩阵，就是那个 5 乘 6 的 cross 分数——它是源句和解码器之间唯一的那座桥。"]},
 {"id":"s13","title":"小结 + 互动","lines":[
  "所以 Transformer 的深度，不是靠更聪明的注意力，是靠残差和归一化把信号一路接住。",
  "2026 年换的是零件：RMSNorm、SwiGLU、RoPE、GQA；骨架还是 2017 年那副。",
  "下一个问题：如果只留编码器、把掩码去掉，模型到底能学到什么？评论区说说你的猜测——下一课，BERT。"]}
]
```

- [ ] **Step 4: 校验讲稿结构**

Run:
```bash
cd hypit-productions/ai-engineering-zh && python3 - <<'PY'
import json
L = json.load(open('episodes/07-05/lesson.json'))
assert len(L) == 13, len(L)
assert all(len(s['lines']) == 3 for s in L)
chars = sum(len(l) for s in L for l in s['lines'])
print('scenes', len(L), 'lines', sum(len(s['lines']) for s in L), 'chars', chars,
      'est_seconds', round(5 + 8 + 0.65 * (len(L) - 1) + chars / 5))
PY
```
Expected: `scenes 13 lines 39 chars 1800±120 est_seconds 380±25`

- [ ] **Step 5: 写 episode.json**

```json
{
  "slug": "07-05",
  "phase": "07-transformers-deep-dive",
  "lesson": "05-full-transformer",
  "title": "完整的 Transformer",
  "chapter": "第 07 章 · Transformer 深入",
  "tier": "T-L",
  "reason": "13 场（12 场正文 + 1 场开场回顾），T-L 档。结构：封面立题 → s01 回顾 07-02/03/04 并提问 → s02 六部件 → s03 残差流 → s04/s05 两种 block → s06 cross-attention 非方阵 → s07 pre/post-norm → s08 2026 零件升级 → s09 SwiGLU 参数账 → s10 参数量账 → s11 三种架构选型 → s12 回顾 → s13 收束+互动。",
  "sceneCount": 13,
  "source": "phases/07-transformers-deep-dive/05-full-transformer/docs/zh.md",
  "code": "phases/07-transformers-deep-dive/05-full-transformer/code/main.py",
  "sourceCommit": "8f29083d9e9f98ba26cf9573ce4fae8ef9c37f2f",
  "targetDurationSeconds": 380,
  "narrationEvents": 39,
  "audio": false,
  "previewMode": "silent",
  "hook": "封面用「完整的 Transformer / 注意力是主角，其余都是让你能叠深的脚手架」立题，s01 接住前四课的 Q/K/V、多头与位置编码，抛出「一层注意力怎么叠到 32 层不崩」，s12–s13 回顾六部件与两种 block 并邀请观众猜「只留编码器会学到什么」。"
}
```

- [ ] **Step 6: 写 SCRIPT.md**

必须包含：来源与档位、本集结构（封面 → 钩子 → 回顾 → 互动）、本集强化点、真实证据（引用 `evidence/course-run.txt` 与 `evidence/shape-probe.txt` 的具体数字）、技术审校（逐条标注边界）、逐场讲稿（13 段，与 `lesson.json` 逐字一致）。技术审校至少覆盖：

```markdown
- 全片不训练，只做前向与参数计数；`code/main.py` 是随机初始化，输出值只证明形状与接线，不证明语义。
- 6700 万 / 1.31 亿 / 1.98 亿 / 63 亿 / 80 亿 是按 `d=4096, r=2.6, layers=32` 的算术估算，取自课文正文，不是本机测量；真实模型用 GQA 与 r=3.5，总量仍接近 8B。
- 「没有残差梯度传不过约六层」来自课文正文的表述，本集没有做梯度测量。
- 512 / 640 / 256 / 384 是本机对 `BlockParams` 的计数（d=8、r=2.0），同参数对比，不代表真实模型比例。
- 5 乘 6 与 5 乘 5 是本机形状探针的输出，可复现。
- 练习 2 声称 post-norm 叠 12 层激活会爆炸：本机实测 post-norm 每层输出 RMS 恒为 1.0000，是归一化定义使然，不能当证据，因此本集不放该数字。
```

- [ ] **Step 7: 自检讲稿与证据一致**

Run: `cd hypit-productions/ai-engineering-zh && grep -c "s[0-9][0-9] " episodes/07-05/SCRIPT.md`
Expected: 13 个场景标题；并人工核对 `SCRIPT.md` 逐场讲稿与 `lesson.json` 的 39 句完全一致（`diff` 或脚本比对）。

---

### Task 3: deck.ts 画面与静音时间轴

**Files:**
- Create: `hypit-productions/ai-engineering-zh/episodes/07-05/deck.ts`
- Modify（由脚本生成）: `episodes/07-05/{timing-silent.json, authors/, runs/, src/, package.json, assets/subtitles-silent.srt, evidence/camera-silent.json}`
- Modify: `hypit-productions/ai-engineering-zh/package.json`（`prepare-silent.mjs` 自动写入 `@production/ep-07-05`）

**Interfaces:**
- Consumes: `lesson.json` 的 13 个对象；`packages/board-kit/src/deck-entry.ts` 导出的 `defaultTheme` `layout` `spotifyCamera` `type Deck` `type DrawContext`。
- Produces: `export const deck: Deck`，`deck.scenes` 长度 13、`deck.camera.local.z` 长度 13、`deck.world = {width:4400,height:3400}`、`deck.style = {hand:true}`。

- [ ] **Step 1: 写 deck 骨架与公共图元**

```ts
import {defaultTheme,layout,spotifyCamera,type Deck,type DrawContext} from '../../packages/board-kit/src/deck-entry.ts';
import lesson from './lesson.json' with {type:'json'};

const {ink,green,blue,purple,red}=defaultTheme;
const paper='#fafcf7';
const fill={green:'rgba(116,171,69,0.34)',blue:'rgba(55,136,174,0.22)',purple:'rgba(153,118,185,0.30)',red:'rgba(214,107,96,0.28)',ink:'rgba(37,43,40,0.08)'};
const positions=layout(13);
const camera=spotifyCamera(13,positions);
camera.recap={firstReview:[1,3,4],secondReview:[5,11,12],tailFrames:180};
camera.local={...camera.local,z:[0.98,0.90,0.88,0.80,0.82,0.80,0.88,0.86,0.82,0.84,0.88,0.88,0.94]};
camera.move={...camera.move,lead:0.60,wideFactor:0.88};
camera.opening={...camera.opening,cy:camera.opening.cy-60,z:0.98};
```

另需 5 个工具函数，签名与 07-04 一致（可直接复用实现）：`isoBox(k,x,y,w,h,dep,beat,color,f)`、`isoHeat(k,x,y,cell,n,weight,beat,color,rgb,skew)`、`ring(...)`、`pen(d)`、`back()` 背景透视网格。新增一个 `cellGrid(k,x,y,cell,rows,cols,alphaAt,beat,color)` 画掩码/分数矩阵的方格表。

- [ ] **Step 2: 逐场写 13 个绘制函数**

每场至少 8 个图元、铺满 100–1180 × 120–560。逐场的必需文案与数字：

| 场 | 必须出现的文字/数字 | beat |
|---|---|---|
| s01 | 「07-02 Q/K/V」「07-03 多头」「07-04 位置」三张卡 + 「叠 32 层不崩？」 | 0,0,0,2 |
| s02 | 六个部件名（嵌入+位置 / 自注意力 / 前馈 / 残差 / 归一化 / cross）+ 「能力」「深度」两组 | 0,1 |
| s03 | 残差流主线 + `x + f(x)` + 「约六层」 | 0,1,2 |
| s04 | 接线 `LN → MHA(self) → + → LN → FFN → +` + 「双向、无掩码」 | 0,1 |
| s05 | 接线 `masked self → cross → FFN` + 「j ≤ i」 | 0,1,2 |
| s06 | `(5,8)` `(6,8)` `(5,6)` `(5,5)` 四个形状 + 「唯一非方阵」 | 1,2 |
| s07 | 两条接线对比 + 「post-norm」「pre-norm」+ 2026 默认 | 0,2 |
| s08 | 五个替换（RMSNorm / SwiGLU / RoPE / GQA / 无偏置）+ 「骨架不变」 | 0,1,2 |
| s09 | `512` `640` `256` `384` 四个数 + 「r: 4 → 2.6」 | 1,2 |
| s10 | `4d² = 67M` `3rd² = 131M` `198M/层` `32 层 6.3B` `≈8B` + 「估算」标签 | 0,1,2 |
| s11 | 三种架构三列 + 9 个模型名 | 0,1,2 |
| s12 | 六部件缩略 + 两种 block 缩略 + `5×6` | 1,2 |
| s13 | 「残差 + 归一化」「零件换了，骨架没换」+ 互动提示 | 0,1,2 |

新增的 `cellGrid` 用于掩码与分数矩阵（只有它能画非方阵）：

```ts
function cellGrid(k:ReturnType<typeof pen>,x:number,y:number,cell:number,rows:number,cols:number,
                  alphaAt:(i:number,j:number)=>number,beat:number,color:string,rgb:string,skew=0.45){
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const px=x+j*cell+i*cell*skew, py=y+i*cell;
    const a=Math.min(0.8,alphaAt(i,j)).toFixed(2);
    k.p(`M${px},${py} L${px+cell*0.72},${py-cell*0.42} L${px+cell*0.72+cell},${py-cell*0.42} L${px+cell},${py} Z`,
        beat,color,1.2,`rgba(${rgb},${a})`);
    k.p(`M${px+cell},${py} L${px+cell*0.72+cell},${py-cell*0.42} L${px+cell*0.72+cell},${py-cell*0.42+cell} L${px+cell},${py+cell} Z`,
        beat,color,1.2,`rgba(${rgb},${(Number(a)*0.6).toFixed(2)})`);
  }
}
```

s06 的完整写法（其余 12 场照此模式，只改文字、数字与几何）：

```ts
// s06 Cross-attention：唯一不是方阵的矩阵
d=>{const k=pen(d);k.title('Cross-attention：唯一不是方阵的矩阵');k.rule();k.back();
  k.t('解码器自注意力',90,104,24,blue,0,240);
  cellGrid(k,110,150,38,5,5,(i,j)=>i===j?0.85:0.28,0,blue,'55,136,174');
  k.t('5 × 5',110,410,36,blue,1,120);
  k.t('q、k 都来自解码器',110,468,24,ink,1,320);
  k.t('Cross-attention',620,104,24,purple,0,260);
  cellGrid(k,640,150,38,5,6,(i,j)=>0.25+0.09*j,1,purple,'153,118,185');
  k.t('5 × 6',640,410,36,purple,2,140);
  k.t('q 来自解码器，k、v 来自编码器（6 个源位置）',620,468,22,ink,2,560);
  k.hi(90,520,1080,60,2);
  k.t('不是方阵的那一个，就是「源序列」的身份',120,536,28,red,2,620);}
```

- [ ] **Step 3: 生成静音时间轴并过 assertDeck**

Run: `cd hypit-productions/ai-engineering-zh && node tools/prepare-silent.mjs 07-05`
Expected: JSON 里 `"scenes":13,"events":39,"camera":"continuous"`，`duration` 在 350–420 之间；报 `Overlapping camera moves` 或 `Discontinuous camera` 即失败。

- [ ] **Step 4: 抽查静帧，修正重叠/越界/孤字**

Run:
```bash
cd hypit-productions/ai-engineering-zh
node tools/preview-canvas.mjs 07-05
```
Expected: 写出 `episodes/07-05/evidence/canvas-preview/{preview.html,scene-01.svg … scene-13.svg,world.svg}`。打开 `preview.html`（支持 `?frame=N`、← → 步进 1 帧）逐场看：标题不压图案、图元不越出 1180、长句不出现孤字换行、文字不被遮挡。有问题只改 `deck.ts` 坐标后重跑本步与 Step 3。

- [ ] **Step 5: 目视逐场确认密度**

13 场全部看过，记录到 `episodes/07-05/REVIEW.md` 的「画面自审」表（每场一格：图元数 / 问题 / 处理）。少于 8 个图元的场必须补内容。

---

### Task 4: 静音版渲染与验收

**Files:**
- Create: `episodes/07-05/output/07-05-silent-v1.mp4`（不入库）
- Create: `episodes/07-05/evidence/media-validation.json`
- Create: `episodes/07-05/evidence/final-contact-sheet.jpg`、`episodes/07-05/evidence/final-frames/`

**Interfaces:**
- Consumes: `runs/silent.svrun`、`timing-silent.json`、`assets/subtitles-silent.srt`。
- Produces: 1280×720 / 24 fps / H.264+AAC 成片与 `media-validation.json`。

- [ ] **Step 1: 起 runtime 并检查**

Run:
```bash
cd hypit-productions/ai-engineering-zh
node_modules/.bin/hypit runtime use hypit.runtime.json
node_modules/.bin/hypit runtime up
node_modules/.bin/hypit check episodes/07-05/runs/silent.svrun
```
Expected: check 通过（零 error）；runtime status 显示 Worker running。

- [ ] **Step 2: 渲染静音版**

Run: `node_modules/.bin/hypit build episodes/07-05/runs/silent.svrun --follow`
Expected: 构建成功，给出 build id；约 20–30 分钟。

- [ ] **Step 3: 导出成片**

Run: `node_modules/.bin/hypit get <build-id> --output final.video --to episodes/07-05/output/07-05-silent-v1.mp4`
Expected: 文件存在，大小 6–10 MB。

- [ ] **Step 4: 跑验收**

Run: `python3 tools/validate-delivery.py 07-05 silent-v1`
Expected: 断言全过（1280×720 / 24 fps / 时长与 `timing-silent.json` 一致 / 全片解码零错误 / `subtitleStreams: 0` / `siblingSubtitles: []`），写出 `evidence/media-validation.json`。

- [ ] **Step 5: 生成联系表与关键帧**

Run（复用 07-04 的做法）：
```bash
cd hypit-productions/ai-engineering-zh
mkdir -p episodes/07-05/evidence/final-frames
ffmpeg -v error -i episodes/07-05/output/07-05-silent-v1.mp4 -vf "fps=1/30,scale=480:-1,tile=4x4" -frames:v 1 episodes/07-05/evidence/final-contact-sheet.jpg
for t in 2 40 90 150 220 300 360; do ffmpeg -v error -ss $t -i episodes/07-05/output/07-05-silent-v1.mp4 -frames:v 1 episodes/07-05/evidence/final-frames/f$t.png; done
```
Expected: 联系表可读，7 张关键帧覆盖开场/中段/结尾，逐张目视无遮挡。

---

### Task 5: MiniMax 配音与成片

**Files:**
- Create: `episodes/07-05/timing-dubbed.json`、`assets/narration-dubbed.wav`、`assets/subtitles-dubbed.srt`、`authors/dubbed.svml`、`runs/dubbed.svrun`
- Create: `episodes/07-05/output/07-05-dubbed.mp4`（不入库）
- Create: `episodes/07-05/evidence/dubbed-validation.json`

**Interfaces:**
- Consumes: `tools/dub.py --backend minimax`（Task 1）、`lesson.json`（Task 2）。
- Produces: 与 `timing-silent.json` 同 schema 的 `timing-dubbed.json`（`mode: dubbed-minimax-v1`）、44.1/24 kHz 单声道母带、配音成片。

- [ ] **Step 1: 合成旁白**

Run:
```bash
cd hypit-productions/ai-engineering-zh
MINIMAX_TTS_TOKEN='<user key>' python3 tools/dub.py 07-05 --backend minimax --speed 1.0
```
Expected: 39 句全部合成，打印总时长；`timing-dubbed.json` 的 `mode` 为 `dubbed-minimax-v1`，`voice` 为 `Chinese (Mandarin)_News_Anchor`。

- [ ] **Step 1b: 核对总时长**

Run:
```bash
cd hypit-productions/ai-engineering-zh && python3 -c "import json;d=json.load(open('episodes/07-05/timing-dubbed.json'));print(d['duration'])"
```
Expected: 330–460 秒。超过 420 秒则改用 `--speed 1.1` 重跑 Step 1（缓存按速度隔离，不会重复计费旧速度的句子）。

- [ ] **Step 2: 回听抽样，检查术语读法**

Run: `ffplay -autoexit -ss <某句起始> -t 6 episodes/07-05/assets/narration-dubbed.wav`（至少听 s06 的「cross-attention」、s08 的「RMSNorm / SwiGLU / GQA」、s10 的「4096」）
Expected: 术语按中文读法可辨识，数字读对。读错则改 `lesson.json` 该句写法（例如 `cross-attention` 写成 `交叉注意力，cross-attention`），删 `tools/tts-cache/minimax-*` 对应条目后重跑 Step 1。

- [ ] **Step 3: 构建配音版**

Run:
```bash
node_modules/.bin/hypit check episodes/07-05/runs/dubbed.svrun
node_modules/.bin/hypit build episodes/07-05/runs/dubbed.svrun --follow
node_modules/.bin/hypit get <build-id> --output final.video --to episodes/07-05/output/07-05-dubbed.mp4
```
Expected: 时长与 `timing-dubbed.json` 的 `duration` 相差 < 0.5 s。

- [ ] **Step 4: 跑配音验收**

Run: `python3 tools/validate-delivery.py 07-05 dubbed`
Expected: 全过，包括「旁白母带时长与时间轴一致」这条断言；写出 `evidence/dubbed-validation.json`。

- [ ] **Step 5: 字幕抽检**

Run:
```bash
ffmpeg -v error -i episodes/07-05/assets/subtitles-dubbed.srt -f null - 2>&1 | head -3
grep -c -- "-->" episodes/07-05/assets/subtitles-dubbed.srt
```
Expected: SRT 可解析、条数 ≥ 39（长句按 ≤18 字重切），字幕在画面底部安全区、不与图元重叠（抽 6 帧目视）。

---

### Task 6: 验收记录与进度

**Files:**
- Create: `episodes/07-05/REVIEW.md`
- Modify: `PROGRESS.md`（追加「第七批 · 2026-12-13（07-05）」一节）

**Interfaces:**
- Consumes: Task 4 / 5 的全部证据文件与 build id。
- Produces: 可复核的交付记录；无代码产出。

- [ ] **Step 1: 写 REVIEW.md**

必须包含：成片路径与 build id、规格（分辨率/帧率/时长/帧数/字节）、`validate-delivery` 两项结果、13 场画面自审表、字幕抽检结论、MiniMax 音色与语速、抽样听审结论、已知边界（估算值、未训练、术语读法）。

- [ ] **Step 2: 追加 PROGRESS.md**

按既有批次格式写一节，包含：集号、主题、管线（Hypit 大画布 + 伪 3D + MiniMax 配音）、场景/事件、成片与时长、验收结论、本次新增的 `minimax` 后端说明（含 2049 陷阱）。

- [ ] **Step 3: 收尾自检**

Run:
```bash
cd hypit-productions/ai-engineering-zh
python3 -m unittest tools/test_minimax_tts.py -v
node tools/prepare-silent.mjs 07-05
git status --short | head -30
```
Expected: 4 个测试通过、prepare-silent 幂等、`git status` 只显示预期的新增文件；`output/`、`.hypit/`、`*.wav`、`tools/tts-cache/` 不出现。

- [ ] **Step 4: 不提交**

确认 `git log -1` 未变化；改动留在工作区，等用户验收后再决定提交方式。
