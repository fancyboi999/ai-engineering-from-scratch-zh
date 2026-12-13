# Phase 11-07 and 11-08 OpenMotion Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce delivery-complete OpenMotion episodes for 11-07 Advanced RAG and 11-08 LoRA/QLoRA, with reproducible source projects, captioned MP4s, automated verification, and series handoff records.

**Architecture:** Each episode is a standalone HyperFrames project with one title composition, four act compositions, and one continuous Edge TTS WAV. The existing subtitle burner and contact-sheet tool produce the captioned delivery and review images. Episode-specific contract tests pin the measured timeline, factual boundaries, mobile-safe geometry, and comment CTA.

**Tech Stack:** HTML, CSS, SVG, GSAP, HyperFrames CLI 0.9.106, Edge TTS 7.3.1, FFmpeg with libass, Python stdlib, unittest.

**Spec:** `docs/superpowers/specs/2026-11-30-phase-11-07-08-openmotion-design.md`

## Global Constraints

- Work in the current workspace. Do not create a worktree, switch branches, commit, push, or open a PR.
- Do not modify the existing 11-01 through 11-06 episode sources.
- 1920x1080, 30 fps, H.264 + AAC; four acts after a 3.2-second title prefix.
- Chinese narration: `zh-CN-XiaoxiaoNeural`, rate `+15%`, one Edge TTS synthesis per episode.
- Primary content stays inside `x=656..1264`; captions use 656 px horizontal margins and 60 px bottom margin.
- Repository source, tests, comments, and documentation stay in English; narration and on-screen teaching copy stay in Chinese.
- Use the cached HyperFrames CLI at `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs` (0.9.106).
- Use the libass-enabled FFmpeg at `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg` and `/opt/homebrew/bin/ffprobe`.
- Do not install PyTorch. For 11-08, use stdlib arithmetic and the lesson's labeled memory table; do not invent training losses or timings.
- Rendered MP4, WAV, `.hyperframes/`, `.thumbnails/`, `.waveform-cache/`, and other build artifacts remain ignored.
- `complete` means local delivery-complete, not committed, published, or human-reviewed.

## Review Focus

- 11-07 must not turn source-level HIT into answer correctness or claim the local reranker/HyDE demo improved top-1 when it did not.
- 11-07 must label TF-IDF, word-overlap reranking, template HyDE, and the five-query comparison as teaching baselines.
- 11-08 must keep the 0.78% single-layer example separate from the small demo's approximately 3.5% trainable share and from whole-model claims.
- 11-08 must distinguish production NF4/QLoRA from the lesson code's symmetric blockwise INT4 simulation.
- Both episodes must derive act timing from the actual TTS cues and keep long formulas, filenames, scores, and CTA text readable in mobile crops.

---

### Task 1: Deliver 11-07 Advanced RAG

**Files:**
- Create: `video-productions/11-07_Advanced_RAG/index.html`
- Create: `video-productions/11-07_Advanced_RAG/hyperframes.json`
- Create: `video-productions/11-07_Advanced_RAG/compositions/title.html`
- Create: `video-productions/11-07_Advanced_RAG/compositions/act1.html`
- Create: `video-productions/11-07_Advanced_RAG/compositions/act2.html`
- Create: `video-productions/11-07_Advanced_RAG/compositions/act3.html`
- Create: `video-productions/11-07_Advanced_RAG/compositions/act4.html`
- Create: `video-productions/11-07_Advanced_RAG/assets/gsap.min.js`
- Create: `video-productions/handoff/11-07/narration.txt`
- Create: `video-productions/handoff/11-07/narration-source.vtt`
- Create: `video-productions/handoff/11-07/narration.vtt`
- Create: `video-productions/handoff/11-07/narration.ass`
- Create: `video-productions/handoff/11-07/timeline.json`
- Create: `video-productions/handoff/11-07/demo-output.txt`
- Create: `video-productions/handoff/11-07/cover.png`
- Create: `video-productions/handoff/11-07/xiaohongshu-cover.png`
- Create: `video-productions/handoff/11-07/contact-sheet.png`
- Create: `video-productions/handoff/11-07/subtitle-contact.png`
- Create: `video-productions/handoff/11-07/mobile-*.png`
- Create: `video-productions/handoff/11-07/media-verification.json`
- Create: `video-productions/output/11-07_OpenMotion_v1.mp4`
- Create: `video-productions/output/11-07_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1107.py`
- Create: `video-productions/handoff/11-07-verification.json`
- Create: `video-productions/handoff/11-07-openmotion.md`

