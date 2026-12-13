# 11-07 Advanced RAG — OpenMotion Handoff

Status: delivered locally on 2026-11-30 and published to Xiaohongshu on
2026-12-01 as `搜得准，为什么还答错？`; the title was verified in the
note-manager list. Full playback, listening review, and complete mobile-crop
review remain open.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 11-07 |
| Topic | Advanced RAG: hybrid retrieval, reranking, query rewriting, parent-child context |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/11-07_Advanced_RAG/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920x1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Lesson source | `phases/11-llm-engineering/07-advanced-rag/docs/zh.md` |
| Demo source | `phases/11-llm-engineering/07-advanced-rag/code/main.py` |
| Verification | `video-productions/handoff/11-07-verification.json` |
| Media measurements | `video-productions/handoff/11-07/media-verification.json` |

The episode uses the frame-zero question hook `搜得准，为什么还答错？`, a
dedicated 3:4 Xiaohongshu cover, a 608 px mobile-safe center column, measured
demo values, and a final comment prompt that asks viewers to choose the stage
where their RAG system most often fails.

## 2. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/11-07_OpenMotion_v1.mp4` | Review master, 223.533 s |
| `video-productions/output/11-07_OpenMotion_subtitled.mp4` | Captioned delivery, 223.533 s |
| `video-productions/handoff/11-07/narration.txt` | 39-line Chinese narration script (40 synthesized cues) |
| `video-productions/handoff/11-07/narration-source.vtt` | Unshifted source VTT, 40 measured cues |
| `video-productions/handoff/11-07/narration.vtt` | VTT shifted by the 3.2 s title prefix, 40 cues |
| `video-productions/handoff/11-07/narration.ass` | 40 burned-caption events |
| `video-productions/handoff/11-07/timeline.json` | Measured act boundaries and voice WAV SHA-256 |
| `video-productions/handoff/11-07/demo-output.txt` | Course demo evidence |
| `video-productions/handoff/11-07/cover.png` | 1920x1080 frame-zero cover |
| `video-productions/handoff/11-07/xiaohongshu-cover.png` | 1080x1440 Xiaohongshu cover |
| `video-productions/handoff/11-07/contact-sheet.png` | 14-frame master contact sheet |
| `video-productions/handoff/11-07/subtitle-contact.png` | 12-frame captioned contact sheet |
| `video-productions/handoff/11-07/mobile-*.png` | 608x1080 center-crop checks for hook, title card, ranking, formula, long caption, and CTA |

Rendered media, generated `.hyperframes/` artifacts, `.thumbnails/`,
`.waveform-cache/`, and `assets/voice.wav` are ignored by git. Source
compositions, the script, timing, QC images, tests, and verification records
are intended for the repository.

### Delivery hashes

- Master SHA-256: `8e977152aef5f29b74803049c9d2e507c04981bf974f4f96581c8b36719acbd9`
- Captioned SHA-256: `23d5bfb4fe3406919037e2ca4dc495bcaad3ffab2c4eed99a58e8b876feb0493`
- Frame-zero cover SHA-256: `70b7faa81bdd7b7153d8eb81eae03405a3769de04b5814a3613f3ce068d64a09`
- Xiaohongshu cover SHA-256: `fe0d5d7d09ddd8533a72f9f151195eb4f0e2448361a718e454be1f68c24f8ac4`
- Master contact sheet SHA-256: `804c766aaabcf276f6c8ea205a6425724407a55c4440a8a8c5a614b836772d15`
- Captioned contact sheet SHA-256: `568e34041e9c6e43f91a42ab00bd595d8537d9f743e5662294c148aa18a52047`
- Title-card mobile crop SHA-256: `9b34347eb5490d6952b5658b27bd4e50c22a234252de78ab153cd004e18fdb34`
- Voice WAV SHA-256: `9bad7cedce74461507406405e43f91a880efaee65be7b4b7c688f41ad53ee865`

