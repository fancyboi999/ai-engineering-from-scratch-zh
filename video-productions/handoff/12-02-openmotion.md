# 12-02 CLIP Contrastive — OpenMotion Handoff

Status: delivered locally on 2026-12-11 as a standalone HyperFrames project with
a review master and a captioned delivery. It is not published, not committed,
not pushed, and not included in a pull request. Full playback, listening
review, and complete mobile-crop review remain open.

Review flags: `published: false`, `full_playback_reviewed: false`,
`listening_reviewed: false`, `mobile_crop_reviewed: false`,
`committed: false`, `pushed: false`, `pull_request_created: false`,
`human_review_performed: false`, `automated_checks_are_human_review: false`.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 12-02 |
| Topic | Contrastive alignment of images and text: captions as labels, temperature, symmetric InfoNCE, SigLIP, a four-name zero-shot toy, and the zero-shot / linear-probe / full fine-tune choice |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/12-02_CLIP_Contrastive/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920x1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Lesson source | `phases/12-multimodal-ai/02-clip-contrastive-pretraining/` |
| Demo source | `phases/12-multimodal-ai/02-clip-contrastive-pretraining/code/main.py` |
| Verification | `video-productions/handoff/12-02-verification.json` |
| Media measurements | `video-productions/handoff/12-02/media-verification.json` |

The episode uses the frame-zero question hook `没有标签，凭什么认出这是一只狗？`,
the course title `对比学习对齐图和文`, the chapter
`阶段 12 · 多模态 AI　第 02 课` (U+3000 before 第), a visible
`合成向量 · 示例` tag, the Xiaohongshu title `没有标签，怎么认出这是狗？`,
a 608 px mobile-safe center column, and the closing comment prompt
`你的检索更该先动哪一根：批大小、温度，还是提示模板？评论区选一个。`

## 2. Demo and factual boundary

The lesson demo is a deterministic toy written for the Python standard library.
It imports `from __future__ import annotations`, `import math`, and
`import random`. It does not import torch, numpy, or a network SDK. It was
executed with `python3 -I`; `demo-output.txt` is its exact stdout, and a second
run matches the first byte for byte. The script was not reseeded.

The three on-screen and spoken boundary labels are:

- `相似度来自合成向量，不是真实图像编码器`
- `零样本 top-1 只在 4 个类名上成立`
- `+1 到 3 分是论文里的模板集成，不是这次玩具跑出来的`

`+0.9574` is the toy zero-shot cosine for the class name `dog` among
`dog` / `cat` / `bird` / `car`. It is not an ImageNet accuracy. The narration
and act 4 say `不要把 +0.9574 说成 ImageNet 准确率`. The synthetic-vector label
appears in act 1 before any of `0.0000`, `0.9268`, or `+0.9574`. The four-name
label appears in act 3 before `+0.9574`.

The paper's `+1` to `3` point template-ensemble claim is kept separate from the
toy ensemble dimensions `-0.215`, `0.64`, `-0.205`, `0.072`, `-0.665`, `-0.345`.

## 3. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/12-02_OpenMotion_v1.mp4` | Review master, 222.2 s, 6,666 frames |
| `video-productions/output/12-02_OpenMotion_subtitled.mp4` | Captioned delivery, 222.2 s, 6,666 frames |
| `video-productions/handoff/12-02/narration.txt` | 36-line Chinese narration script; facts and numbers were not rewritten |
| `video-productions/handoff/12-02/narration-source.vtt` | Unshifted source VTT, 46 measured cues |
| `video-productions/handoff/12-02/narration.vtt` | VTT shifted by the 3.2 s caption offset |
| `video-productions/handoff/12-02/narration.ass` | 46 burned-caption events |
| `video-productions/handoff/12-02/timeline.json` | Measured act boundaries and voice WAV SHA-256 |
| `video-productions/handoff/12-02/demo-output.txt` | Full demo output |
| `video-productions/handoff/12-02/cover.png` | 1920x1080 frame-zero cover |
| `video-productions/handoff/12-02/xiaohongshu-cover.png` | 1080x1440 Xiaohongshu cover |
| `video-productions/handoff/12-02/contact-sheet.png` | 16-frame master contact sheet |
| `video-productions/handoff/12-02/subtitle-contact.png` | 13-frame captioned contact sheet |
| `video-productions/handoff/12-02/mobile-*.png` | 608x1080 crops for hook, tau table, zero-shot scores, sigmoid card, and CTA |
| `video-productions/tools/test_openmotion_1202.py` | 22 contract tests |

