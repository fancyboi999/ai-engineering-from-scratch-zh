# 11-08 LoRA and QLoRA — OpenMotion Handoff

Status: delivered locally on 2026-11-30 and published to Xiaohongshu on
2026-12-01 as `只训 0.78%，LoRA 凭什么学会？`; the title was verified in the
note-manager list, where the note was marked under review at verification
time. Full playback, listening review, and complete mobile-crop review remain
open.

## 1. Project identity

| Field | Value |
|---|---|
| Episode | 11-08 |
| Topic | LoRA and QLoRA: low-rank adapters, 4-bit quantized fine-tuning, and the fine-tuning decision |
| Project type | Standalone HyperFrames project using the established OpenMotion title + four-act language |
| Source project | `video-productions/11-08_Fine_Tuning_LoRA/` |
| OpenMotion project ID | Not registered; this episode is a local standalone HyperFrames project |
| Canvas | 1920x1080, 30 fps |
| Narration | `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once |
| Lesson source | `phases/11-llm-engineering/08-fine-tuning-lora/docs/zh.md` |
| Demo source | `phases/11-llm-engineering/08-fine-tuning-lora/code/lora.py` |
| Verification | `video-productions/handoff/11-08-verification.json` |
| Media measurements | `video-productions/handoff/11-08/media-verification.json` |

The episode uses the frame-zero question hook
`只训这一层的 0.78%，模型凭什么学会？`, a dedicated 3:4 Xiaohongshu cover, a
608 px mobile-safe center column, stdlib arithmetic evidence, labeled course
memory examples, and a final comment prompt that asks viewers to choose
between Prompt, RAG, and LoRA.

## 2. Deliverables

| File | Purpose |
|---|---|
| `video-productions/output/11-08_OpenMotion_v1.mp4` | Review master, 193.133 s |
| `video-productions/output/11-08_OpenMotion_subtitled.mp4` | Captioned delivery, 193.133 s |
| `video-productions/handoff/11-08/narration.txt` | 40-line Chinese narration script |
| `video-productions/handoff/11-08/narration-source.vtt` | Unshifted source VTT, 41 measured cues |
| `video-productions/handoff/11-08/narration.vtt` | VTT shifted by the 3.2 s title prefix, 41 cues |
| `video-productions/handoff/11-08/narration.ass` | 41 burned-caption events |
| `video-productions/handoff/11-08/timeline.json` | Measured act boundaries and voice WAV SHA-256 |
| `video-productions/handoff/11-08/calculation.txt` | Stdlib arithmetic evidence and the missing-PyTorch note |
| `video-productions/handoff/11-08/cover.png` | 1920x1080 frame-zero cover |
| `video-productions/handoff/11-08/xiaohongshu-cover.png` | 1080x1440 Xiaohongshu cover |
| `video-productions/handoff/11-08/contact-sheet.png` | 14-frame master contact sheet |
| `video-productions/handoff/11-08/subtitle-contact.png` | 12-frame captioned contact sheet |
| `video-productions/handoff/11-08/mobile-*.png` | 608x1080 center-crop checks for hook, title, bill, formula, memory, long caption, and CTA |

Rendered media, generated `.hyperframes/` artifacts, `.thumbnails/`,
`.waveform-cache/`, and `assets/voice.wav` are ignored by git. Source
compositions, the script, timing, QC images, tests, and verification records
are intended for the repository.

### Delivery hashes

- Master SHA-256: `c8c6fa6b7d1d6b391337980ee5fdf0f510dab331101caf92f2c9194a8dfdc45d`
- Captioned SHA-256: `b72ae94c923571e218b81012edac01c68c3ef8edc0c94af6e136952c73067b3f`
- Frame-zero cover SHA-256: `c245ff328ac1e2e5800dc14cbfe24fd427473b8ed96d683911aa4c499546d553`
- Xiaohongshu cover SHA-256: `a68fe7c9523d112882132df4ee1ba72ce1b12db170012427ae060b9d8431db46`
- Master contact sheet SHA-256: `31bb0f5e7f4d2e3c7136a0afa2eb921115bb5cca426b80e96c8143c9fbef8836`
- Captioned contact sheet SHA-256: `eb75db9fb2b8d619f40d262835aa45e43480bb7e87d579d32aba6a6bc12975a2`
- Title-card mobile crop SHA-256: `481d90b243bf8ebf0208ecff41bfd289d4869240b182ebd48b62890dc8e7eed0`
- Bill-card mobile crop SHA-256: `7569a57ea74f481b071d3e2634039d9a4bc17f59a8146f0f5119a79b71bcafd8`
- Voice WAV SHA-256: `c98728b4b447df79262dd46d9089d8429029a726075ea4e90cc9921fedfc147e`

The master is 8,191,791 bytes; the captioned delivery is 7,706,566 bytes.

## 3. Timeline

The 3.2-second title prefix is silent. The source WAV already contains that
silence, so the root audio clip starts at zero. Applying another 3.2-second
audio delay would move first speech to approximately 6.5 seconds.

| Global | Local | Section | Main content |
|---|---|---|---|
| 0-3.2 | - | Title | Frame-zero question hook, 0.78% single-layer flow, course title |
| 3.3-45.939 | 0-42.639 | Act 1 | 4096x4096 parameter bill, corrected 7B bill card, catastrophic forgetting, LoRA idea |
| 45.939-117.232 | 0-71.293 | Act 2 | A/B shapes, forward path, zero-init, rank-16 arithmetic, 0.78% scope, alpha, small-demo share |
| 117.232-156.254 | 0-39.022 | Act 3 | QLoRA production stack, 7B 56/18/6 GB course table, lesson INT4 simulation boundary |
| 156.254-193.112 | 0-36.858 | Act 4 | Separate adapters vs merged weights, merge formula, Prompt/RAG/fine-tune order, comment CTA |

The authored duration is 193.112 seconds; the rendered duration is 193.133
seconds (0.021 s drift, within the 0.08 s tolerance) and both files decode to
5,794 frames. The first speech is measured at 3.370 seconds; the first caption
starts at 3.300 seconds and the last caption ends at 193.091 seconds.

## 4. Factual boundary

PyTorch is not installed in this environment. The lesson demo import was
attempted and failed with `ModuleNotFoundError: No module named 'torch'`.
Training did not execute. PyTorch was not installed for this task. The episode
therefore contains no local loss values, no training timings, and no training
output. The arithmetic is stdlib-only and recorded in `calculation.txt`:

- One `4096 x 4096` linear layer has `16,777,216` parameters.
- Rank-16 LoRA on that layer has `2 * 4096 * 16 = 131,072` parameters, or
  `131,072 / 16,777,216 = 0.78125%`.
- The course small-model demo base has `399,370` parameters.
- Rank-8 LoRA on layers `0` and `2` has `14,336` parameters. That is
  `3.5896537045847206%` of the original base.
- After injection the total is `413,706` parameters, and the trainable share is
  `3.465%` of the merged total. On screen the demo is `约 3.5%`.

The `0.78%` hook is explicitly scoped to one `4096x4096` layer at `r=16`. It is
not a whole-model ratio. The small demo uses `约 3.5%`, a different model and a
different scope.

The corrected Act 1 bill card is labeled `7B 全量微调 · 课程表`. It shows only
the two values traceable to the 7B course table row: `权重 14 GB` and
`训练内存约 56 GB`. The card notes that the table gives a total training-memory
value and does not split gradients or optimizer states. The lesson prose's 8B
component breakdown (16 GB weight, 16 GB gradients, 32 GB optimizer states) is
not used anywhere in the episode: no 8B value and no 16 GB / 32 GB component
chip appears on screen or in the narration. The `课程显存示例，不是本机实测`
label appears with the card.

The QLoRA memory comparison uses the same course table row for a 7B model:
approximately 56 GB for full fine-tuning, 18 GB for LoRA, and 6 GB for QLoRA.
The screen labels these as course examples, not local measurements.

The code convention is consistent throughout: `A` is `d_in x r`, `B` is
`r x d_out`, the forward path is `y = Wx + (alpha/r) * xAB`, and merging uses
`W' = W + (alpha/r) * (AB)^T`. `A` uses random Gaussian initialization and `B`
starts at zero, so the LoRA contribution begins at zero. With `alpha = 2r`, the
scale factor is 2. Some references transpose `A` and `B`; the episode states
that the shape convention differs while the low-rank decomposition is the same.

