# 12-03 Q-Former Bridge — OpenMotion Handoff

Status: delivered locally on 2026-12-13 as a standalone HyperFrames project with
a review master and a captioned delivery. This episode is not published. It is
not committed, not pushed, and not included in a pull request. Full playback,
listening review, and complete mobile-crop review remain open.

Review flags: `published: false`, `full_playback_reviewed: false`,
`listening_reviewed: false`, `mobile_crop_reviewed: false`,
`committed: false`, `pushed: false`, `pull_request_created: false`,
`human_review_performed: false`, `automated_checks_are_human_review: false`.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 12-03 |
| Topic | BLIP-2's Q-Former as the trainable bridge between a frozen ViT and a frozen LLM: 32 learnable queries, two-stage ITC/ITM/ITG pre-training, the 188M-parameter budget, and the Q-Former / MLP tradeoff |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/12-03_QFormer_Bridge/` |
| OpenMotion project ID | Not registered; local standalone HyperFrames project |
| Canvas | 1920x1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Lesson source | `phases/12-multimodal-ai/03-blip2-qformer-bridge/` |
| Demo source | `phases/12-multimodal-ai/03-blip2-qformer-bridge/code/main.py` |
| Verification | `video-productions/handoff/12-03-verification.json` |
| Media measurements | `video-productions/handoff/12-03/media-verification.json` |

The episode uses the frame-zero question hook `1.88 亿参数的桥，凭什么接上 80 亿的大模型？`
split over two lines after `桥，`, the course title `Q-Former 模态桥`, the chapter
`阶段 12 · 多模态 AI　第 03 课` (U+3000 before 第), a visible
`标准库交叉注意力 · 示例` tag, the prepared Xiaohongshu title
`1.88 亿参数，凭什么带动 80 亿？`, a 608 px mobile-safe center column, and the
closing comment prompt `你的下一座桥会选哪个：Q-Former、MLP，还是重采样器？评论区选一个。`

## 2. Demo and factual boundary

The lesson demo is a deterministic toy written for the Python standard library.
It imports `from __future__ import annotations`, `import math`, and
`import random`. It does not import torch, numpy, or a network SDK. It was
executed with `python3 -I`; `demo-output.txt` is its exact stdout, and two runs
match byte for byte. The script was not reseeded.

The toy shape is smaller than the BLIP-2 shape the narration describes:

| Quantity | This toy | BLIP-2 (lesson text) |
|---|---|---|
| Image tokens | 64 patches | 256 patches, dim 1408 |
| Learnable queries | 8 | 32 |
| Query / patch dim | 16 | 1152 / 1408 |
| LLM projection dim | 24 | 4096 |

The three on-screen boundary labels are:

- `交叉注意力是标准库玩具，不是加载过的权重` (act 1, before any measured number)
- `标准库玩具，不是 BLIP-2 的权重` (act 3, before the 64-token grid)
- `参数量来自论文，不是本地测量` (act 4, before 1.1B, 188M, and 2.4%)

The first label is also spoken in narration line 2. The 1.1B ViT-g/14, 6.7B OPT,
188M Q-Former, 2.4% trainable share, and `50x smaller than Flamingo-80B` are
paper facts quoted from the lesson, not local measurements.

## 3. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/12-03_OpenMotion_v1.mp4` | Review master, 181.4 s, 5,442 frames |
| `video-productions/output/12-03_OpenMotion_subtitled.mp4` | Captioned delivery, 181.4 s, 5,442 frames |
| `video-productions/handoff/12-03/narration.txt` | 36-line Chinese narration script; facts and numbers were not rewritten |
| `video-productions/handoff/12-03/narration-source.vtt` | Unshifted source VTT, 37 measured cues |
| `video-productions/handoff/12-03/narration.vtt` | VTT shifted by the 3.2 s caption offset |
| `video-productions/handoff/12-03/narration.ass` | 37 burned-caption events |
| `video-productions/handoff/12-03/timeline.json` | Measured act boundaries and voice WAV SHA-256 |
| `video-productions/handoff/12-03/demo-output.txt` | Full demo stdout |
| `video-productions/handoff/12-03/cover.png` | 1920x1080 frame-zero cover |
| `video-productions/handoff/12-03/xiaohongshu-cover.png` | 1080x1440 Xiaohongshu cover |
| `video-productions/handoff/12-03/contact-sheet.png` | 16-frame master contact sheet, 16/16 exact tile matches |
| `video-productions/handoff/12-03/subtitle-contact.png` | 14-frame captioned contact sheet, 14/14 exact tile matches |
| `video-productions/handoff/12-03/mobile-*.png` | 608x1080 crops: hook, cost, query, entropy, hits, ledger, CTA |
| `video-productions/tools/test_openmotion_1203.py` | 22 contract tests |

