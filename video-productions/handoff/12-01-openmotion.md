# 12-01 Patch Tokens — OpenMotion Handoff

Status: delivered locally on 2026-12-11 as a standalone HyperFrames project with
a review master and a captioned delivery. This episode is not published. It is
not committed, not pushed, and not included in a pull request. Full playback,
listening review, and complete mobile-crop review remain open.

Review flags: `published: false`, `full_playback_reviewed: false`,
`listening_reviewed: false`, `mobile_crop_reviewed: false`,
`automated_checks_are_human_review: false`.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 12-01 |
| Topic | How an image becomes tokens: 16x16 patches, the 197-token ViT-B sequence, position and pooling choices, five measured geometries, and the patch / resolution / pooling decision |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/12-01_Patch_Tokens/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920x1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`. The delivered WAV is the second full-file synthesis; the first attempt truncated and was discarded |
| Lesson source | `phases/12-multimodal-ai/01-vision-transformer-patch-tokens/docs/zh.md` |
| Demo source | `phases/12-multimodal-ai/01-vision-transformer-patch-tokens/code/main.py` |
| Verification | `video-productions/handoff/12-01-verification.json` |
| Media measurements | `video-productions/handoff/12-01/media-verification.json` |

The episode uses the frame-zero question hook `一张 224 的图，凭什么是 197 个 token？`.
The title card and the act 1 hook break that question after the comma, so the
second line is `凭什么是 197 个 token？`. Without the break, `word-break: keep-all`
left `个 token？` alone. It also uses
a title-card 2x2 flow (`摊平 224×224×3`, `切 patch 16×16`, `网格 14×14`, `加 CLS 197`)
with a visible `标准库几何计算器 · 示例` tag, the course title `图像怎么变成 token`,
the chapter line `阶段 12 · 多模态 AI　第 01 课`, a dedicated 3:4 Xiaohongshu
cover, a 608 px mobile-safe center column, and a final comment prompt.

Prepared Xiaohongshu title: `一张图，凭什么是 197 个 token？`

## 2. Demo and factual boundary

The lesson demo is a geometry calculator written for the Python standard
library (`__future__` and `dataclasses` only). It was executed unchanged with
`python3 -I`. `demo-output.txt` is its exact stdout. No weight file is loaded.

The five measured configurations printed by that run are:

| Config | Sequence | Params | FLOPs / forward |
|---|---|---|---|
| ViT-B/16 @ 224 | 197 | 85.8M | 28.60B |
| ViT-L/14 @ 336 (CLIP) | 577 | 303.5M | 306.78B |
| DINOv2 ViT-g/14 @ 224 | 261 | 1.13B | 500.99B |
| SigLIP SO400m/14 @ 378 | 733 | 431.9M | 558.72B |
| Qwen2.5-VL ViT @ 896x896 | 4097 | 635.7M | 5671.08B |

ViT-B block parameters are 85.1M inside the 85.8M total. The printed token
ratio from 197 to 4097 is 20.8x. The episode does not add any total that the
script does not print.

The three on-screen and spoken boundary labels are:

- `参数量来自标准库几何计算器，不是加载过的权重`
- `玩具图是 8×8 灰度，投影是示意，不是训练结果`
- `高分辨率的 token 数按网格相乘，不是模型测出来的`

The parameter-count label is on screen in act 1 before any 85.8M or FLOPs
number. The toy label is on screen before the 4-token diagram. Act 4 repeats
the three labels with the extra spoken clauses from the narration.

## 3. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/12-01_OpenMotion_v1.mp4` | Review master, 262.100 s, 7,863 frames |
| `video-productions/output/12-01_OpenMotion_subtitled.mp4` | Captioned delivery, 262.100 s, 7,863 frames |
| `video-productions/handoff/12-01/narration.txt` | 36-line Chinese narration script; facts and numbers were not rewritten |
| `video-productions/handoff/12-01/narration-source.vtt` | Unshifted source VTT, 37 measured cues |
| `video-productions/handoff/12-01/narration.vtt` | VTT shifted by the 3.2 s caption offset |
| `video-productions/handoff/12-01/narration.ass` | 37 burned-caption events |
| `video-productions/handoff/12-01/timeline.json` | Measured act boundaries and voice WAV SHA-256 |
| `video-productions/handoff/12-01/demo-output.txt` | Full demo stdout |
| `video-productions/handoff/12-01/cover.png` | 1920x1080 frame-zero cover |
| `video-productions/handoff/12-01/xiaohongshu-cover.png` | 1080x1440 Xiaohongshu cover |
| `video-productions/handoff/12-01/contact-sheet.png` | 16-frame master contact sheet, 16/16 exact tile matches |
| `video-productions/handoff/12-01/subtitle-contact.png` | 13-frame captioned contact sheet, 13/13 exact tile matches |
| `video-productions/handoff/12-01/mobile-*.png` | 608x1080 crops: hook, 4-token grid, ViT-B table, 20.8x ratio, CTA |
| `video-productions/tools/test_openmotion_1201.py` | 21 contract tests |