Rendered media, generated `.hyperframes/` artifacts, and `assets/voice.wav`
are ignored by git. Source compositions, timing, QC images, tests, and
verification records are intended for the repository.

### Delivery hashes

- Master SHA-256: `e1952a1f852bad460ff4a6f1f9e0dbc52aab6f05d4a5b83bf38c593bcc22b7f5`
- Captioned SHA-256: `17751af2c46d07583a103939aa000fe682ba5a34ba183c116dadda90fda52650`
- Voice WAV SHA-256: `77d5cef8e27aee290c48038870e20ff26bbc07e47ce46c53d6db4f636d61a810`
- Frame-zero cover SHA-256: `fc03c5dcc00f647c1707593022b2bb94ec5bbde117023951788b295021276c51`
- Xiaohongshu cover SHA-256: `e8e2f0d55090afaa1be6facee042cfa68d11acc34499ac3cbce77fddc0557799`
- Master contact sheet SHA-256: `a160d8d03119e70065c5017dd622e34d6d352f11fdeee99496ac3171e7092bc7`
- Captioned contact sheet SHA-256: `3668b83ad7ba9a32d6712f1b55e5b31a2a6ef1f196e8e00606ee4f2687b2e5e3`

The master is 9,254,092 bytes; the captioned delivery is 8,895,732 bytes.
The frame-zero PNG matches master frame 0 pixel for pixel. The 3:4 cover is
that PNG cropped `810:1080:555:0` and scaled to `1080:1440`, and it matches
that transform pixel for pixel.

## 4. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero. Title duration is 3.3 s.
Caption offset is 3.2 s. Each act starts at its first cue start plus 3.2 s.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0-3.3 | - | Title | Frame-zero hook, 2x2 preview, `合成向量 · 示例` tag, course title |
| 3.300-55.884 | 0-52.584 | Act 1 | Captions are the labels, batch of N, cosine over tau, symmetric InfoNCE, tau starts at 0.07, synthetic-vector boundary first |
| 55.884-115.971 | 0-60.087 | Act 2 | Five measured tau / alignment rows, softmax needs all-gather, SigLIP scores pairs independently |
| 115.971-168.178 | 0-52.207 | Act 3 | Zero-shot on dog/cat/bird/car, four-name boundary before the scores, paper +1 to 3 point claim separate from the toy ensemble dimensions |
| 168.178-222.189 | 0-54.011 | Act 4 | Zero-shot vs linear probe vs full fine-tune, SigLIP 2 SO400m patch 14, four levers, ImageNet warning, CTA |

The authored duration is 222.189 seconds. Both rendered files are 222.200
seconds (0.011 s drift, within the 0.08 s tolerance) and decode to 6,666
frames. The voice WAV is 222.2 seconds, 48 kHz stereo. First speech is
3.354083 seconds on both MP4s. The first shifted caption starts at 3.300
seconds and the last shifted caption ends at 222.189 seconds.

Edge TTS split lines on internal periods, so 36 narration lines produce 46
cues. Measured act cue ranges are (1, 12), (13, 23), (24, 35), and (36, 46).
Every cue is covered once.

Raw Edge TTS cue 1 ended at `00:00:03,191` while cue 2 started at
`00:00:03,141` (50 ms overlap). The source VTT end was snapped to
`00:00:03,141`. Cue text and audio were not changed. The shifted boundary is
`00:00:06,341`. The act 1 hook stays at CSS opacity 1 and is hidden only at
local 3.041 s, when that first cue ends.

