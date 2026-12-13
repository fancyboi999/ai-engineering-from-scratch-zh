# Phase 12-01 and 12-02 OpenMotion Video Design

## Intent

Start the Phase 12 multimodal series with the first two lessons: patch tokens,
then contrastive image-text alignment. The audience has finished Phase 11.
This batch does not continue into BLIP-2 or later lessons.

Every episode follows the delivered 11-17 HyperFrames contract: a 3.3-second
title hold, a 3.2-second silent audio prefix, a frame-zero Xiaohongshu
question hook, four acts, a 608 px mobile-safe center column (`x=656..1264`),
burned captions, and a concrete three-choice comment prompt.

## Goals

- Reuse `video-productions/11-17_Framework_Tradeoffs/` as the structural
  template: local GSAP, `hyperframes.json`, title plus four act compositions,
  `burn_openmotion_subtitles.py`, `contact_sheet.py`, and the contract-test
  pattern in `video-productions/tools/test_openmotion_1117.py`.
- Derive every on-screen number from the saved demo stdout, or label it as a
  lesson boundary. Do not present the toy forward pass or the synthetic
  embeddings as a trained model.
- Keep required measured values at 28 px or larger. Auxiliary labels may be
  smaller. Primary text stays inside the center column. The kicker may sit
  outside that column.
- Prepare Xiaohongshu titles and covers. Do not publish.

## Non-goals

- No commit, push, pull request, branch switch, or worktree.
- No edit to episodes 11-01 through 11-17, and no edit to the other episode
  in this batch.
- No HeyGen cloud render, no `hyperframes publish`, and no new visual style.
- No claim that a stdlib calculator or a synthetic vector is a checkpoint,
  an ImageNet score, or a provider result.
- No update to `video-productions/handoff/11-series-openmotion.md` inside an
  episode task. Series docs are updated only after both episodes pass.

## Shared constraints

- Canvas: 1920x1080, 30 fps, H.264 video and AAC audio.
- Narration: Edge TTS `zh-CN-XiaoxiaoNeural`, rate `+15%`, one synthesis per
  episode. The WAV is 48 kHz stereo and starts with exactly 3.2 s of silence.
- Narration files are already written. Do not rewrite facts, numbers, or
  boundary sentences. Each file has 36 non-empty lines. Line 1 is the hook.
  Line 36 is the comment prompt. Every line ends with `。`, `？`, or `！`.
- Captions: `burn_openmotion_subtitles.py`, PingFang SC 42 px, 656 px
  horizontal margins, 60 px bottom margin. The burner receives the unshifted
  `narration-source.vtt` with `--offset 3.2`.
- Title duration is 3.3 s. Caption offset is 3.2 s. Act 1 starts at
  `first_cue_start + 3.2`. Later acts start at their first cue the same way.
  Planned groups, if TTS emits one cue per line, are cues 1–9, 10–18, 19–27,
  and 28–36. If TTS splits a line, cover every cue once and record the
  measured ranges. Do not leave a white gap between 3.2 s and 3.3 s: the
  frame-zero hook stays visible on the title card, and act 1 repeats it until
  the first cue ends.
- The hook hide time inside act 1 equals
  `first_cue_end + 3.2 - act1_start`, within 0.02 s. Do not fade the hook in.
  Its CSS opacity is 1.
- Source, tests, comments, and this spec stay in English. Narration and
  on-screen teaching copy stay in Chinese.
- `assets/voice.wav`, `output/`, and `.hyperframes/` stay gitignored.
- Set `published`, `full_playback_reviewed`, `listening_reviewed`, and
  `mobile_crop_reviewed` to false. Automated checks are not human review.

## Toolchain

- HyperFrames CLI:
  `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs`
- libass FFmpeg:
  `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg`
- Probe with `/opt/homebrew/bin/ffprobe`.
- Edge TTS  at `$HOME/.local/bin/edge-tts`.
- Copy `video-productions/11-17_Framework_Tradeoffs/assets/gsap.min.js` into
  the new project. Do not fetch GSAP.