Rendered media, generated `.hyperframes/` artifacts, and `assets/voice.wav`
are ignored by git. Source compositions, timing, QC images, tests, and
verification records are intended for the repository.

### Delivery hashes

- Master SHA-256: `0abe215e3621b5699bd0649948299de9fe04a8ddd94f0fad93f9e2c20e82df4a`
- Captioned SHA-256: `80d10da77c954e38f153c0c7a40897dcc6ca059957f2522bd1b132482b0a11ac`
- Voice WAV SHA-256: `b1cb0e5bb0e05ac781b1a3160b4e8e87c6b148e77c9745b7b858b52eaa95bc89`
- Frame-zero cover, Xiaohongshu cover, contact sheets, and mobile crops: SHA-256 values are in `media-verification.json`

The master is 10,977,649 bytes. The captioned delivery is 10,666,633 bytes.
The voice WAV is 48 kHz stereo, 262.064 s, with a 3.2 s silent prefix.

## 4. Timeline

Title duration is 3.3 s. Caption offset is 3.2 s. Authored program duration is
262.080 s (last source cue end 258.880 + 3.2). The voice WAV is 262.064 s.
The container duration of both MP4s is 262.100 s (7,863 frames at 30 fps).
Master and captioned durations match.

| Act | Start | Duration | Cues |
|---|---|---|---|
| act1 | 3.300 | 60.769 | 1–9 |
| act2 | 64.069 | 50.674 | 10–18 |
| act3 | 114.743 | 79.217 | 19–27 |
| act4 | 193.960 | 68.120 | 28–37 |

Narration is 36 non-empty lines. Edge TTS emitted one cue per line except the
final line, which it split into cue 36 (the question) and cue 37
(`评论区选一个。`). Act 4 is therefore cues 28–37, not 28–36. Every cue is
covered once.

Act 1 shows why 150,528 pixels cannot be attended, the 16x16 patch, the
14x14+CLS = 197 sequence, the 8x8 toy diagram (4 tokens), and the Conv2d
kernel-16 stride-16 equivalence. The hook CSS opacity is 1. It is hidden with
`tl.to` when the first narration cue ends (relative 4.171 s), not faded in.

Act 2 contrasts learned 1D positions with 2D rotary positions, then CLS versus
mean pool versus 4 registers. Registers are dropped before the LLM.

Act 3 shows the five measured configs and the 20.8x jump. The required numbers
are set in JetBrains Mono at 52 px, above the 28 px floor:
`197`, `85.8M`, `28.60B`, `577`, `303.5M`, `306.78B`, `261`, `1.13B`,
`500.99B`, `733`, `431.9M`, `558.72B`, `4097`, `635.7M`, `5671.08B`,
`20.8x`, `85.1M`.

Act 4 compares patch 14 with patch 16, the 224 to 336 cost (197 to 577,
28.60B to 306.78B), pooling for classification, keeping patches for VQA, then
the CTA. The comment line is shown on the same beat as the question so the
closing sentence stays on screen with it.

Primary boxes use `left: 656px` and `width: 608px` (`x = 656..1264`). The
kicker may sit at `left: 100px`. Each composition has one paused GSAP timeline
on `window.__timelines`. There are no remote assets.

## 5. Measured media

Both files are H.264, 1920x1080, `yuv420p`, `30/1`, AAC LC, 48 kHz stereo,
with zero subtitle streams. Full decode stderr is empty. Seeks at 0 s, 131 s,
and 250 s are clean.

| Measure | Master | Captioned |
|---|---|---|
| Integrated loudness | -18.76 LUFS | -18.76 LUFS |
| True peak | -4.84 dBTP | -4.84 dBTP |
| Loudness range | 1.90 LU | 1.90 LU |
| First speech | 3.368292 s | 3.368292 s |
| Decoded frames | 7863 | 7863 |

