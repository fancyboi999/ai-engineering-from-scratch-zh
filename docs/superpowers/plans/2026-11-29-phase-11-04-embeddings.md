# Phase 11-04 Embeddings Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Produce a captioned 11-04 Embeddings episode with a reproducible OpenMotion-compatible source project and verified MP4.

**Architecture:** A standalone HyperFrames project mounts one title composition and four act compositions. A single Edge TTS WAV with a 3.2-second silent prefix drives narration; GSAP timelines provide seek-safe motion. The existing subtitle tool burns aligned captions and validates the final streams.

**Tech Stack:** HTML, CSS, SVG, GSAP, HyperFrames CLI, Edge TTS, FFmpeg, Python stdlib.

**Spec:** `docs/superpowers/specs/2026-11-29-phase-11-04-embeddings-design.md`

## Global Constraints

- 1920x1080, 30 fps, H.264 + AAC.
- Chinese narration: `zh-CN-XiaoxiaoNeural`, rate `+15%`.
- 3.2-second title prefix; four acts; white background; rounded cards; 4 px connectors.
- Burned-in captions: PingFang SC, 42 px, 100 px horizontal margins, 60 px bottom margin.
- Repository text stays English; video narration and on-screen teaching copy stay Chinese.
- Do not commit rendered media or generated audio.
- Do not commit unless the user explicitly asks.

## Review Focus

- The cost-query failure must not be presented as a neural-model failure; label it as the TF-IDF baseline.
- The synonym example must not imply the TF-IDF baseline understands synonyms; its measured cosine score is 0.0000.
- Cosine diagrams must show direction and include direct labels for same, orthogonal, and opposite cases.
- Long filenames and scores must remain readable at 1080p and in mobile crops.
- Every act boundary must derive from actual TTS timing, not estimated sentence duration.

---

### Task 1: Lock the script and factual evidence

**Files:**
- Create: `video-productions/handoff/11-04/narration.txt`
- Create: `video-productions/handoff/11-04/demo-output.txt`
- Modify: `docs/superpowers/plans/2026-11-29-phase-11-04-embeddings.md`

- [x] Run the TypeScript demo with `node --experimental-transform-types` and save its output.
- [x] Assert the expected values: 5 documents, 9 chunks, 153 dimensions, API top score 0.4314, cost top source `refund-policy.md`, cost top score 0.2488, synonym cosine 0.0000.
- [x] Write the 39-sentence Chinese narration script with four explicit act ranges.
- [x] Re-read the script against the design and mark factual claims that are illustrative rather than measured.

### Task 2: Generate narration and derive the timeline

**Files:**
- Create: `video-productions/output/11-04_narration.mp3`
- Create: `video-productions/output/11-04_narration.wav`
- Create: `video-productions/handoff/11-04/narration.vtt`
- Create: `video-productions/handoff/11-04/timeline.json`

**Interfaces:**
- Produces: `speech_duration`, `total_duration`, `acts[]` with `start`, `duration`, and sentence ranges.

- [x] Synthesize the complete script once with Edge TTS and request subtitle output.
- [x] Convert to 48 kHz stereo WAV and prepend exactly 3.2 seconds of silence.
- [x] Parse the generated subtitle cues and map narration sentence ranges to actual cue times.
- [x] Set act starts to 3.2 seconds plus the measured first-cue time of each act.
- [x] Validate that the WAV duration, root duration, and final cue end agree within 0.08 seconds.

### Task 3: Author the OpenMotion-compatible project

**Files:**
- Create: `video-productions/11-04_Embeddings/index.html`
- Create: `video-productions/11-04_Embeddings/hyperframes.json`
- Create: `video-productions/11-04_Embeddings/compositions/title.html`
- Create: `video-productions/11-04_Embeddings/compositions/act1.html`
- Create: `video-productions/11-04_Embeddings/compositions/act2.html`
- Create: `video-productions/11-04_Embeddings/compositions/act3.html`
- Create: `video-productions/11-04_Embeddings/compositions/act4.html`
- Create: `video-productions/11-04_Embeddings/assets/gsap.min.js`

**Interfaces:**
- Consumes: `timeline.json` act starts and durations.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`.

- [x] Copy the vendored GSAP runtime and create the standalone root with title, four act hosts, and one audio clip starting at zero.
- [x] Author the title with all text visible on frame zero and a 3.2-second duration.
- [x] Author Act 1 with query card, missed synonym cards, semantic cluster, and embedding definition.
- [x] Author Act 2 with embedder pipeline, cosine direction diagram, chunk/index/top-k flow, and HNSW trade-off card.
- [x] Author Act 3 with the measured 5/9/153 setup and the three ranked API results.
- [x] Author Act 4 with the measured cost-query miss, precision@k, recall, tuning loop, and CTA.
- [x] Use direct labels and text inks for data identity; reserve color for marks and status.
- [x] Run `npx hyperframes check --json` and resolve all errors.

### Task 4: Inspect motion and render a review master

**Files:**
- Create: `video-productions/output/11-04_OpenMotion_v1.mp4`
- Create: `video-productions/handoff/11-04/contact-sheet.png`

- [x] Capture midpoint snapshots for the title and all four acts.
- [x] Inspect each snapshot for clipping, overlap, unreadable labels, and missing mounts.
- [x] Render the full project at 1920x1080, 30 fps, with audio.
- [x] Read the render summary and record capture path, GPU mode, and timings.
- [x] Extract a 12-frame contact sheet and inspect title, hook, each act, and CTA.

### Task 5: Burn captions and verify delivery

**Files:**
- Create: `video-productions/handoff/11-04/narration.ass`
- Create: `video-productions/handoff/11-04/subtitle-contact.png`
- Create: `video-productions/output/11-04_OpenMotion_subtitled.mp4`
- Create: `video-productions/handoff/11-04-verification.json`

- [x] Run `burn_openmotion_subtitles.py` with offset 3.2 and the libass-enabled FFmpeg.
- [x] Verify H.264 + AAC, 1920x1080, 30 fps, no subtitle stream, and matching stream durations.
- [x] Full-decode video and audio; count frames; test start/middle/end seeks.
- [x] Measure first speech, source-audio correlation, integrated loudness, true peak, and SHA-256.
- [x] Inspect subtitle contact sheet and full-size caption samples.
- [x] Record `full_playback_reviewed` and `listening_reviewed` honestly.

### Task 6: Update the series handoff

**Files:**
- Create: `video-productions/handoff/11-04-openmotion.md`
- Modify: `video-productions/handoff/11-series-openmotion-status.md`
- Modify: `video-productions/handoff/11-series-openmotion.md`

- [x] Record project identity, source path, timeline, delivery hash, verification evidence, and review boundaries.
- [x] Add 11-04 to the series status without claiming full playback or listening review.
- [x] Run the subtitle tool's 28 regression tests and `git diff --check`.
- [x] Report completed work, warnings, and unverified boundaries in Chinese.