- Cloud HyperFrames usage was 80% used on 2026-12-11. Render locally.

## Episode 12-01: Vision Transformer patch tokens

### Frame-zero hook

- Primary question: `一张 224 的图，凭什么是 197 个 token？`
- Course title: `图像怎么变成 token`
- Chapter: `阶段 12 · 多模态 AI　第 01 课`
- Cover tag: `标准库几何计算器 · 示例`
- Prepared Xiaohongshu title: `一张图，凭什么是 197 个 token？`

### Four-act argument

1. **Why 197.** A flattened 224×224×3 image is 150,528 values. ViT cuts
   non-overlapping 16×16 patches: 14×14 = 196, plus one CLS token = 197.
   The 8×8 grayscale toy yields 4 tokens of dimension 4. Say that this
   projection is a diagram, not a trained result, before showing it.
   A patch of 16×16×3 = 768 values, projected to 768, is the same operator
   as `Conv2d` with kernel 16 and stride 16.
2. **Position and pooling.** Learned 1D positions tie the model to the
   training grid. 2D rotary positions use row and column. Three image-level
   choices: CLS, mean pool, and register tokens. Original ViT and CLIP use
   CLS. SigLIP and DINOv2 mean-pool and keep 4 registers. Registers are
   dropped before the language model.
3. **Measured zoo.** Read these strings from
   `video-productions/handoff/12-01/demo-output.txt` and show them at
   28 px or larger:
   - ViT-B/16 @ 224: grid 14×14, seq 197, 85.8M, 28.60B FLOPs.
   - ViT-L/14 @ 336: seq 577, 303.5M, 306.78B FLOPs.
   - DINOv2 ViT-g/14 @ 224: seq 261, CLS plus 4 registers, 1.13B, 500.99B FLOPs.
   - SigLIP SO400m/14 @ 378: no CLS, 4 registers, seq 733, 431.9M, 558.72B FLOPs.
   - Qwen2.5-VL @ 896: grid 64×64, seq 4097, 635.7M, 5671.08B FLOPs.
   - `20.8x` more tokens from 197 to 4097.
   - Block params inside the 85.8M total are 85.1M.
4. **What to change.** Patch 14 is denser than patch 16. Resolution from
   224 to 336 moves the sequence from 197 to 577 and FLOPs from 28.60B to
   306.78B. Classification may pool. Visual question answering keeps every
   content patch. Registers leave before the language model. End with:
   `你的视觉塔更该先改哪一项：patch、分辨率，还是池化？评论区选一个。`

### Boundary labels

These strings appear in `narration.txt` and on screen. The first appears
before any parameter total. The toy label appears before the 4-token diagram.

- `参数量来自标准库几何计算器，不是加载过的权重`
- `玩具图是 8×8 灰度，投影是示意，不是训练结果`
- `高分辨率的 token 数按网格相乘，不是模型测出来的`

### Demo

```bash
python3 phases/12-multimodal-ai/01-vision-transformer-patch-tokens/code/main.py
```

Stdout is already saved at `video-productions/handoff/12-01/demo-output.txt`.
The test re-runs the script with `python3 -I` and compares stdout bytes.

## Episode 12-02: CLIP and contrastive pretraining

### Frame-zero hook

- Primary question: `没有标签，凭什么认出这是一只狗？`
- Course title: `对比学习对齐图和文`
- Chapter: `阶段 12 · 多模态 AI　第 02 课`
- Cover tag: `合成向量 · 示例`
- Prepared Xiaohongshu title: `没有标签，怎么认出这是狗？`

### Four-act argument

1. **Matching without class labels.** A caption is the supervision. A batch
   of N images and N texts makes each image find its own text. Other texts
   in the batch are the negatives. CLIP used a batch of 32768. Both towers
   emit unit vectors, so similarity is cosine divided by temperature.
   CLIP initializes tau at 0.07. The loss is symmetric InfoNCE.
