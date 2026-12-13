# 11-06 Retrieval-Augmented Generation — OpenMotion Handoff

Status: captioned master delivered and technically verified on 2026-11-29;
published to Xiaohongshu and verified in the published-notes list on 2026-11-30.
Full playback, listening review, and complete mobile-crop review remain open.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 11-06 |
| Topic | Retrieval-augmented generation (RAG) |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/11-06_RAG/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920×1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Lesson source | `phases/11-llm-engineering/06-rag/docs/zh.md` |
| Demo source | `phases/11-llm-engineering/06-rag/code/main.py` |
| Verification | `video-productions/handoff/11-06-verification.json` |
| Media measurements | `video-productions/handoff/11-06/media-verification.json` |

The episode uses a frame-zero question hook, a dedicated 3:4 Xiaohongshu cover,
a 608 px mobile-safe center column, source-traceable teaching data, and a final
comment prompt that asks viewers to choose the failure stage they see most often.

## 2. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/11-06_OpenMotion_v1.mp4` | Review master, 179.600 s |
| `video-productions/output/11-06_OpenMotion_subtitled.mp4` | Captioned delivery, 179.600 s |
| `video-productions/handoff/11-06/narration.txt` | 33-sentence Chinese narration script |
| `video-productions/handoff/11-06/narration-source.vtt` | Unshifted source VTT, 33 measured cues |
| `video-productions/handoff/11-06/narration.vtt` | VTT shifted by the 3.2 s title prefix, 33 cues |
| `video-productions/handoff/11-06/narration.ass` | 33 burned-caption events |
| `video-productions/handoff/11-06/timeline.json` | Measured act boundaries |
| `video-productions/handoff/11-06/demo-output.txt` | Course demo evidence |
| `video-productions/handoff/11-06/cover.png` | 1920×1080 frame-zero cover |
| `video-productions/handoff/11-06/xiaohongshu-cover.png` | 1080×1440 Xiaohongshu cover |
| `video-productions/handoff/11-06/contact-sheet.png` | 14-frame master contact sheet |
| `video-productions/handoff/11-06/subtitle-contact.png` | 12-frame captioned contact sheet |
| `video-productions/handoff/11-06/mobile-*.png` | 608×1080 center-crop checks for cover, ranking, CTA, fine-tuning, and TF-IDF beats |

Rendered media, generated `.hyperframes/` artifacts, and `assets/voice.wav` are
ignored by git. Source compositions, the script, timing, QC images, tests, and
verification records are intended for the repository.

### Delivery hashes

- Master SHA-256: `49b1b83037f28585bc6ef95508aaced45f9620fbcbf61879391884329e325438`
- Captioned SHA-256: `90316dae8f2d1d325e085553ea63109ad78fbeb3db708c043207ea2bd19d2471`
- Frame-zero cover SHA-256: `4062d2efe2b62a8d8ae491b7a5141ce21619f26c5a48909934efe4141dd5996e`
- Master contact sheet SHA-256: `b7d94ff7517de3f621b553462a9c62ca01dfe73871aa61044d1a1d39feb7ca2a`
- Captioned contact sheet SHA-256: `69cc58760eaa4c6b4ca1c62d812f2adf388f6f00272ab562301db7199864742b`
- Xiaohongshu cover SHA-256: `5433c12c232a896fef567d4d6189880cb3063868f96bc9d00d0952c050a0e0f2`

## 3. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero. Applying another 3.2-second audio
delay would move first speech to approximately 6.5 seconds.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0–3.2 | — | Title | Frame-zero question hook, course title, episode title |
| 3.3–44.906 | 0–41.606 | Act 1 | Enterprise refund question, model boundary, RAG flow, document refresh |
| 44.906–78.167 | 0–33.261 | Act 2 | Documents, chunks, overlap, TF-IDF, stored vectors and sources |
| 78.167–138.004 | 0–59.837 | Act 3 | Cosine similarity, HNSW boundary, Top-k, grounded prompt, abstention, sources, generator failure |
| 138.004–179.6 | 0–41.596 | Act 4 | Two-layer evaluation, RAG vs fine-tuning, full pipeline, comment CTA |

The authored duration is exactly 179.6 seconds, matching the 5,388-frame render at
30 fps. The first caption starts at 3.300 seconds; the last caption ends at
179.558 seconds.

## 4. Factual boundary

The course demo is a normalized TF-IDF teaching baseline, not a neural semantic
embedding model. The episode labels this explicitly and uses the measured values:

- 5 Acme documents.
- Chunk size 50 words, overlap 10 words, 15 chunks.
- Vocabulary and vector dimension: 270.
- Enterprise refund Top 3: `refund-policy.md` 0.3419, `refund-policy.md` 0.2919,
  `product-overview.md` 0.1648.
- The simple teaching generator returns only `Acme Corp Refund Policy`; it does
  not answer the 60-day policy question.
- The grounded prompt is 938 characters in the demo output.

The episode distinguishes retrieval success from generation correctness. It does
not claim that RAG eliminates hallucination. It teaches source traceability and
abstention when the retrieved context does not contain the answer.

## 5. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio clip.
- Every composition registers one paused GSAP timeline under its composition ID.
- The hook is visible on frame zero and fits the 608 px mobile-safe center column.
- The first act separates offline indexing from online querying and shows the
  document-refresh path without implying model-weight changes.
- Act 2 stores `vector`, `text`, and `source`; the conclusion separates retrieval,
  answering, and verification responsibilities.
- Act 3 uses the real measured ranking, explicitly marks the third result as
  noise, and shows both grounded abstention and the simple generator failure.