## 5. Measured demo facts

`python3 -I phases/12-multimodal-ai/02-clip-contrastive-pretraining/code/main.py`
prints:

| Row | InfoNCE | SigLIP |
|---|---|---|
| tau=0.07, aligned | 0.0000 | 0.9268 |
| tau=0.10, aligned | 0.0003 | 0.7854 |
| tau=1.00, aligned | 0.7748 | 0.6197 |
| misaligned | 2.9754 | 1.0846 |
| aligned again | 0.0000 | 0.8152 |

Zero-shot cosines on the four class names: dog `+0.9574`, cat `+0.0824`,
bird `+0.0424`, car `+0.0042`, top-1 `dog`. The toy ensemble of three prompts
for `golden retriever` prints first-6 dimensions
`[-0.215, 0.64, -0.205, 0.072, -0.665, -0.345]`. Those values are shown in
act 2 or act 3 inside `<b class="measure">` at 32 px.

## 6. Factual boundary

The demo was executed with Python 3.14.6's standard library. No torch, numpy,
network SDK, model weight, or real image encoder is involved. Similarities come
from synthetic vectors. Zero-shot top-1 holds only on the four class names.
The `+1` to `3` point figure is the paper's template-ensemble claim, not a
score this toy printed. `+0.9574` is not an ImageNet accuracy. These
boundaries are stated on screen and in narration.

## 7. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio
  clip. Each composition registers one paused GSAP timeline on
  `window.__timelines`. IDs are prefixed `t1202` or `a1202` and are unique.
  HTML assets are local; the schema URL in `hyperframes.json` is the copied
  11-17 schema, not a loaded page asset.
- Primary boxes use `left: 656px` and `width: 608px`, so they stay inside
  `x=656..1264`. The kicker may sit at `left: 100px`. Captions use 656 px
  horizontal margins, a 608 px safe width, and a 60 px bottom margin.
- The title hook and the act 1 hook share `top: 180px`, `left: 656px`,
  `width: 608px`, and 46 px weight. The hook is not faded in.
- Course-name, course-title, and chapter type on the title card are 20 px,
  26 px, and 18 px so the course block ends above the hook. They are below
  the 28 px phone floor. HyperFrames reports that as one `text_below_floor`
  finding. Measured numbers and boundary labels are larger.
- The composition applies `data-volume="0.8"`. The caption burner receives a
  derived 0.8-gain copy of `assets/voice.wav`. The timeline SHA is the WAV
  with the 3.2 s delay and no makeup gain.
- Raw Edge TTS (`speech-1202.mp3`) measures -19.55 LUFS and -2.58 dBTP.
  The delayed stereo WAV measures -16.54 LUFS and -2.58 dBTP. The 0.8-gain
  burn WAV and both delivered MP4s measure -18.48 LUFS, -4.52 dBTP, and
  2.3 LU LRA. No makeup gain was applied. The target window is -20 to -14 LUFS
  with true peak under -1 dBTP.
- During the caption burn, libass failed to open `PingFangUI.ttc`, reported
  that `/System/Library/Fonts/Supplemental` is a directory, and selected
  `PingFangSC-Regular`. The burn exited 0 with 46 events. Another machine may
  produce different CJK metrics unless a CJK font is bundled.
- SigLIP 2 SO400m patch 14 is named as this lesson's 2026 open-VLM default
  visual tower. The four levers are batch size, temperature, prompt template,
  and data quality.

## 8. Verification

Fresh verification on 2026-12-11 produced:

- H.264 `yuv420p` + AAC stereo, 1920x1080, 30/1 fps, 48 kHz.
- 222.2 seconds and 6,666 decoded video frames for both MP4 files.
- No embedded subtitle stream; 46 burned caption events.
- Full decode and seeks at 0, 111, and 211 s pass for both files with zero
  stderr.