**Interfaces:**
- Consumes: the 11-06 project structure, shared subtitle burner, contact-sheet tool, and the 11-07 lesson/demo.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/07-advanced-rag/code/main.py` and save the full output to `video-productions/handoff/11-07/demo-output.txt`. Assert these values: BM25 `4.9526`, vector `0.3773`, RRF `0.0328`, rerank `5.1639`, HyDE direct/HyDE top-1 `0.3069/0.3052`, parent-child `555/6/23/3.8`, faithfulness `1.00/0.67`, and the unsupported `$50 processing fee` claim.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34–40 sentence narration with four explicit act ranges. Use the frame-zero hook `搜得准，为什么还答错？` and the final prompt `你的 RAG 最常卡在哪：检索、重排，还是生成？评论区选一个。` Mark the revenue/E-4021 examples as course motivational scenarios, the rerank result as score separation rather than top-1 repair, HyDE as not improving this demo, and Recall@k/answer correctness as definitions rather than local measurements.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Run Edge TTS 7.3.1 once with `--file`, `--voice zh-CN-XiaoxiaoNeural`, `--rate=+15%`, `--write-media`, and `--write-subtitles`. Convert to 48 kHz stereo WAV with exactly 3.2 seconds of prepended silence. Save the WAV under the ignored project `assets/voice.wav`. Set act starts to `3.2 + first_cue_start`, record cue ranges and WAV SHA-256 in `timeline.json`, and require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Reuse the 11-06 standalone structure and local GSAP runtime. Author the title and four acts with the spec's argument: top-k failure, hybrid/RRF, rerank/HyDE, parent-child/evaluation. Keep primary content inside `x=656..1264`, use direct labels, and include the required baseline labels verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1107.py` before running the project checks. Assert root mounting, timeline/duration equality, unique assembled IDs, no remote assets, frame-zero hook and mobile geometry, required demo facts and boundary labels, CTA text and safe geometry, and ignored `.hyperframes/`, `.thumbnails/`, and `.waveform-cache/` directories. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Capture and inspect title/act midpoints for clipping, overlap, unreadable text, missing mounts, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-07_OpenMotion_v1.mp4` at 1920x1080, 30 fps, with audio. Record capture mode, GPU mode, worker count, frame count, and render summary. Generate `cover.png`, `xiaohongshu-cover.png`, a 12–14 frame `contact-sheet.png`, and mobile crops for the hook, rankings/formula, long caption, and CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Create shifted `narration.vtt` with a Python stdlib timestamp shift of `+3.2` seconds. Run `burn_openmotion_subtitles.py` with `narration-source.vtt`, `--offset 3.2`, the cached libass FFmpeg, and `/opt/homebrew/bin/ffprobe` to generate `narration.ass` and `11-07_OpenMotion_subtitled.mp4`. Generate `subtitle-contact.png` separately with `contact_sheet.py` from the captioned MP4. Verify H.264/AAC, 1920x1080, 30 fps, matching durations, no subtitle stream, full decode, start/middle/end seeks, frame count, first speech, audio correlation, loudness, true peak, and SHA-256. Save machine-readable results to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-07-verification.json` and `11-07-openmotion.md` in English. Set `review_boundaries.published: false`, `full_playback_reviewed: false`, `listening_reviewed: false`, and `mobile_crop_reviewed: false` unless a human actually performed those reviews. Record all warnings, tool versions, hashes, and the exact boundary that the episode is delivered but not published.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1107.py -v`, the shared subtitle suite, the contact-sheet suite, and `git diff --check`. Require all tests to pass and no whitespace errors. Do not commit.

### Task 2: Deliver 11-08 LoRA and QLoRA

**Files:**
- Create: `video-productions/11-08_Fine_Tuning_LoRA/index.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/hyperframes.json`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/compositions/title.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/compositions/act1.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/compositions/act2.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/compositions/act3.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/compositions/act4.html`
- Create: `video-productions/11-08_Fine_Tuning_LoRA/assets/gsap.min.js`
- Create: `video-productions/handoff/11-08/narration.txt`
- Create: `video-productions/handoff/11-08/narration-source.vtt`
- Create: `video-productions/handoff/11-08/narration.vtt`
- Create: `video-productions/handoff/11-08/narration.ass`
- Create: `video-productions/handoff/11-08/timeline.json`
- Create: `video-productions/handoff/11-08/calculation.txt`
- Create: `video-productions/handoff/11-08/cover.png`
- Create: `video-productions/handoff/11-08/xiaohongshu-cover.png`
- Create: `video-productions/handoff/11-08/contact-sheet.png`
- Create: `video-productions/handoff/11-08/subtitle-contact.png`
- Create: `video-productions/handoff/11-08/mobile-*.png`
- Create: `video-productions/handoff/11-08/media-verification.json`
- Create: `video-productions/output/11-08_OpenMotion_v1.mp4`
- Create: `video-productions/output/11-08_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1108.py`
- Create: `video-productions/handoff/11-08-verification.json`
- Create: `video-productions/handoff/11-08-openmotion.md`

**Interfaces:**
- Consumes: the 11-06 project structure, shared subtitle burner, contact-sheet tool, the 11-08 lesson/code, and Task 1's verified workflow.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture the arithmetic evidence without PyTorch**