## 3. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero. Applying another 3.2-second
audio delay would move first speech to approximately 6.5 seconds.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0-3.2 | - | Title | Frame-zero question hook, Top-1/Top-2 contrast, course title |
| 3.3-59.656 | 0-56.356 | Act 1 | Revenue query, TF-IDF and BM25 rankings, source-level HIT boundary, E-4021 course scenario |
| 59.656-108.906 | 0-49.25 | Act 2 | Vector and BM25 candidate pools, RRF formula with k = 60, fused top-5 |
| 108.906-165.645 | 0-56.739 | Act 3 | Production rerank pattern, local 10-candidate rerank, score separation, template HyDE |
| 165.645-223.520 | 0-57.875 | Act 4 | Parent-child chunking, evaluation definitions, faithfulness values, comment CTA |

The authored duration is 223.520 seconds; the rendered duration is 223.533
seconds (0.013 s drift, within the 0.08 s tolerance) and both files decode to
6,706 frames. The first caption starts at 3.300 seconds; the last caption ends
at 223.500 seconds.

## 4. Factual boundary

The course demo is a normalized TF-IDF teaching baseline, not a neural
semantic embedding model. It uses a word-overlap reranker with bigram matching,
not a cross-encoder, and template HyDE, not an LLM-generated hypothesis. The
episode labels all three boundaries on screen.

Measured values used on screen:

- Query `What was revenue last quarter?`.
- Vector top-1: `earnings`, score `0.3773`.
- BM25 top-1: `earnings`, score `4.9526`.
- Both retrievers rank the same chunk first: the tail of the Acme Corp Q3 2025
  Earnings Report. The chunk containing `Total revenue for Q3 2025 was $47.2M`
  ranks second with BM25 `3.5542` and vector `0.1609`; it is the beginning of
  the same Q3 2025 report. Q3 2024 appears in the top-1 chunk only as a
  year-over-year customer-count comparison (14,200 versus 11,800).
- Both retrievers therefore produce a source-level HIT while the top-ranked
  chunk lacks the complete answer. The episode states
  `source-level HIT ≠ 答案正确`.
- RRF top-1: `0.0328`; fused top-5: `0.0328, 0.0323, 0.0317, 0.0312, 0.0308`.
- RRF uses `k = 60`; the double-first-place score is
  `1/(60+1) + 1/(60+1) = 0.0328`.
- Rerank query `enterprise refund policy`; the local demo uses 10 candidates.
  The top-1 chunk is unchanged; its score rises from `0.0328` to `5.1639`,
  while the second and third scores are `1.6613` and `1.6587`. This is score
  separation, not a top-1 repair.
- HyDE query `How much money did the company make?`: direct top-1 `refund` at
  `0.3069`; HyDE top-1 `refund` at `0.3052`. HyDE does not improve this demo.
- Parent-child demo: 555 words, 6 parents of up to 100 words, 23 children of
  up to 25 words, 3.8 children per parent. The final parent and child are
  shorter.
- Faithfulness: grounded answer `1.00`; intentionally bad answer `0.67`; the
  unsupported claim is `$50 processing fee`.

The five-query comparison reports source-level HIT for vector, BM25, hybrid,
and rerank. This is a small teaching set, not evidence of universal
superiority. Recall@k and answer correctness are shown as evaluation
definitions, not local measurements. Only faithfulness has local demo values.

The E-4021 exact-code example is a course motivational scenario and is labeled
on screen as not an output of the local demo. The revenue query shown in Act 1
is the actual local demo query, so its rankings and scores are measured.

## 5. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio
  clip.
- Every composition registers one paused GSAP timeline under its composition
  ID.
- The hook is visible on frame zero and fits the 608 px mobile-safe center
  column.
- Act 1 separates source-level retrieval success from answer correctness and
  keeps the `source-level HIT ≠ 答案正确` label on screen.
- Act 2 shows the two candidate lists, the RRF formula, the 0.0328 example
  calculation, and the fused top-5. It states that both lists agree, so fusion
  does not change the rank order in this demo.
- Act 3 shows `Top 50 候选 -> cross-encoder -> Top 5` as a production pattern,
  explicitly not this demo's candidate count. The local 10-candidate rerank is
  presented as score separation, not a top-1 repair. HyDE is presented as a
  bridge that does not improve this template demo.
- Act 4 shows parent-child chunking, the three evaluation definitions, the
  `1.00` and `0.67` faithfulness values, and the unsupported `$50 processing
  fee` claim. The final CTA is three lines and ends with `评论区选一个。`.