Rendered media, generated `.hyperframes/` artifacts, and `assets/voice.wav`
are ignored by git. Source compositions, timing, QC images, tests, and
verification records are intended for the repository.

### Delivery hashes

- Master SHA-256: `703cf37a46901674936c1213eea90bf8f920a7854f1d26e8121b63d19a4b531a`
- Captioned SHA-256: `4cd80bd5ce46e7543160829ee5bdd0061727c292027dc7c3677252f81651ac09`
- Voice WAV SHA-256: `cd2eb4ae9b3ddd11c637b8039b75a79fa327112ff54312e3ad3943aa0f8e1bc5`
- Frame-zero cover and Xiaohongshu cover: hashes in `media-verification.json`

The master is 7,922,587 bytes. The captioned delivery is 7,385,720 bytes.
The voice WAV is 48 kHz stereo, 181.424 s, with a 3.2 s silent prefix.

## 4. Timeline

Title duration is 3.3 s. Caption offset is 3.2 s. Authored program duration is
181.395 s (last source cue end 178.195 + 3.2). The voice WAV is 181.424 s.
The container duration of both MP4s is 181.4 s (5,442 frames at 30 fps).
Master and captioned durations match.

| Act | Start | Duration | Cues |
|---|---|---|---|
| act1 | 3.300 | 59.954 | 1–12 |
| act2 | 63.254 | 47.782 | 13–22 |
| act3 | 111.036 | 37.055 | 23–30 |
| act4 | 148.091 | 33.304 | 31–37 |

Narration is 36 non-empty lines. Edge TTS emitted one cue per line except the
final line, which it split into cue 36 (the question) and cue 37
(`评论区选一个。`). Cue 1's raw end of `00:00:04,234` overlapped cue 2 by 50 ms;
the source VTT end was snapped to `00:00:04,184`. Audio was not regenerated.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0–3.3 | - | Title | Frame-zero hook, 2x2 flow (256 patch / 8192 token / 32 query / 188M bridge), `标准库交叉注意力 · 示例` tag, course title |
| 3.3–63.254 | 0–59.954 | Act 1 | Why the naive linear bridge is expensive, 256→32 compression, learnable queries, Q/K/V roles, what a query summary is |
| 63.254–111.036 | 0–47.782 | Act 2 | Two paths sharing self-attention and FFN, stage 1 ITC/ITM/ITG with frozen ViT, stage 2 frozen LLM plus projection and LM loss |
| 111.036–148.091 | 0–37.055 | Act 3 | Toy shape 64/8/16/24, untrained attention entropy 0.000 vs uniform 4.159, mean 0.199, aligned 8/8 hits with weights 0.155–0.857, output 8x24 |
| 148.091–181.395 | 0–33.304 | Act 4 | Paper budget 1.1B + 6.7B + 188M = 2.4% trainable, days vs weeks, Flamingo-80B comparison, LLaVA 576-token MLP, four bridge families, CTA |

## 5. Measured demo facts

`python3 -I phases/12-multimodal-ai/03-blip2-qformer-bridge/code/main.py`
prints, for the untrained toy:

| Query | Entropy / 4.159 | Top-5 patches |
|---|---|---|
| q0 | 0.000 | p46 (1.000), rest 0.000 |
| q1 | 0.016 | p57 (0.998), p50 (0.002) |
| q2 | 0.063 | p06 (0.990), p30 (0.006) |
| q3 | 0.005 | p13 (0.999), p58 (0.001) |
| q4 | 0.027 | p20 (0.996), p30 (0.004) |
| q5 | 0.733 | p13 (0.536), p33 (0.456) |
| q6 | 0.000 | p57 (1.000) |
| q7 | 0.747 | p19 (0.542), p62 (0.447) |