Loudness is inside [-20, -14] LUFS and the true peak is under -1 dBTP. No
extra gain was applied. The 0.8 figure is the composition volume, already
present in both deliveries.

Pearson correlation on full-program 8 kHz mono PCM:

- Master vs captioned: 0.999991
- Master vs `assets/voice.wav`: 0.999991
- Captioned vs `assets/voice.wav`: 0.999990

First speech is within 0.35 s of the 3.2 s offset and of the first shifted
caption at 3.300 s.

Hook visibility counts pixels with RGB luminance below 128 in the 608x150
region at x=656, y=180. Samples at 3.15, 3.25, 3.30, 3.50, and 3.85 s each
have 11,012 dark pixels. This is an automated check, not human review.

HyperFrames check `f76488f8-de6c-4415-b0ff-80e8db57988e` is ok: 0 lint errors,
0 runtime errors, 0 layout errors, contrast 32/32. Render job
`6490fbc7-601a-41e6-b291-0ca1de798fd4` used drawelement capture, hardware GPU,
3 workers, 7,863 frames, and finished in 39.1 s. HyperFrames 0.10.34.

## 6. Factual boundary

Parameter counts come from the standard-library geometry calculator, not from
loaded weights. The toy 8x8 grayscale projection is a diagram, not a trained
result. High-resolution token counts are grid products, not measurements taken
from a model. The 20.8x figure is the script's printed ratio of 4097 to 197.

## 7. Engineering notes

- The first Edge TTS invocation exited 0 but wrote a truncated MP3 (889,920
  bytes, 21 cues, ending during the DINOv2 line). That output was deleted.
  The delivered WAV comes from a second synthesis of the same full narration
  file (`speech.mp3` 1,553,184 bytes, 37 cues).
- Edge TTS overlapped cue 1 and cue 2 by 50 ms (cue 1 ended at 4.321 s, cue 2
  started at 4.271 s). The source cue-1 end was set to 4.271 s before the
  shift and before the ASS. Caption text was not rewritten. The hook hide
  time is the trimmed end, 4.171 s into act 1.
- `hyperframes check` was run again after the CTA comment was moved onto the
  question beat (relative 61.696 s). The cited report is `f76488f8`. An
  earlier report, `f6f389ed`, still contains one `line_unread` warning and is
  not the delivery check.
- White caption fill with a dark outline is the series style. libass logged
  `Read failed, 21: Is a directory` on `/System/Library/Fonts/Supplemental`
  and resolved PingFang SC from local fonts. Caption metrics can differ on
  another machine.
- Motion analysis was disabled (`samples: 0`). Zero motion findings are not
  evidence that motion was checked.

## 8. Verification

```bash
python3 -m unittest video-productions/tools/test_openmotion_1201.py -v
```

Delivery run: 21/21 pass (0.110 s).

The contract covers the hook, CTA, Xiaohongshu title, course title, chapter,
frame-zero cover tag, the three boundary labels and their order, act 3 metric
font size, geometry, one paused timeline per composition, unique ids, local
assets only, the 36-line narration, measured cue ranges, the standard-library
demo byte match, gitignore of the WAV and MP4s, review images, loudness,
correlation, and the unpublished review flags.

### Remaining warnings

- 34 non-blocking HyperFrames `dead_stretch` craft warnings. Beats are locked
  to cue starts, and several spoken sentences stay on screen longer than the
  craft floor. There are no lint, runtime, or layout errors, and no
  `text_below_floor` or `line_unread` warnings in the cited check.
- HyperFrames motion analysis is disabled (`samples: 0`). Zero motion findings
  are not evidence that motion was checked.
- The first Edge TTS attempt truncated at 21 cues and was discarded. The WAV
  is a second full-file synthesis of the approved command.
- Cue 1 overlapped cue 2 by 50 ms. The source end was trimmed to the next
  start. A fresh Edge TTS run can emit the overlap again and needs the same
  trim before the shift.
- Edge TTS split the final narration line, so act 4 is cues 28–37 rather than
  28–36.
- No loudness gain was added. Delivered audio measures -18.76 LUFS and
  -4.84 dBTP, inside the [-20, -14] LUFS window and under -1 dBTP.
- Parameter counts come from the standard-library geometry calculator, not
  from loaded weights. The toy 8x8 projection is a diagram, not a trained
  result. High-resolution token counts are grid products, not model
  measurements.