- Act 4 evaluates retrieval with Precision/Recall and generation with
  Faithfulness/Relevance before comparing RAG with fine-tuning.
- The final CTA is specific and low-friction: choose retrieval, context, or
  generation as the stage where an AI most often answers incorrectly.
- `video-productions/tools/test_openmotion_1106.py` contains 11 contract tests.
- Captions use 656 px horizontal margins for a 608 px safe width. The burner
  wraps long lines manually and prevents closing punctuation from starting a line.
- The caption lead guard rejects an already shifted VTT when `--offset 3.2` is
  applied again. The final delivery uses `narration-source.vtt`, not the shifted
  `narration.vtt`.

## 6. Verification

Fresh verification on 2026-11-29 produced:

- H.264 `yuv420p` + AAC stereo, 1920×1080, 30/1 fps, 48 kHz.
- 179.600 seconds and 5,388 decoded video frames for both MP4 files.
- No embedded subtitle stream; 33 burned caption events.
- Full decode and start/middle/end seeks pass for both files with zero stderr.
- Master/captioned audio correlation: 0.9999769896748789.
- First speech: 3.38725 seconds in the master and 3.387 seconds in the captioned file.
- Master: −17.0 LUFS, −1.25 dBTP, 2.1 LU LRA.
- Captioned delivery: −19.75 LUFS, −3.48 dBTP, 2.0 LU LRA.
- Episode contract tests: 11/11 pass.
- Subtitle regression tests: 32/32 pass.
- Contact-sheet regression tests: 4/4 pass.
- `git diff --check`: pass.
- HyperFrames final report: `ok=true`, `browserSkipped=false`, zero lint/runtime/
  layout/motion/contrast errors and warnings, 36/36 contrast checks, and
  36 non-blocking craft warnings.
- Master and captioned contact sheets match their exact extracted frames
  pixel-for-pixel: 14/14 and 12/12 tiles.

Render summary: `drawelement capture`, hardware GPU, 3 workers, 5,388 frames.
Render job: `79263ee7-4c52-444a-b2e5-a62f33e13039`.

Full-size samples, the 3:4 cover, and the mobile cover/ranking/CTA/fine-tuning/
TF-IDF crops were reviewed. The ranking filenames, scores, noise label, CTA,
long captions, and burned captions remain readable and separated in the inspected
mobile crops.

### Remaining warnings

- 36 non-blocking craft warnings: 26 `dead_stretch`, 5 `line_unread`, and 5
  `text_below_floor`. These concern motion density and small-text exposure, not
  correctness or the final gate.
- The CJK font uses the local system sans-serif fallback. Another machine may
  render CJK metrics differently unless a CJK font file is bundled.
- The simple generator failure is intentional teaching-baseline behavior, not a
  production model defect.
- Contact-sheet image viewers may cache large previews; the stored PNG pixels
  were verified directly against exact extracted frames.

## 7. Xiaohongshu packaging

- Use `xiaohongshu-cover.png` as the 3:4 cover; it is derived from the frame-zero
  hook rather than a generic title card.
- Keep the post title at or below 20 characters and lead with the
  retrieval-success/generation-failure contrast.
- Keep the final comment prompt in the video and repeat the same three choices
  in the post body.
- Use four broad tags and two specific tags, such as AI, large models,
  Transformer, deep learning, RAG, and vector retrieval.
- Publish one post at a time in the established 19:00–21:00 window.
- Wait at least 24 hours before judging retention; evaluate reach, cover click
  rate, and average watch time separately.

### Publication record

- Published on 2026-11-30 at 08:07 +08:00.
- Title: `检索对了，AI为什么还答错？` (13.1 platform units; below the 20-character limit).
- Body repeats the retrieval/context/generation comment prompt and includes six
  topic tags.
- Cover: platform default first frame, sourced directly from the authored
  frame-zero question hook.
- Verification: the publish URL contained `published=true`, and the title was
  present in the published-notes list.

## 8. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render.

```bash
npx hyperframes check video-productions/11-06_RAG --json --snapshots
npx hyperframes render video-productions/11-06_RAG --quality delivery \
  --output video-productions/output/11-06_OpenMotion_v1.mp4
```

Burn captions with an FFmpeg build that includes libass:

```bash
python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/11-06_OpenMotion_v1.mp4 \
  --audio video-productions/11-06_RAG/assets/voice.wav \
  --subtitles video-productions/handoff/11-06/narration-source.vtt \
  --output video-productions/output/11-06_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/11-06/narration.ass \
  --offset 3.2 \
  --ffmpeg /path/to/ffmpeg-with-libass \
  --ffprobe /path/to/ffprobe
```

`narration-source.vtt` is unshifted and requires `--offset 3.2`.
`narration.vtt` is already shifted and must not receive the offset again.

Run the regression tests:

```bash
python3 -m unittest discover -s video-productions/tools -p 'test_openmotion_1106.py' -v
python3 -m unittest discover -s video-productions/tools \
  -p 'test_burn_openmotion_subtitles.py' -v
python3 -m unittest discover -s video-productions/tools -p 'test_contact_sheet.py' -v
```

## 9. Review boundaries and next actions

- Full playback review: not done.
- Listening review: not done.
- Complete mobile-crop review: not done; frame-zero, ranking, CTA, fine-tuning,
  and TF-IDF spot checks passed.
- Before any revised publication, decide whether to address the 36 craft warnings,
  then perform a complete playback/listening pass and record a five-part review
  covering content, visual, motion, audio, and privacy.
- Keep publication separate from delivery and preserve the 20-character title limit.
