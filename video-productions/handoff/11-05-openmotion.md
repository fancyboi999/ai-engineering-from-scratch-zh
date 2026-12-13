# 11-05 Context Engineering — OpenMotion Handoff

Status: captioned master delivered and technically verified on 2026-11-29;
published to Xiaohongshu and verified in the published-notes list on 2026-11-30.
Full playback, listening review, and complete mobile-crop review remain open.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 11-05 |
| Topic | Context Engineering |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/11-05_Context_Engineering/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920×1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Verification | `video-productions/handoff/11-05-verification.json` |
| Media measurements | `video-productions/handoff/11-05/media-verification.json` |

## 2. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/11-05_OpenMotion_v1.mp4` | Review master, 165.500 s |
| `video-productions/output/11-05_OpenMotion_subtitled.mp4` | Captioned delivery, 165.500 s |
| `video-productions/handoff/11-05/narration.txt` | 40-sentence Chinese narration script |
| `video-productions/handoff/11-05/narration.vtt` | Unshifted 40-cue source VTT |
| `video-productions/handoff/11-05/narration.ass` | 40 burned-caption events |
| `video-productions/handoff/11-05/timeline.json` | Measured act boundaries |
| `video-productions/handoff/11-05/demo-output.txt` | Executed course demo evidence |
| `video-productions/handoff/11-05/contact-sheet.png` | 12-frame master contact sheet |
| `video-productions/handoff/11-05/subtitle-contact.png` | 11-frame captioned contact sheet |
| `video-productions/handoff/11-05/xiaohongshu-cover.png` | 1080×1440 Xiaohongshu cover derived from the frame-zero hook |
| `video-productions/handoff/11-05/mobile-*.png` | 608×1080 center-crop spot checks for cover, title, CTA, long captions, and memory beats |

Rendered media and `assets/voice.wav` are ignored by git. The source project,
script, timing, review sheets, and verification records are intended for the
repository.

### Delivery hashes

- Master SHA-256: `9dc1e5ddf38b9fc125298b1b854f067e060d36c519c082bc61f819f9c42677d2`
- Captioned SHA-256: `df4c3b4980212d759bd97068706b66692b4ae1ec806328356a9850bfe3589110`
- Master contact sheet SHA-256: `d26cd70ea51a0d83a4663932d82bf10c2e8f72e11227d6190861bde0e31746e3`
- Captioned contact sheet SHA-256: `12b349822dfcdf641ea9a5baca3852e3d8a89d508758a32cf5bd685b9ea1f68e`
- Xiaohongshu cover SHA-256: `0a0ba440cb9a2882427e04af71039d626c9fe39bbcab8dd595a2dd27132fc775`

## 3. Xiaohongshu-specific structure

- Frame zero is the cover: “上下文越长，AI 反而越笨？” with the supporting line
  “128K 窗口，答案却消失在中间”. It is visible immediately, uses high contrast,
  and fits the 608 px center crop.
- The title card follows inside the same 3.2-second prefix.
- The episode opens with the counterintuitive claim and the
  Lost-in-the-Middle name rather than a slow course introduction.
- The final interaction prompt is concrete: “你的上下文最浪费在哪：工具、历史，
  还是检索文档？” followed by “评论区选一个”.
- The CTA and its secondary line remain above the burned-caption band.
- No unverified platform retention or click-through threshold is presented as an
  official Xiaohongshu rule.

## 4. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero. Applying another 3.2-second audio
delay would move first speech to approximately 6.6 seconds.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0–3.2 | — | Title | Frame-zero cover, course title, chapter |
| 3.2–42.689 | 0–39.489 | Act 1 | Token budget, 22,700-token example, signal-to-noise |
| 42.689–72.21 | 0–29.521 | Act 2 | Lost-in-the-Middle, specific experiment, reordering |
| 72.21–132.286 | 0–60.076 | Act 3 | History compression, tool pruning, retrieval filtering, three memory types |
| 132.286–165.488 | 0–33.202 | Act 4 | Dynamic context assembly, conclusion, comment CTA, 11-06 RAG preview |

The authored duration is 165.488 seconds. The 30 fps delivery is 165.500 seconds,
a 0.012-second drift within the 0.08-second acceptance tolerance.

## 5. Factual boundary

The episode uses the executed course demo and labels its limits:

- Context budget example: system 500, tools 8,000, retrieved documents 4,000,
  history 6,000, query 200, generation reserve 4,000; input plus reserve is
  22,700 tokens, approximately 18% of a 128K window.
- Tool registry: 10 tools and 1,580 approximate tokens.
- Code query selected tools: `read_file`, `write_file`, `search_code`,
  `run_command`, and `query_database`, totaling 710 approximate tokens.
- The visual states “近似 token 计数” and “不是模型官方分词器”.
- Lost-in-the-Middle percentages are labeled “特定实验”. The episode does not
  present 85–90% or 60–70% as universal model thresholds.