- Full playback, listening, and complete mobile-crop human review remain open.
  Automated frame inspection is not human review.
- libass resolved PingFang SC from local system fonts. Another machine may
  produce different caption metrics unless a CJK font is bundled.
- White caption fill with a dark outline is unchanged. Caption contrast is the
  series style.

## 9. Xiaohongshu packaging

Prepared title: `一张图，凭什么是 197 个 token？`

The 3:4 cover is frame zero cropped `810:1080:555:0` and scaled to 1080x1440.
The cover tag `标准库几何计算器 · 示例` is visible at frame zero. This package
is prepared only. Nothing was published.

## 10. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render. Paths under `/tmp/openmotion-1201` keep this episode off the 12-02
scratch directory. Do not call HeyGen cloud or `hyperframes publish`.

```bash
python3 -I phases/12-multimodal-ai/01-vision-transformer-patch-tokens/code/main.py \
  > video-productions/handoff/12-01/demo-output.txt

mkdir -p /tmp/openmotion-1201
$HOME/.local/bin/edge-tts \
  --file video-productions/handoff/12-01/narration.txt \
  --voice zh-CN-XiaoxiaoNeural --rate=+15% \
  --write-media /tmp/openmotion-1201/speech.mp3 \
  --write-subtitles /tmp/openmotion-1201/narration-source.vtt

FF=/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg
"$FF" -y -i /tmp/openmotion-1201/speech.mp3 \
  -af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" \
  -ar 48000 -ac 2 video-productions/12-01_Patch_Tokens/assets/voice.wav

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  check video-productions/12-01_Patch_Tokens --json --snapshots

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  render video-productions/12-01_Patch_Tokens --quality delivery \
  --fps 30 --resolution landscape \
  --output video-productions/output/12-01_OpenMotion_v1.mp4
```

If Edge TTS again overlaps cue 1 with cue 2, set the cue 1 end to the cue 2
start before copying the source VTT. `narration.vtt` is produced by adding
3.2 seconds to each cue with a Python stdlib timestamp shift. Burn captions
from the unshifted source. The derived audio copy matches the composition's
0.8 gain and is not an extra loudness stage:

```bash
"$FF" -y -i video-productions/12-01_Patch_Tokens/assets/voice.wav \
  -af "volume=0.8" -ar 48000 -ac 2 /tmp/openmotion-1201/voice-0.8.wav

python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/12-01_OpenMotion_v1.mp4 \
  --audio /tmp/openmotion-1201/voice-0.8.wav \
  --subtitles video-productions/handoff/12-01/narration-source.vtt \
  --output video-productions/output/12-01_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/12-01/narration.ass \
  --offset 3.2 \
  --ffmpeg "$FF" \
  --ffprobe /opt/homebrew/bin/ffprobe
```

Generate the review images from the rendered files:

```bash
OUT=video-productions/handoff/12-01
"$FF" -y -ss 0 -i video-productions/output/12-01_OpenMotion_v1.mp4 \
  -frames:v 1 -update 1 "$OUT/cover.png"
"$FF" -y -i "$OUT/cover.png" -vf "crop=810:1080:555:0,scale=1080:1440" \
  -frames:v 1 -update 1 "$OUT/xiaohongshu-cover.png"

python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/12-01_OpenMotion_v1.mp4 \
  --output "$OUT/contact-sheet.png" --columns 4 --ffmpeg "$FF" \
  --times "0,2.2,8,20,32,46,70,90,120,145,165,176,210,230,248,258" --verify
python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/12-01_OpenMotion_subtitled.mp4 \
  --output "$OUT/subtitle-contact.png" --columns 4 --ffmpeg "$FF" \
  --times "6,16,32,50,70,100,130,160,190,220,240,255,260" --verify

for spec in "3.3 mobile-hook" "46 mobile-grid" "120 mobile-table" "176 mobile-ratio" "258 mobile-cta"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/12-01_OpenMotion_v1.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
```

Run the regression test:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1201.py -v
```

## 11. Review boundaries and next actions

Delivery status: source, captioned MP4, automated verification, and handoff
records exist in the working tree. The episode is delivered, but not
published, committed, pushed, or included in a pull request. Publication is a
separate request.

`published`, `full_playback_reviewed`, `listening_reviewed`,
`mobile_crop_reviewed`, `committed`, `pushed`, and `pull_request_created` are
false. Automated checks are not human review.
