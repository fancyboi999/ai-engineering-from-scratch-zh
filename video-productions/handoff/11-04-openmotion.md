# 11-04 Embeddings and Vector Retrieval — OpenMotion Handoff

Status: captioned master delivered and technically verified on 2026-11-29.
Full playback, listening review, mobile-crop review, and publication remain open.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 11-04 |
| Topic | Embeddings and vector retrieval |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/11-04_Embeddings/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920×1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Design | `docs/superpowers/specs/2026-11-29-phase-11-04-embeddings-design.md` |
| Plan | `docs/superpowers/plans/2026-11-29-phase-11-04-embeddings.md` |
| Verification | `video-productions/handoff/11-04-verification.json` |

## 2. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/11-04_OpenMotion_v1.mp4` | Review master, 145.933 s |
| `video-productions/output/11-04_OpenMotion_subtitled.mp4` | Captioned delivery, 145.933 s |
| `video-productions/handoff/11-04/narration.txt` | 39-sentence Chinese narration script |
| `video-productions/handoff/11-04/narration.vtt` | 40 measured TTS cues |
| `video-productions/handoff/11-04/narration.ass` | 40 burned-caption events |
| `video-productions/handoff/11-04/timeline.json` | Measured act boundaries |
| `video-productions/handoff/11-04/demo-output.txt` | Course demo evidence |
| `video-productions/handoff/11-04/contact-sheet.png` | 12-frame master contact sheet |
| `video-productions/handoff/11-04/subtitle-contact.png` | 10-frame captioned contact sheet |
| `video-productions/handoff/11-04/mobile-act3.png` | Act 3 mobile center-crop spot check |

Rendered media and `assets/voice.wav` are ignored by git. The source project,
script, timing, contact sheets, and verification records are intended for the
repository.

### Delivery hashes

- Master SHA-256: `8fc2c40fa8f78e241f30fa9c3c69222baaf02e907a368c8362a90c23aeb3e11b`
- Captioned SHA-256: `7fe52113288cf3facf474570c2ecf0431e0b8c33129e82e3498d8ebbdcfe2254`

## 3. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero; applying another 3.2-second
audio delay would move first speech to approximately 6.5 seconds.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0–3.2 | — | Title | Course name, episode title, chapter |
| 3.3–31.297 | 0–27.997 | Act 1 | Vocabulary mismatch, missed synonyms, semantic cluster, embedding definition |
| 31.297–76.558 | 0–45.261 | Act 2 | Embedder, dense vectors, cosine geometry, chunking, HNSW, Top-k |
| 76.558–110.21 | 0–33.652 | Act 3 | Measured 5/9/153 setup and API-query Top 3 |
| 110.21–145.904 | 0–35.694 | Act 4 | Cost-query miss, synonym score 0.0000, Precision@k, Recall, CTA |

The authored duration is 145.904 seconds. The 30 fps render rounds to 145.933333
seconds, a 0.029333-second drift within the 0.08-second acceptance tolerance.

## 4. Factual boundary

The course demo is a normalized TF-IDF teaching baseline, not a neural semantic
embedding model. The episode labels this explicitly and uses the measured demo
values:

- 5 documents, 9 chunks, vocabulary size 153.
- API query: `api-docs.md` 0.4314, `refund-policy.md` 0.1601, `uptime-sla.md` 0.1106.
- Cost query: `refund-policy.md` 0.2488 ranks first; `product-overview.md` misses Top 3.
- Payment synonym sentence: TF-IDF cosine 0.0000.

Do not describe the cost-query miss as a neural-model failure or imply that the
TF-IDF baseline understands synonyms.

## 5. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio clip.
- Every composition registers one paused GSAP timeline under its composition ID.
- The title text is visible on frame zero.
- Act 2 cosine geometry is tested numerically against cosine 1, 0, and −1.
- Flow connectors start at `opacity: 0` and animate with `fromTo` to avoid dash
  residue before their entrance.
- Act 2 and Act 4 visual beats are tested against measured subtitle cues.
- Act 3 keeps the query, long filenames, scores, and ranking bars inside a
  608 px center crop; filenames are 32 px and scores are 30 px.
- Act 1, Act 2, and Act 3 conclusion lines stay at or above `top: 900px`, clear
  of the burned-caption safe area.
- The final CTA is at `top: 740px`; the secondary line is at `top: 820px`, above
  the burned-caption safe area.
- `video-productions/tools/test_openmotion_1104.py` contains 15 contract tests.

## 6. Verification

Fresh verification on 2026-11-29 produced:

- H.264 `yuv420p` + AAC, 1920×1080, 30/1 fps.
- 145.933333 seconds, 4378 decoded video frames.
- No embedded subtitle stream; 40 burned caption events.
- Full decode: exit 0, zero stderr bytes.
- Start/middle/end seeks: all exit 0.
- First speech: 3.372062 seconds.
- Source/output audio correlation: 0.9999891214889262.
- Integrated loudness: −19.6 LUFS; true peak: −4.1 dBFS; LRA: 2.0 LU.
- Episode contract tests: 15/15 pass.
- Subtitle regression tests: 28/28 pass.
- `git diff --check`: pass; a separate scan checked 14 untracked source/docs
  files and found zero trailing-whitespace issues.
- Generated `.hyperframes/` artifacts are ignored and excluded from source
  status.
- HyperFrames check: `ok=true`, zero errors, 9 layout samples, 44/44 contrast
  checks, 5 snapshots.

Render summary: `drawelement capture`, hardware GPU, 3 workers, 4378 frames,
29.8 seconds total. Capture took 22.7 seconds and assembly 0.4 seconds.
Render job: `08a4d2ab-bfb0-4476-bd3e-9eac896e1fad`.

### Remaining warnings

- Five `font_face_local_only` lint warnings: CJK text uses locally installed
  fonts. A render on another machine may fall back unless a font file is bundled.
- Eighteen craft warnings: 10 `dead_stretch`, 4 aggregated `text_below_floor`,
  and 4 `line_unread`. These do not fail the check but affect motion density and
  remaining small-text readability.
- The Act 3 mobile center crop was saved as
  `video-productions/handoff/11-04/mobile-act3.png` and inspected; the required
  long filenames and scores are readable.

## 7. Reproduce

Run from the repository root. The ignored audio asset must exist before render:

```bash
cp video-productions/output/11-04_narration.wav \
  video-productions/11-04_Embeddings/assets/voice.wav

cd video-productions/11-04_Embeddings
npx hyperframes check --json --snapshots
npx hyperframes render --output ../output/11-04_OpenMotion_v1.mp4
```

Burn captions with an FFmpeg build that includes libass:

```bash
python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/11-04_OpenMotion_v1.mp4 \
  --audio video-productions/output/11-04_narration.wav \
  --subtitles video-productions/handoff/11-04/narration.vtt \
  --output video-productions/output/11-04_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/11-04/narration.ass \
  --offset 3.2 \
  --ffmpeg /path/to/ffmpeg-with-libass
```

Run the regression tests:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1104.py -v
python3 -m unittest discover -s video-productions/tools \
  -p 'test_burn_openmotion_subtitles.py' -v
```

## 8. Review boundaries and next actions

- Full playback review: not done.
- Listening review: not done.
- Full mobile-crop review: not done; the Act 3 center-crop spot check passed.
- Publication: not done.
- Before publication, decide whether to address the 19 craft warnings, then
  perform a complete playback/listening pass and record a five-part review
  covering content, visual, motion, audio, and privacy.
- Keep publication separate: title at most 20 characters, one post at a time,
  and the established 19:00–21:00 window.