- Master/captioned audio correlation: 0.999994579650396.
- Master/source-WAV correlation: 0.9999928218792677.
- Captioned/source-WAV correlation: 0.9999922012719679.
- First speech: 3.354083 seconds on both files.
- Master and captioned: -18.48 LUFS, -4.52 dBTP, 2.3 LU LRA.
- Hook continuity: 9,761 dark pixels in the 608x150 hook region at 3.15, 3.25,
  3.3, 3.5, and 3.85 s. The count does not collapse across the title-to-act1 cut.
- Master and captioned contact sheets match their exact extracted frames
  pixel for pixel: 16/16 and 13/13 tiles.
- Episode contract tests: 22/22 pass
  (`python3 -m unittest video-productions/tools/test_openmotion_1202.py`).
- HyperFrames check report: `ok=true`, `browserSkipped=false`, zero lint,
  runtime, and layout errors, 39/39 contrast checks, and 31 non-blocking craft
  warnings (30 `dead_stretch`, 1 `text_below_floor`). Motion analysis is
  disabled (`motion.enabled=false`, `samples=0`); its zero counts are not
  evidence that motion was checked.

Render summary: `drawelement` capture, hardware GPU, 3 workers, 6,666 frames,
32.7 s. Render job: `9ce228bf-b793-4704-8242-e318804c5e96`.

HyperFrames check report:
`video-productions/12-02_CLIP_Contrastive/.hyperframes/artifacts/checks/968c58ca-2180-4321-a6b6-3bb71fb169ce.json`,
SHA-256 `390dccf05d54a8dd7e0a588a3119d4f1875c45b9ddfda8f78ae705f7a15d7881`.
HyperFrames version 0.10.34.

### Remaining warnings

- 31 non-blocking craft warnings: 30 `dead_stretch` and 1 `text_below_floor`.
  The floor finding covers the title-card course name (20 px), course title
  (26 px), and chapter (18 px). Those spans sit above the hook and are below
  the 28 px phone floor. They are not the measured demo values or the boundary
  labels. Measured numbers are 32 px.
- HyperFrames motion analysis is disabled (`samples=0`). The zero motion
  counts are not evidence that motion was checked.
- Cue 1's source end was snapped by 50 ms to remove an overlap with cue 2.
  Audio was not regenerated.
- No makeup gain. Raw TTS is -19.55 LUFS / -2.58 dBTP. Delivered loudness is
  -18.48 LUFS / -4.52 dBTP, inside the window, with headroom under the
  -1 dBTP cap.
- Edge TTS produced 46 cues from 36 narration lines because it split internal
  periods. Act ranges follow the measured cues, not the unsplit 9-line groups.
- `+0.9574` is a four-name toy cosine, not an ImageNet accuracy. The `+1` to
  `3` point claim is the paper's template ensemble, not this toy run.
- libass selected `PingFangSC-Regular` after failing to open `PingFangUI.ttc`.
  CJK caption metrics depend on the local system font.
- The burned captions use the shared white-fill, 42 px PingFang style; on the
  white canvas the fill reads as light grey with a dark outline, matching the
  earlier OpenMotion episodes.
- Full playback, listening, and complete mobile-crop human review remain open.
- This episode is delivered locally. It is not published.

## 9. Xiaohongshu packaging

Prepared only. Not published.

- The 3:4 `xiaohongshu-cover.png` is an 810x1080 center crop of the frame-zero
  hook from x=555, scaled to 1080x1440.
- Prepared title: `没有标签，怎么认出这是狗？`
- The episode was not sent to Xiaohongshu, HeyGen cloud, or `hyperframes publish`.

## 10. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render. Paths under `/tmp` contain `1202`. The TTS command below is the one
used. The conversion prepends exactly 3.2 seconds of silence and applies no
makeup gain. After TTS, snap source cue 1's end from `00:00:03,191` to
`00:00:03,141` so it abuts cue 2, then build the shifted VTT by adding 3.2
seconds with the Python standard library.