Mean entropy 0.199 against the uniform baseline 4.159. The projection prints
`8 tokens of dim 24`, and the first token begins
`[-1.81, -35.66, -19.17, -32.65, ...]`. In the second demo, all 8 queries
initialized from favored patches land on their patch (`8/8` YES) with weights
`0.199, 0.155, 0.259, 0.603, 0.365, 0.482, 0.857, 0.309`; the episode quotes
the range `0.155–0.857`.

## 6. Factual boundary

- The demo is a standard-library toy with 64 patches, 8 queries, 16 dimensions,
  and a 24-dimensional projection. It is not BLIP-2 and loads no weights.
- Entropies, top-1 weights, and hit weights are local measurements.
- ViT-g/14 1.1B, OPT-6.7B, Q-Former 188M, 2.4%, several A100s for days vs weeks
  end-to-end, and the Flamingo-80B / 50x comparison are paper facts quoted from
  the lesson, not local measurements.
- The episode does not claim the toy's attention has learned semantics; it only
  shows concentration and alignment.
- No provider API, network call, or model weights are involved.

## 7. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio
  clip. Each composition registers one paused GSAP timeline on
  `window.__timelines`. IDs are prefixed `t1203` or `a1203` and are unique.
- Primary boxes use `left: 656px` and `width: 608px`, so they stay inside
  `x=656..1264`. The kicker may sit at `left: 100px`. Captions use 656 px
  horizontal margins, a 608 px safe width, and a 60 px bottom margin.
- The title hook and the act 1 hook share `left: 656px`, `width: 608px`, 46 px
  weight, and `top: 170px`. The hook is not faded in; it is hidden at local
  3.984 s, about 0.1 s before the first cue ends.
- Course-name, course-title, and chapter type on the title card are 20 px,
  26 px, and 18 px so the course block ends above the hook. They are below the
  28 px phone floor. HyperFrames reports that as the single
  `text_below_floor` group; measured values and boundary labels are larger.
- The composition applies `data-volume="0.8"`. The caption burner receives a
  derived 0.8-gain copy of `assets/voice.wav`. The timeline SHA is the WAV
  with the 3.2 s delay and no makeup gain.
- Delivered loudness is -18.59 LUFS and -4.42 dBTP, inside the -20 to -14 LUFS
  window with true-peak headroom. No makeup gain was applied.
- During the caption burn, libass failed to open `PingFangUI.ttc` and selected
  `PingFangSC-Regular`. Another machine may produce different CJK metrics
  unless a CJK font is bundled.

## 8. Verification

Fresh verification on 2026-12-13 produced:

- H.264 `yuv420p` + AAC stereo, 1920x1080, 30/1 fps, 48 kHz.
- 181.4 seconds and 5,442 decoded video frames for both MP4 files.
- No embedded subtitle stream; 37 burned caption events.
- Full decode and seeks at 0, 90, and 178 s pass for both files with zero stderr.
- Master/captioned audio correlation: 0.999993255971.
- Master/source-WAV correlation: 0.999992830154.
- Captioned/source-WAV correlation: 0.999990725301.
- First speech: 3.369625 seconds on both files.
- Master and captioned: -18.59 LUFS, -4.42 dBTP, 2.2 LU LRA.
- Hook continuity: 14,084 dark pixels in the 608x150 hook region at 3.15, 3.25,
  3.3, 3.5, and 3.85 s. The count does not collapse across the title-to-act1 cut.
- Master and captioned contact sheets match their exact extracted frames
  pixel for pixel: 16/16 and 14/14 tiles.
- Episode contract tests: 22/22 pass
  (`python3 -m unittest video-productions/tools/test_openmotion_1203.py`).
- HyperFrames check report: `ok=true`, `browserSkipped=false`, zero lint,
  runtime, and layout errors, 37/37 contrast checks, and 23 non-blocking craft
  warnings (22 `dead_stretch`, 1 `text_below_floor`). Motion analysis is
  disabled (`motion.enabled=false`, `samples=0`); its zero counts are not
  evidence that motion was checked.

Render summary: `drawelement` capture, hardware GPU, 3 workers, 5,442 frames,
40.2 s. The CLI did not expose a render job id for this run.