2. **Temperature and sigmoid.** Show the measured toy batch of 4 aligned
   synthetic pairs before calling any number a model score:
   - tau 0.07: InfoNCE 0.0000, SigLIP 0.9268
   - tau 0.10: InfoNCE 0.0003, SigLIP 0.7854
   - tau 1.00: InfoNCE 0.7748, SigLIP 0.6197
   - misaligned: InfoNCE 2.9754, SigLIP 1.0846
   - aligned again: InfoNCE 0.0000, SigLIP 0.8152
   Softmax needs the full matrix and an all-gather. SigLIP scores each pair
   independently, so the batch can grow without that gather.
3. **Zero-shot on four names.** The label
   `零样本 top-1 只在 4 个类名上成立` appears before the scores.
   Scores: dog +0.9574, cat +0.0824, bird +0.0424, car +0.0042, top-1 dog.
   The paper's template ensemble is a separate claim:
   `+1 到 3 分是论文里的模板集成，不是这次玩具跑出来的`.
   The toy ensemble of 3 golden-retriever prompts has first six dimensions
   -0.215, 0.64, -0.205, 0.072, -0.665, -0.345.
4. **Three uses, then the prompt.** Zero-shot is the baseline. A linear
   probe usually wins in-domain. Full fine-tuning can win further and can
   hurt transfer. SigLIP 2 is the 2026 open-VLM default tower named in the
   lesson: sigmoid loss, variable aspect ratio, many languages, SO400m,
   patch 14. Four levers: batch size, temperature, prompt template, data
   quality. End with:
   `你的检索更该先动哪一根：批大小、温度，还是提示模板？评论区选一个。`

### Boundary labels

- `相似度来自合成向量，不是真实图像编码器`
- `零样本 top-1 只在 4 个类名上成立`
- `+1 到 3 分是论文里的模板集成，不是这次玩具跑出来的`

The first label appears before any similarity number. Do not call +0.9574
an ImageNet accuracy.

### Demo

```bash
python3 phases/12-multimodal-ai/02-clip-contrastive-pretraining/code/main.py
```

Stdout is already saved at `video-productions/handoff/12-02/demo-output.txt`.

## Deliverables per episode

- `video-productions/12-01_Patch_Tokens/` or
  `video-productions/12-02_CLIP_Contrastive/` with `index.html`,
  `hyperframes.json`, `compositions/title.html`, `act1.html` through
  `act4.html`, vendored `assets/gsap.min.js`, and ignored `assets/voice.wav`.
- `video-productions/handoff/12-0N/` with `narration.txt` (already present),
  `narration-source.vtt`, `narration.vtt`, `narration.ass`, `timeline.json`,
  `demo-output.txt` (already present), `cover.png`, `xiaohongshu-cover.png`,
  `contact-sheet.png`, `subtitle-contact.png`, five `mobile-*.png` crops at
  608×1080, and `media-verification.json`.
- `video-productions/output/12-0N_OpenMotion_v1.mp4` and
  `12-0N_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_120N.py`.
- `video-productions/handoff/12-0N-verification.json` and
  `12-0N-openmotion.md`, in English.
- 12-01 mobile crop names: `mobile-hook`, `mobile-grid`, `mobile-table`,
  `mobile-ratio`, `mobile-cta`.
- 12-02 mobile crop names: `mobile-hook`, `mobile-tau`, `mobile-zeroshot`,
  `mobile-sigmoid`, `mobile-cta`.

## Reproduce

Match the command shape in
`video-productions/handoff/11-17-openmotion.md` section 10. Use a new `/tmp`
path per episode. Shift VTT timestamps by +3.2 s with the Python standard
library. Burn captions from the unshifted source plus `--offset 3.2`.
The derived audio passed to the burner uses `volume=0.8` so it matches the
composition. The 3:4 cover is an 810×1080 crop of the frame-zero PNG from
`x=555`, scaled to 1080×1440.

Run the new test file, and also:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1201.py
python3 -m unittest video-productions/tools/test_openmotion_1202.py
```

`hyperframes check` must report ok with zero lint, runtime, and layout
errors before the delivery render.