- Primary content stays inside `x=656..1264`; captions use 656 px horizontal
  margins for a 608 px safe width.
- The title-card course title uses 48 px with `max-width: 608px`. The fresh
  HyperFrames bbox is x=668.25, width=583.5, right=1251.75, inside the
  608 px mobile-safe column.
- `video-productions/tools/test_openmotion_1107.py` contains 16 contract tests,
  including the Q3 2025 earnings-tail label, the title-card max width and
  font-size bound, and measured beat alignment against `timeline.json`.
- The composition applies `data-volume="0.8"` so the master stays below
  -1 dBTP. The caption burner receives a derived 0.8-gain copy of
  `assets/voice.wav`, so the captioned delivery matches the master audio level.
  The timeline SHA remains the unmodified TTS-derived WAV.

## 6. Verification

Fresh verification on 2026-11-30 produced:

- H.264 `yuv420p` + AAC stereo, 1920x1080, 30/1 fps, 48 kHz.
- 223.533 seconds and 6,706 decoded video frames for both MP4 files.
- No embedded subtitle stream; 40 burned caption events.
- Full decode and start/middle/end seeks pass for both files with zero stderr.
- Master/captioned audio correlation: 0.9999891558597532.
- Master/source-WAV correlation: 0.9999875864729584.
- First speech: 3.360 seconds in both files.
- Master and captioned: -18.6 LUFS, -2.4 dBTP, 2.0 LU LRA.
- Episode contract tests: 16/16 pass.
- Subtitle regression tests: 32/32 pass.
- Contact-sheet regression tests: 4/4 pass.
- `git diff --check`: pass.
- Authored whitespace/final-newline scan: pass for 17 text files.
- HyperFrames final report: `ok=true`, `browserSkipped=false`, zero lint,
  runtime, layout, contrast, and craft errors, 43/43 contrast checks, and 34
  non-blocking craft warnings. Motion analysis is disabled in this CLI
  (`motion.enabled=false`, `samples=0`); its zero counts are not evidence that
  motion was checked.
- Master and captioned contact sheets match their exact extracted frames
  pixel-for-pixel: 14/14 and 12/12 tiles.

Render summary: `drawelement` capture, hardware GPU, 3 workers, 6,706 frames,
41.1 s. Render job: `0418e859-3cc9-42bb-8466-127a5532954b`.

Contract-test evidence: the original RED run, before the project or narration
existed, failed with 18 assertion failures and 9 `FileNotFoundError` errors
across 13 tests. The review fix pass added two assertions and captured a second
RED run with 4 failures: `test_top1_chunk_is_labeled_as_q3_2025_tail` failed on
the act 1 label, act 2 label, and missing Q3 2024 comparison line, and
`test_course_title_fits_mobile_safe_column` failed on the missing max width.
After correcting the labels, narration, title metrics, and measured timeline,
all 16 tests passed.

### Remaining warnings

- 34 non-blocking craft warnings: 24 `dead_stretch`, 5 `line_unread`, and 5
  `text_below_floor`. These concern motion density and small-label exposure,
  not correctness or the final gate.
- Motion analysis is disabled in the HyperFrames 0.9.106 check report
  (`motion.enabled=false`, `samples=0`). The zero motion counts are not
  evidence that motion was checked.
- One caption at approximately 190 s wraps to seven lines. It remains inside
  the 608 px column and begins below the evaluation card, but it is the
  tallest caption in the episode.
- The CJK font uses the local system sans-serif fallback. Another machine may
  render CJK metrics differently unless a CJK font file is bundled.
- HyperFrames 0.9.106 reports that 0.10.2 is available and that installed
  HyperFrames skills are out of date. This task did not upgrade the toolchain.
- The five-query comparison is a small teaching set. Source-level HIT does not
  prove the top chunk contains the complete answer.
- Contact-sheet image viewers may cache large previews; the stored PNG pixels
  were verified directly against exact extracted frames.
- The render job ID and elapsed time come from CLI output; HyperFrames does not
  persist them in the project artifacts.

## 7. Xiaohongshu packaging

- The 3:4 `xiaohongshu-cover.png` is in scope because it derives from the
  approved frame-zero hook.
- Published to Xiaohongshu on 2026-12-01 at 06:37 +08:00 with the title
  `搜得准，为什么还答错？` (11.0 title units) and a 409-character body that
  repeats the final comment prompt.