```bash
python3 -I phases/12-multimodal-ai/02-clip-contrastive-pretraining/code/main.py \
  > /tmp/openmotion-1202/demo-stdout.txt
cmp /tmp/openmotion-1202/demo-stdout.txt \
  video-productions/handoff/12-02/demo-output.txt

mkdir -p /tmp/openmotion-1202
$HOME/.local/bin/edge-tts \
  --file video-productions/handoff/12-02/narration.txt \
  --voice zh-CN-XiaoxiaoNeural --rate=+15% \
  --write-media /tmp/openmotion-1202/speech-1202.mp3 \
  --write-subtitles video-productions/handoff/12-02/narration-source.vtt

FF=/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg
"$FF" -y -i /tmp/openmotion-1202/speech-1202.mp3 \
  -af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" \
  -ar 48000 -ac 2 \
  video-productions/12-02_CLIP_Contrastive/assets/voice.wav

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  check video-productions/12-02_CLIP_Contrastive --json --snapshots

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  render video-productions/12-02_CLIP_Contrastive --quality delivery \
  --fps 30 --resolution landscape \
  --output video-productions/output/12-02_OpenMotion_v1.mp4
```

`narration.vtt` is produced by adding 3.2 seconds to each cue. Burn captions
from the unshifted source. Do not pass the shifted VTT to the burner. The
derived audio copy matches the composition's 0.8 gain:

```bash
"$FF" -y -i video-productions/12-02_CLIP_Contrastive/assets/voice.wav \
  -af "volume=0.8" -ar 48000 -ac 2 /tmp/openmotion-1202/voice-0.8-1202.wav

python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/12-02_OpenMotion_v1.mp4 \
  --audio /tmp/openmotion-1202/voice-0.8-1202.wav \
  --subtitles video-productions/handoff/12-02/narration-source.vtt \
  --output video-productions/output/12-02_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/12-02/narration.ass \
  --offset 3.2 \
  --ffmpeg "$FF" \
  --ffprobe /opt/homebrew/bin/ffprobe
```

Generate the review images from the rendered files:

```bash
OUT=video-productions/handoff/12-02
"$FF" -y -ss 0 -i video-productions/output/12-02_OpenMotion_v1.mp4 \
  -frames:v 1 -update 1 "$OUT/cover.png"
"$FF" -y -i "$OUT/cover.png" -vf "crop=810:1080:555:0,scale=1080:1440" \
  -frames:v 1 -update 1 "$OUT/xiaohongshu-cover.png"

python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/12-02_OpenMotion_v1.mp4 \
  --output "$OUT/contact-sheet.png" --columns 4 --ffmpeg "$FF" \
  --times "0,2.2,6,20,36,50,70,96,110,125,136,155,175,195,210,220" --verify
python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/12-02_OpenMotion_subtitled.mp4 \
  --output "$OUT/subtitle-contact.png" --columns 4 --ffmpeg "$FF" \
  --times "6,16,30,50,67,90,110,136,158,175,195,210,220" --verify

for spec in "3.3 mobile-hook" "96 mobile-tau" "136 mobile-zeroshot" "110 mobile-sigmoid" "221.2 mobile-cta"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/12-02_OpenMotion_v1.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
```

Run the episode contract tests:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1202.py
```

Do not call HeyGen cloud or `hyperframes publish`.

## 11. Review boundaries and next actions

- Delivery status: source, captioned MP4, automated verification, and handoff
  records exist in the working tree. The episode is delivered, but not
  published, committed, pushed, or included in a pull request. Publication is a
  separate request.
- Full playback review: not done.
- Listening review: not done.
- Complete mobile-crop review: not done. Automated inspection of the hook,
  tau table, four-name zero-shot scores, sigmoid card, and CTA crops found the
  expected cards, but this is not a human review.
- Before publication, decide whether to address the 31 craft warnings. The
  18-26 px course block is what keeps the title card clear of the hook.