- Short-term, long-term, and episodic memory are distinguished, with only the
  current conversation described as directly resident in the window.

## 6. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio clip.
- Every composition registers one paused GSAP timeline under its composition ID.
- Five `*.motion.json` sidecars assert cover, scene, conclusion, and CTA entrances.
- Primary content stays inside the 608 px center crop (`x=656..1264`).
- Act conclusions stay at or above `top: 900px`; the CTA starts at `top: 660px`
  and its secondary line at `top: 840px`.
- The chart palette (`#1757ac`, `#b45309`) passes the dataviz CVD, normal-vision,
  lightness, chroma, and contrast checks. Values are directly labeled.
- `video-productions/tools/test_openmotion_1105.py` contains 10 contract tests.
- Captions use 656 px horizontal margins for a 608 px safe width. The burner
  wraps long lines manually and prevents closing punctuation from starting a line.
- The caption lead guard rejects an already shifted VTT when `--offset 3.2` is
  applied again.

## 7. Verification

Fresh verification on 2026-11-29 produced:

- H.264 `yuv420p` + AAC, 1920×1080, 30/1 fps.
- 165.500 seconds and 4,965 decoded video frames for both MP4 files.
- No embedded subtitle stream; 40 burned caption events.
- Full decode and start/middle/end seeks pass for both files with zero stderr.
- Master/captioned audio correlation: 0.9999975371556328.
- First speech in both deliveries: 3.4375 seconds.
- Both deliveries measure −19.66 LUFS, −5.04 dBTP, and 2.0 LU LRA.
- Episode contract tests: 10/10 pass.
- Subtitle regression tests: 32/32 pass.
- Contact-sheet regression tests: 4/4 pass.
- Master and captioned contact sheets match their exact extracted frames
  pixel-for-pixel: 12/12 and 11/11 tiles.
- HyperFrames final report: `ok=true`, `browserSkipped=false`, zero errors,
  5 lint warnings, 9 runtime warnings, 0 layout/motion/contrast warnings,
  66/66 contrast checks, and 31 non-blocking craft warnings.
- Authored whitespace scan: 12 files, 0 issues. `git diff --check` passes.

Final render job: `d0f76792-68ba-463e-a3d7-063cab1a84fb`.
Capture mode: screenshot, hardware GPU, 4 workers, 4,965 frames.

### Remaining warnings and deferred minors

- Five `font_face_local_only` lint warnings: CJK text uses locally installed
  fonts. A render on another machine may fall back unless a font file is bundled.
- Nine transient GSAP target warnings appear during sub-composition mounting.
  They do not fail the check; sampled title, chart, tools, memory, pipeline, and
  CTA frames render correctly.
- 31 non-blocking craft warnings remain: 22 `dead_stretch`, 5 `line_unread`,
  and 4 aggregated `text_below_floor`.
- Deferred minor: the narration lists four tools before saying “these five tools”.
- Deferred minor: the 100-token summary replacing 2,000 tokens of history is a
  design illustration without an on-screen label; the course implementation
  truncates at 100 characters.

## 8. Reproduce

Run from the repository root. The ignored audio asset must exist before render:

```bash
npx hyperframes check video-productions/11-05_Context_Engineering --json
npx hyperframes render video-productions/11-05_Context_Engineering \
  --quality delivery --workers 4 \
  --output video-productions/output/11-05_OpenMotion_v1.mp4
```

Burn captions with an FFmpeg build that includes libass:

```bash
python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/11-05_OpenMotion_v1.mp4 \
  --audio video-productions/11-05_Context_Engineering/assets/voice.wav \
  --subtitles video-productions/handoff/11-05/narration.vtt \
  --output video-productions/output/11-05_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/11-05/narration.ass \
  --offset 3.2 \
  --ffmpeg /path/to/ffmpeg-with-libass
```

Run the regression tests:

```bash
python3 -m unittest discover -s video-productions/tools -p 'test_openmotion_1105.py' -v
python3 -m unittest discover -s video-productions/tools \
  -p 'test_burn_openmotion_subtitles.py' -v
python3 -m unittest discover -s video-productions/tools -p 'test_contact_sheet.py' -v
```

## 9. Xiaohongshu publication

- Published on 2026-11-30 at 07:56 +08:00.
- Title: `上下文越长，AI反而越笨？` (12.1 platform units; below the 20-character limit).
- Body repeats the three-way comment prompt and includes six topic tags.
- Cover: platform default first frame, sourced directly from the authored
  frame-zero question hook.
- Verification: the publish URL contained `published=true`, and the title was
  present in the published-notes list.

## 10. Review boundaries and next actions

- Full playback review: not done.
- Listening review: not done.
- Full mobile-crop review: not done; cover, title, CTA, long-caption, and memory
  beat spot checks passed.
- Before any revised publication, perform a complete playback/listening pass and
  record a five-part review covering content, visual, motion, audio, and privacy.