Production QLoRA uses 4-bit NF4, double quantization, and paged optimizers, with
adapters kept at higher precision. The lesson code's `quantize_to_nf4` is a
symmetric blockwise INT4 teaching simulation: it uses 64-weight blocks and
`absmax / 7` scaling, then immediately dequantizes back to fp32. It is not NF4
and does not use bitsandbytes. The screen states this boundary verbatim.

## 5. Engineering notes

- `index.html` mounts `title`, `act1`, `act2`, `act3`, `act4`, and one audio
  clip.
- Every composition registers one paused GSAP timeline under its composition
  ID.
- The hook is visible on frame zero and fits the 608 px mobile-safe center
  column. The first render wrapped `模型` across lines; the final hook uses
  46 px with `word-break: keep-all` and wraps after the comma instead.
- The title-card course title is 48 px with `max-width: 608px`. The fresh
  HyperFrames bbox is x=734.64, width=450.7, right=1185.34, inside the
  mobile-safe column. It does not repeat the 11-07 overflow defect.
- Act 1 shows the single-layer parameter matrix, the corrected 7B bill card,
  catastrophic forgetting, and the LoRA idea. The bill chips are 28 px and the
  measured chip-row extent is x=724..1196.
- Act 2 shows the A/B shapes, the forward formula, the zero-start rationale,
  `2 x 4096 x 16 = 131,072`, `0.78125%`, the single-layer scope label, the
  alpha convention, and the separate small-demo calculation.