Create `calculation.txt` using Python stdlib only. Assert `4096*4096 = 16,777,216`, rank-16 LoRA parameters `131,072`, single-layer share `0.78125%`, demo base parameters `399,370`, demo LoRA parameters `14,336`, original-base share `3.5896537045847206%`, and post-injection trainable share `3.465%` (rounded). Record that `python3 phases/11-llm-engineering/08-fine-tuning-lora/code/lora.py` was attempted or checked and could not run because `torch` is not installed. Do not install PyTorch or invent loss/timing output.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34–40 sentence narration with four explicit act ranges. Use the frame-zero hook `只训这一层的 0.78%，模型凭什么学会？` and the final prompt `你更想先试：Prompt、RAG，还是 LoRA？评论区选一个。` Use the code's A/B matrix convention, label 56/18/6 GB as course examples, and distinguish production NF4 from the lesson's symmetric blockwise INT4 simulation.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Run Edge TTS 7.3.1 once with the same approved command pattern as Task 1. Convert to 48 kHz stereo WAV with exactly 3.2 seconds of prepended silence. Save the WAV under the ignored project `assets/voice.wav`. Set act starts to `3.2 + first_cue_start`, record cue ranges and WAV SHA-256 in `timeline.json`, and require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Reuse the 11-06 standalone structure and local GSAP runtime. Author the title and four acts with the spec's argument: full fine-tuning cost, LoRA mechanics, QLoRA, and deployment decisions. Keep formulas and long labels inside `x=656..1264`, use direct labels, and include all required boundary labels verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1108.py` before running the project checks. Assert root mounting, timeline/duration equality, unique assembled IDs, no remote assets, frame-zero hook and mobile geometry, exact parameter arithmetic and boundary labels, separate-adapter/merge content, CTA text and safe geometry, and ignored generated directories. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Capture and inspect title/act midpoints for formula clipping, unreadable small text, missing mounts, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-08_OpenMotion_v1.mp4` at 1920x1080, 30 fps, with audio. Record capture mode, GPU mode, worker count, frame count, and render summary. Generate `cover.png`, `xiaohongshu-cover.png`, a 12–14 frame `contact-sheet.png`, and mobile crops for the hook, LoRA formula, QLoRA memory comparison, long caption, and CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Create shifted `narration.vtt` with a Python stdlib timestamp shift of `+3.2` seconds. Run `burn_openmotion_subtitles.py` with `narration-source.vtt`, `--offset 3.2`, the cached libass FFmpeg, and `/opt/homebrew/bin/ffprobe` to generate `narration.ass` and `11-08_OpenMotion_subtitled.mp4`. Generate `subtitle-contact.png` separately with `contact_sheet.py` from the captioned MP4. Verify H.264/AAC, 1920x1080, 30 fps, matching durations, no subtitle stream, full decode, start/middle/end seeks, frame count, first speech, audio correlation, loudness, true peak, and SHA-256. Save machine-readable results to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-08-verification.json` and `11-08-openmotion.md` in English. Set `review_boundaries.published: false`, `full_playback_reviewed: false`, `listening_reviewed: false`, and `mobile_crop_reviewed: false` unless a human actually performed those reviews. Record the missing PyTorch dependency, arithmetic evidence, course-table boundary, all warnings, tool versions, hashes, and the exact boundary that the episode is delivered but not published.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1108.py -v`, the shared subtitle suite, the contact-sheet suite, and `git diff --check`. Require all tests to pass and no whitespace errors. Do not commit.

### Task 3: Integrate both episodes into the series handoff

**Files:**
- Modify: `video-productions/handoff/11-series-openmotion-status.md`
- Modify: `video-productions/handoff/11-series-openmotion.md`

**Interfaces:**
- Consumes: Task 1 and Task 2 verification JSON and handoff documents.
- Produces: an eight-episode series status with 11-07/11-08 marked `Delivered; not published (separate request)`.

- [ ] **Step 1: Add 11-07 and 11-08 to the current delivery table**

Add source export, captioned delivery, duration, caption cue count, and the exact status `Delivered; not published (separate request)` for both episodes. Preserve all existing 11-01 through 11-06 rows and publication facts.

- [ ] **Step 2: Update the overview and remaining work**

Change the series overview from six to eight episodes. Add the new project paths, durations, caption counts, and export job identifiers. Keep full playback, listening review, and complete mobile-crop review open. Do not claim publication or human review.

- [ ] **Step 3: Add verification summaries and factual boundaries**

Summarize each episode's contract tests, HyperFrames result, frame count, caption count, loudness, true peak, hashes, and remaining warnings. Add the 11-07 baseline/HIT boundaries and the 11-08 parameter/NF4 boundaries.

- [ ] **Step 4: Run final consistency checks**

Parse both verification JSON files, confirm `published: false`, confirm all referenced files exist, confirm the series tables contain both episodes, and run `git diff --check`. Do not commit, push, or publish.