HyperFrames check report:
`video-productions/12-03_QFormer_Bridge/.hyperframes/artifacts/checks/659c0a91-1260-446b-9ab2-d3f46c070615.json`,
SHA-256 `44a67f6d8253ba99865766a127b4ccbbd103d8aa5d23229c01a73f9d2c0dceb8`.
HyperFrames version 0.10.34.

### Remaining warnings

- 23 non-blocking craft warnings: 22 `dead_stretch` and 1 `text_below_floor`
  group. The floor group is the title-card course name (20 px), course title
  (26 px), and chapter (18 px). Those spans are not required measured values or
  boundary labels.
- HyperFrames motion analysis is disabled (`samples=0`). The zero motion
  counts are not evidence that motion was checked.
- Cue 1's source end was snapped by 50 ms to remove an overlap with cue 2.
  Audio was not regenerated.
- No makeup gain. Delivered loudness is -18.59 LUFS / -4.42 dBTP.
- Edge TTS split the final CTA at its internal question mark, so 36 narration
  lines became 37 cues.
- libass selected `PingFangSC-Regular` after failing to open `PingFangUI.ttc`.
  CJK caption metrics depend on the local system font.
- Full playback, listening, and complete mobile-crop human review remain open.

## 9. Xiaohongshu packaging

Prepared only. Not published.

- The 3:4 `xiaohongshu-cover.png` is an 810x1080 center crop of the frame-zero
  hook from x=555, scaled to 1080x1440.
- Prepared title: `1.88 亿参数，凭什么带动 80 亿？` (the frame-zero hook itself is
  longer than the 20-character title limit).
- Suggested tags: `#AI #大模型 #BLIP2 #深度学习 #多模态 #QFormer`.
- The episode was not sent to Xiaohongshu, HeyGen cloud, or `hyperframes publish`.

## 10. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render. Paths under `/tmp` contain `1203`.

```bash
python3 -I phases/12-multimodal-ai/03-blip2-qformer-bridge/code/main.py \
  > /tmp/openmotion-1203/demo-stdout.txt
cmp /tmp/openmotion-1203/demo-stdout.txt \
  video-productions/handoff/12-03/demo-output.txt

mkdir -p /tmp/openmotion-1203
$HOME/.local/bin/edge-tts \
  --file video-productions/handoff/12-03/narration.txt \
  --voice zh-CN-XiaoxiaoNeural --rate=+15% \
  --write-media /tmp/openmotion-1203/speech-1203.mp3 \
  --write-subtitles video-productions/handoff/12-03/narration-source.vtt

FF=/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg
"$FF" -y -i /tmp/openmotion-1203/speech-1203.mp3 \
  -af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" \
  -ar 48000 -ac 2 \
  video-productions/12-03_QFormer_Bridge/assets/voice.wav

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  check video-productions/12-03_QFormer_Bridge --json

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  render video-productions/12-03_QFormer_Bridge --quality delivery \
  --fps 30 --resolution landscape \
  --output video-productions/output/12-03_OpenMotion_v1.mp4

"$FF" -y -i video-productions/12-03_QFormer_Bridge/assets/voice.wav \
  -af "volume=0.8" -ar 48000 -ac 2 /tmp/openmotion-1203/voice-0.8-1203.wav

python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/12-03_OpenMotion_v1.mp4 \
  --audio /tmp/openmotion-1203/voice-0.8-1203.wav \
  --subtitles video-productions/handoff/12-03/narration-source.vtt \
  --output video-productions/output/12-03_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/12-03/narration.ass \
  --offset 3.2 \
  --ffmpeg "$FF" \
  --ffprobe /opt/homebrew/bin/ffprobe
```

`narration.vtt` is produced by adding 3.2 seconds to each cue. Burn captions
from the unshifted source. Do not pass the shifted VTT to the burner.
Run the episode contract tests with
`python3 -m unittest video-productions/tools/test_openmotion_1203.py`.

Do not call HeyGen cloud or `hyperframes publish`.

## 11. Review boundaries and next actions

- Delivery status: source, captioned MP4, automated verification, and handoff
  records exist in the working tree. The episode is delivered, but not
  published, committed, pushed, or included in a pull request.
- Full playback review: not done.
- Listening review: not done.
- Complete mobile-crop review: not done. The seven crops were extracted and
  their pixel bounds checked, but this is not a human visual review.
- Before publication, decide whether to address the 23 craft warnings. The
  18-26 px course block is what keeps the title card clear of the hook.