- Act 3 shows the QLoRA production stack, the 7B 56/18/6 GB course table, and
  the lesson's symmetric INT4 simulation with its fp32 dequantization and
  NF4/bitsandbytes boundary.
- Act 4 shows separate adapters vs merged weights, `W' = W + (alpha/r) *
  (AB)^T`, the `先 Prompt / 再 RAG / 最后微调` order, and the three-line comment
  CTA.
- Primary content stays inside `x=656..1264`; captions use 656 px horizontal
  margins for a 608 px safe width.
- `video-productions/tools/test_openmotion_1108.py` contains 25 contract tests,
  including the bill-card 7B-only assertion, measured beat alignment, the
  missing-torch evidence, the 7B/8B separation, centered-text bounds, the CTA
  geometry, and the ignored-artifact rules.
- The composition applies `data-volume="0.8"`. The caption burner receives a
  derived 0.8-gain copy of `assets/voice.wav`, so the captioned delivery
  matches the master audio level. The timeline SHA remains the unmodified
  TTS-derived WAV.

## 6. Verification

Fresh verification on 2026-11-30 produced:

- H.264 `yuv420p` + AAC stereo, 1920x1080, 30/1 fps, 48 kHz.
- 193.133 seconds and 5,794 decoded video frames for both MP4 files.
- No embedded subtitle stream; 41 burned caption events.
- Full decode and start/middle/end seeks pass for both files with zero stderr.
- Master/captioned audio correlation: 0.9999888993426402.
- Master/source-WAV correlation: 0.9999889925950127.
- Captioned/source-WAV correlation: 0.9999866658380132.
- First speech: 3.370 seconds in both files.
- Master and captioned: -18.46 LUFS, -5.13 dBTP, 1.9 LU LRA.
- Episode contract tests: 25/25 pass.
- Subtitle regression tests: 32/32 pass.
- Contact-sheet regression tests: 4/4 pass.
- `git diff --check`: pass.
- Authored whitespace/final-newline scan: pass for 17 text files.
- HyperFrames final report: `ok=true`, `browserSkipped=false`, zero lint,
  runtime, and layout errors, 32/32 contrast checks, and 38 non-blocking craft
  warnings. Motion analysis is disabled in this CLI
  (`motion.enabled=false`, `samples=0`); its zero counts are not evidence that
  motion was checked.