- The published post used the platform's default first-frame cover, which is
  the authored frame-zero hook.
- The publish flow reached its success page and the title was verified in the
  note-manager list. The new flow did not expose a `published=true` URL.
- 11-08 was published immediately after 11-07 at the user's explicit request,
  outside the usual one-post-per-evening cadence. Retention should still be
  judged no earlier than 24 hours after publication.

## 8. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render.

```bash
$HOME/.local/bin/edge-tts \
  --file video-productions/handoff/11-07/narration.txt \
  --voice zh-CN-XiaoxiaoNeural --rate=+15% \
  --write-media /tmp/speech.mp3 \
  --write-subtitles video-productions/handoff/11-07/narration-source.vtt

/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg \
  -y -i /tmp/speech.mp3 \
  -af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" \
  -ar 48000 -ac 2 video-productions/11-07_Advanced_RAG/assets/voice.wav

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  check video-productions/11-07_Advanced_RAG --json --snapshots

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  render video-productions/11-07_Advanced_RAG --quality delivery \
  --fps 30 --resolution landscape \
  --output video-productions/output/11-07_OpenMotion_v1.mp4
```

Burn captions with an FFmpeg build that includes libass. The derived audio copy
matches the composition's 0.8 gain:

```bash
FF=/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg
"$FF" -y -i video-productions/11-07_Advanced_RAG/assets/voice.wav \
  -af "volume=0.8" -ar 48000 -ac 2 /tmp/voice-0.8.wav

python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/11-07_OpenMotion_v1.mp4 \
  --audio /tmp/voice-0.8.wav \
  --subtitles video-productions/handoff/11-07/narration-source.vtt \
  --output video-productions/output/11-07_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/11-07/narration.ass \
  --offset 3.2 \
  --ffmpeg "$FF" \
  --ffprobe /opt/homebrew/bin/ffprobe
```

`narration-source.vtt` is unshifted and requires `--offset 3.2`.
`narration.vtt` is created separately by adding 3.2 seconds to each cue with a
Python stdlib timestamp shift; it is already shifted and must not receive the
offset again.

Generate the review images from the rendered files:

```bash
OUT=video-productions/handoff/11-07
"$FF" -y -ss 0 -i video-productions/output/11-07_OpenMotion_v1.mp4 \
  -frames:v 1 -update 1 "$OUT/cover.png"
"$FF" -y -i "$OUT/cover.png" -vf "crop=810:1080:555:0,scale=1080:1440" \
  -frames:v 1 -update 1 "$OUT/xiaohongshu-cover.png"

python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/11-07_OpenMotion_v1.mp4 \
  --output "$OUT/contact-sheet.png" --columns 4 --ffmpeg "$FF" \
  --times "0,12,30,50,70,85,112,125,140,158,175,195,212,220"
python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/11-07_OpenMotion_subtitled.mp4 \
  --output "$OUT/subtitle-contact.png" --columns 4 --ffmpeg "$FF" \
  --times "0,10,25,45,62,85,110,130,150,175,200,218"

for spec in "0 mobile-hook" "2.1 mobile-title" "30 mobile-ranking" "85 mobile-formula"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/11-07_OpenMotion_v1.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
for spec in "190 mobile-long-caption" "220 mobile-cta"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/11-07_OpenMotion_subtitled.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
```

Run the regression tests:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1107.py -v
python3 -m unittest discover -s video-productions/tools \
  -p 'test_burn_openmotion_subtitles.py' -v
python3 -m unittest discover -s video-productions/tools \
  -p 'test_contact_sheet.py' -v
```

## 9. Review boundaries and next actions

- Delivery status: source, captioned MP4, automated verification, and handoff
  records exist in the working tree. The episode is delivered and published,
  but not committed, pushed, or included in a pull request.
- Full playback review: not done.
- Listening review: not done.
- Complete mobile-crop review: not done; frame-zero, ranking, formula,
  long-caption, and CTA spot checks passed.
- Before any revised publication, decide whether to address the 34 craft
  warnings, perform a complete playback and listening pass, and record a
  five-part review covering content, visual, motion, audio, and privacy.
- Keep any revised title within the 20-character limit.