- Master and captioned contact sheets match their exact extracted frames
  pixel-for-pixel: 14/14 and 12/12 tiles.
- The bill-card block is x=656..1264; the 28 px chip-row ink is x=724..1196.

Render summary: `drawelement` capture, hardware GPU, 3 workers, 5,794 frames,
40.6 s. Render job: `b076be28-d9e9-49d8-9b7d-2b2737b47c1d`.

HyperFrames check report:
`.hyperframes/artifacts/checks/600ed37b-8f9f-45a7-adda-497d4effffca.json`,
SHA-256 `7726d55fd6f53e255e5bac93dda0679ec77da0ddfe79b139a491024ef29ff2e0`.

Contract-test evidence: the original test file was written before the project
checks. The initial RED run failed with 30 failures and 18 errors across 24
tests; after correcting a local beat-test regex it produced 30 failures and 17
errors. The review fix added
`test_bill_card_uses_only_7b_table_values`, whose RED run produced 2 failures
and 1 error across 25 tests. The bill-card test failed at its first
required-value assertion because the old 8B component chips were still present;
the 28 px floor is checked later and was not reached in RED. The mobile-crop
test failed once for the missing `mobile-bill.png` file and errored once on the
missing verification record. After the fix the suite passes 25/25.

### Remaining warnings

- 38 non-blocking craft warnings: 26 `dead_stretch`, 7 `line_unread`, and 5
  `text_below_floor`. These concern motion density and small-label exposure,
  not correctness or the final gate.
- Motion analysis is disabled in the HyperFrames 0.9.106 check report
  (`motion.enabled=false`, `samples=0`). The zero motion counts are not
  evidence that motion was checked.
- PyTorch is unavailable. The demo import failed and training did not execute;
  no training output exists for this episode.
- The corrected bill card uses only the 7B table row values 14 GB and about
  56 GB. No 16 GB gradient or 32 GB optimizer-state chip appears; the 8B prose
  breakdown is not used anywhere.
- The 0.78% figure is a single-layer example; the small demo is about 3.5% of
  its own base. The episode keeps the two scopes on separate cards.
- One caption at about 147 s wraps to four lines. It remains inside the 608 px
  column and begins below the simulation card.
- The CJK font uses the local system sans-serif fallback. Another machine may
  render CJK metrics differently unless a CJK font file is bundled.
- libass could not open the reserved PingFangUI.ttc path and fell back to the
  system PingFang asset; caption spot checks render correctly.
- The measured true peak is -5.13 dBTP, leaving more headroom than the -1 dBTP
  ceiling. Loudness is -18.46 LUFS, inside the -20 to -14 LUFS target.
- HyperFrames 0.9.106 reports that 0.10.2 is available and that installed
  HyperFrames skills are out of date. This task did not upgrade the toolchain.
- Contact-sheet image viewers may cache large previews; the stored PNG pixels
  were verified directly against exact extracted frames.
- The render job ID and elapsed time come from CLI output; HyperFrames does not
  persist them in the project artifacts.

## 7. Xiaohongshu packaging

- The 3:4 `xiaohongshu-cover.png` is in scope because it derives from the
  approved frame-zero hook.
- Published to Xiaohongshu on 2026-12-01 at 06:42 +08:00 with the title
  `只训 0.78%，LoRA 凭什么学会？` (15.1 title units) and a 445-character body
  that repeats the final comment prompt.
- The published post used the platform's default first-frame cover, which is
  the authored frame-zero hook.
- The publish flow reached its success page and the title was verified in the
  note-manager list, where the note was marked under review at verification
  time. The new flow did not expose a `published=true` URL.
- 11-08 was published immediately after 11-07 at the user's explicit request,
  outside the usual one-post-per-evening cadence. Retention should still be
  judged no earlier than 24 hours after publication.

## 8. Reproduce

Run from the repository root. The ignored `assets/voice.wav` must exist before
render. The TTS command below is the one used; the conversion prepends exactly
3.2 seconds of silence.

```bash
$HOME/.local/bin/edge-tts \
  --file video-productions/handoff/11-08/narration.txt \
  --voice zh-CN-XiaoxiaoNeural --rate=+15% \
  --write-media /tmp/speech-1108.mp3 \
  --write-subtitles video-productions/handoff/11-08/narration-source.vtt

FF=/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg
"$FF" -y -i /tmp/speech-1108.mp3 \
  -af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" \
  -ar 48000 -ac 2 video-productions/11-08_Fine_Tuning_LoRA/assets/voice.wav

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  check video-productions/11-08_Fine_Tuning_LoRA --json --snapshots

node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs \
  render video-productions/11-08_Fine_Tuning_LoRA --quality delivery \
  --fps 30 --resolution landscape \
  --output video-productions/output/11-08_OpenMotion_v1.mp4
```

`narration.vtt` is produced by adding 3.2 seconds to each cue with a Python
stdlib timestamp shift. Burn captions with an FFmpeg build that includes
libass. The derived audio copy matches the composition's 0.8 gain:

```bash
"$FF" -y -i video-productions/11-08_Fine_Tuning_LoRA/assets/voice.wav \
  -af "volume=0.8" -ar 48000 -ac 2 /tmp/voice-0.8-1108.wav

python3 video-productions/tools/burn_openmotion_subtitles.py \
  --input video-productions/output/11-08_OpenMotion_v1.mp4 \
  --audio /tmp/voice-0.8-1108.wav \
  --subtitles video-productions/handoff/11-08/narration-source.vtt \
  --output video-productions/output/11-08_OpenMotion_subtitled.mp4 \
  --ass video-productions/handoff/11-08/narration.ass \
  --offset 3.2 \
  --ffmpeg "$FF" \
  --ffprobe /opt/homebrew/bin/ffprobe
```

`narration-source.vtt` is unshifted and requires `--offset 3.2`.
`narration.vtt` is already shifted and must not receive the offset again.

Generate the review images from the rendered files:

```bash
OUT=video-productions/handoff/11-08
"$FF" -y -ss 0 -i video-productions/output/11-08_OpenMotion_v1.mp4 \
  -frames:v 1 -update 1 "$OUT/cover.png"
"$FF" -y -i "$OUT/cover.png" -vf "crop=810:1080:555:0,scale=1080:1440" \
  -frames:v 1 -update 1 "$OUT/xiaohongshu-cover.png"

python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/11-08_OpenMotion_v1.mp4 \
  --output "$OUT/contact-sheet.png" --columns 4 --ffmpeg "$FF" \
  --times "0,2,16,23.5,40,52,72,112,122,146.5,152.5,166.5,178,189" --verify
python3 video-productions/tools/contact_sheet.py \
  --input video-productions/output/11-08_OpenMotion_subtitled.mp4 \
  --output "$OUT/subtitle-contact.png" --columns 4 --ffmpeg "$FF" \
  --times "0,10,25,45,60,80,100,120,140,155,170,188" --verify

for spec in "0 mobile-hook" "2.1 mobile-title" "23.5 mobile-bill" "53 mobile-lora-formula" "138.5 mobile-qlora-memory"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/11-08_OpenMotion_v1.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
for spec in "147 mobile-long-caption" "189 mobile-cta"; do
  t=${spec% *}; name=${spec#* }
  "$FF" -y -ss "$t" -i video-productions/output/11-08_OpenMotion_subtitled.mp4 \
    -vf "crop=608:1080:656:0" -frames:v 1 -update 1 "$OUT/$name.png"
done
```

Run the regression tests:

```bash
python3 -m unittest video-productions/tools/test_openmotion_1108.py -v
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
- Complete mobile-crop review: not done; frame-zero, title, bill, formula,
  QLoRA memory, long-caption, and CTA spot checks passed.
- Before any revised publication, decide whether to address the 38 craft
  warnings, perform a complete playback and listening pass, and record a
  five-part review covering content, visual, motion, audio, and privacy.
- Keep any revised title within the 20-character limit.
