# Phase 11-09 and 11-10 OpenMotion Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce delivery-complete OpenMotion episodes for 11-09 Function Calling and 11-10 Evaluation, then publish both to Xiaohongshu and record the verified publication.

**Architecture:** Each episode is a standalone HyperFrames project with one title composition, four act compositions, and one continuous Edge TTS WAV. Reuse the 11-08 project structure, the shared subtitle burner, the contact-sheet tool, and the episode contract-test pattern. A final integration task updates the series handoff; a controller-run publication task uploads the captioned MP4s and verifies both titles in the note-manager list.

**Tech Stack:** HTML, CSS, SVG, GSAP, HyperFrames CLI 0.9.106, Edge TTS 7.3.1, FFmpeg with libass, Python stdlib, unittest.

**Spec:** `docs/superpowers/specs/2026-12-01-phase-11-09-10-openmotion-design.md`

## Global Constraints

- Work in the current workspace. Do not create a worktree, switch branches, commit, push, or open a PR.
- Do not modify the existing 11-01 through 11-08 episode sources.
- 1920x1080, 30 fps, H.264 + AAC; four acts after a 3.2-second title prefix.
- Chinese narration: `zh-CN-XiaoxiaoNeural`, rate `+15%`, one Edge TTS synthesis per episode.
- Primary content stays inside `x=656..1264`; captions use 656 px horizontal margins and 60 px bottom margin.
- Repository source, tests, comments, and documentation stay in English; narration and on-screen teaching copy stay in Chinese.
- Use the cached HyperFrames CLI at `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs` (0.9.106).
- Use the libass-enabled FFmpeg at `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg` and `/opt/homebrew/bin/ffprobe`.
- Do not add provider SDKs or external LLM API calls. The demos are the local Python files named in the spec.
- Rendered MP4, WAV, `.hyperframes/`, `.thumbnails/`, `.waveform-cache/`, and other build artifacts remain ignored.
- `complete` for Tasks 1-3 means local delivery-complete. Publication happens only in Task 4 and must be verified, not assumed.

## Review Focus

- 11-09 must not present the rule-based `simulate_model_decision` as a real model, or the tool stubs as live services.
- 11-09 must state that the AST guard is a teaching filter, not a sandbox or an isolation boundary.
- 11-10 must keep the local heuristic judge separate from a real LLM-as-judge provider.
- 11-10 must not present the 8-case `SHIP` decision as a production recommendation, and must keep ROUGE-L as a lexical-overlap metric only.
- Both episodes must derive act timing from the actual TTS cues and keep formulas, scores, and CTA text readable in mobile crops.

---

### Task 1: Deliver 11-09 Function Calling

**Files:**
- Create: `video-productions/11-09_Function_Calling/index.html`
- Create: `video-productions/11-09_Function_Calling/hyperframes.json`
- Create: `video-productions/11-09_Function_Calling/compositions/title.html`
- Create: `video-productions/11-09_Function_Calling/compositions/act1.html`
- Create: `video-productions/11-09_Function_Calling/compositions/act2.html`
- Create: `video-productions/11-09_Function_Calling/compositions/act3.html`
- Create: `video-productions/11-09_Function_Calling/compositions/act4.html`
- Create: `video-productions/11-09_Function_Calling/assets/gsap.min.js`
- Create: `video-productions/handoff/11-09/narration.txt`
- Create: `video-productions/handoff/11-09/narration-source.vtt`
- Create: `video-productions/handoff/11-09/narration.vtt`
- Create: `video-productions/handoff/11-09/narration.ass`
- Create: `video-productions/handoff/11-09/timeline.json`
- Create: `video-productions/handoff/11-09/demo-output.txt`
- Create: `video-productions/handoff/11-09/cover.png`
- Create: `video-productions/handoff/11-09/xiaohongshu-cover.png`
- Create: `video-productions/handoff/11-09/contact-sheet.png`
- Create: `video-productions/handoff/11-09/subtitle-contact.png`
- Create: `video-productions/handoff/11-09/mobile-*.png`
- Create: `video-productions/handoff/11-09/media-verification.json`
- Create: `video-productions/output/11-09_OpenMotion_v1.mp4`
- Create: `video-productions/output/11-09_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1109.py`
- Create: `video-productions/handoff/11-09-verification.json`
- Create: `video-productions/handoff/11-09-openmotion.md`

**Interfaces:**
- Consumes: the 11-08 project structure and tests as templates, the shared subtitle burner, the contact-sheet tool, and the 11-09 lesson and demo.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/09-function-calling/code/function_calling.py` and save the full output to `video-productions/handoff/11-09/demo-output.txt`. Assert the five tool names, the five validation outcomes, `calculator` result `22.5`, Tokyo `18` / `cloudy`, Mars `CITY_NOT_FOUND`, `run_code` sum `5050`, the `SECURITY_VIOLATION` block, the two parallel weather calls, and the zero-tool "Tell me a joke" result. Record that the decision function is a local rule-based simulation.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `模型查不了天气，谁在替它查？` and the final prompt `你的 agent 最该先加哪道护栏：白名单、参数校验，还是限流？评论区选一个。` Mark the local decision function as a simulation, the tools as local stubs, the AST guard as a teaching filter rather than a sandbox, and structured errors as the recovery mechanism.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Run Edge TTS 7.3.1 once with `--file`, `--voice zh-CN-XiaoxiaoNeural`, `--rate=+15%`, `--write-media`, and `--write-subtitles`. Convert to 48 kHz stereo WAV with exactly 3.2 seconds of prepended silence. Save the WAV under the ignored project `assets/voice.wav`. Set act starts to `3.2 + first_cue_start`, record cue ranges and WAV SHA-256 in `timeline.json`, and require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Reuse the 11-08 standalone structure and local GSAP runtime. Author the title and four acts with the spec's argument: the five-step loop, tool schemas and validation, execution and parallel calls, then security and recovery. Keep primary content inside `x=656..1264`, use direct labels, and include the required boundary labels verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1109.py` before running the project checks. Assert root mounting, timeline/duration equality, unique assembled IDs, no remote assets, frame-zero hook and mobile geometry, the five tool names, the validation outcomes, the measured demo values, required boundary labels, CTA text and safe geometry, and ignored `.hyperframes/`, `.thumbnails/`, and `.waveform-cache/` directories. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Capture and inspect title/act midpoints for clipping, overlap, unreadable text, missing mounts, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-09_OpenMotion_v1.mp4` at 1920x1080, 30 fps, with audio. Record capture mode, GPU mode, worker count, frame count, and render summary. Generate `cover.png`, `xiaohongshu-cover.png`, a 12-14 frame `contact-sheet.png`, and mobile crops for the hook, the loop, validation, parallel calls, and CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Create shifted `narration.vtt` with a Python stdlib timestamp shift of `+3.2` seconds. Run `burn_openmotion_subtitles.py` with `narration-source.vtt`, `--offset 3.2`, the cached libass FFmpeg, and `/opt/homebrew/bin/ffprobe` to generate `narration.ass` and `11-09_OpenMotion_subtitled.mp4`. Generate `subtitle-contact.png` separately with `contact_sheet.py` from the captioned MP4. Verify H.264/AAC, 1920x1080, 30 fps, matching durations, no subtitle stream, full decode, start/middle/end seeks, frame count, first speech, audio correlation, loudness, true peak, and SHA-256. Save machine-readable results to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-09-verification.json` and `11-09-openmotion.md` in English. Set `review_boundaries.published: false`, `full_playback_reviewed: false`, `listening_reviewed: false`, and `mobile_crop_reviewed: false` unless a human actually performed those reviews. Record all warnings, tool versions, hashes, the simulation/stub/sandbox boundaries, and the exact boundary that the episode is delivered but not published.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1109.py -v`, the shared subtitle suite, the contact-sheet suite, and `git diff --check`. Require all tests to pass and no whitespace errors. Do not commit.

### Task 2: Deliver 11-10 Evaluation

**Files:**
- Create: `video-productions/11-10_Evaluation/index.html`
- Create: `video-productions/11-10_Evaluation/hyperframes.json`
- Create: `video-productions/11-10_Evaluation/compositions/title.html`
- Create: `video-productions/11-10_Evaluation/compositions/act1.html`
- Create: `video-productions/11-10_Evaluation/compositions/act2.html`
- Create: `video-productions/11-10_Evaluation/compositions/act3.html`
- Create: `video-productions/11-10_Evaluation/compositions/act4.html`
- Create: `video-productions/11-10_Evaluation/assets/gsap.min.js`
- Create: `video-productions/handoff/11-10/narration.txt`
- Create: `video-productions/handoff/11-10/narration-source.vtt`
- Create: `video-productions/handoff/11-10/narration.vtt`
- Create: `video-productions/handoff/11-10/narration.ass`
- Create: `video-productions/handoff/11-10/timeline.json`
- Create: `video-productions/handoff/11-10/demo-output.txt`
- Create: `video-productions/handoff/11-10/cover.png`
- Create: `video-productions/handoff/11-10/xiaohongshu-cover.png`
- Create: `video-productions/handoff/11-10/contact-sheet.png`
- Create: `video-productions/handoff/11-10/subtitle-contact.png`
- Create: `video-productions/handoff/11-10/mobile-*.png`
- Create: `video-productions/handoff/11-10/media-verification.json`
- Create: `video-productions/output/11-10_OpenMotion_v1.mp4`
- Create: `video-productions/output/11-10_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1110.py`
- Create: `video-productions/handoff/11-10-verification.json`
- Create: `video-productions/handoff/11-10-openmotion.md`

**Interfaces:**
- Consumes: the 11-08 project structure and tests as templates, the shared subtitle burner, the contact-sheet tool, the 11-10 lesson and demo, and Task 1's verified workflow.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/10-evaluation/code/eval_framework.py` and save the full output to `video-productions/handoff/11-10/demo-output.txt`. Assert the 8 test cases, ROUGE-L `0.5000` / `0.1429` / `1.0000`, the judge `4/3/3/4` example, bootstrap CI `[3.7333, 4.0667, 4.4000]`, pass rate `12/15`, Wilson CI `[0.5481, 0.9295]`, the comparison table `3.844 -> 3.875`, the `SHIP` decision, and the sample-size widths. Record that the judge is a local heuristic simulation.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `读了 5 条输出，就能判断没退化？` and the final prompt `你的团队靠什么拦退化：人工读几条、LLM judge，还是 CI 门禁？评论区选一个。` Mark the local judge as a heuristic simulation, the 8 cases as a teaching set, `SHIP` as a demo decision, and ROUGE-L as lexical overlap only.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Run Edge TTS 7.3.1 once with the same approved command pattern as Task 1. Convert to 48 kHz stereo WAV with exactly 3.2 seconds of prepended silence. Save the WAV under the ignored project `assets/voice.wav`. Set act starts to `3.2 + first_cue_start`, record cue ranges and WAV SHA-256 in `timeline.json`, and require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Reuse the 11-08 standalone structure and local GSAP runtime. Author the title and four acts with the spec's argument: hand-reading versus a pipeline, rubric and judge scoring, confidence intervals, and the regression gate. Keep scores and formulas inside `x=656..1264`, use direct labels, and include all required boundary labels verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1110.py` before running the project checks. Assert root mounting, timeline/duration equality, unique assembled IDs, no remote assets, frame-zero hook and mobile geometry, the 8-case demo values, the rubric and CI numbers, the `SHIP` demo boundary, required boundary labels, CTA text and safe geometry, and ignored generated directories. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Capture and inspect title/act midpoints for formula clipping, unreadable small text, missing mounts, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-10_OpenMotion_v1.mp4` at 1920x1080, 30 fps, with audio. Record capture mode, GPU mode, worker count, frame count, and render summary. Generate `cover.png`, `xiaohongshu-cover.png`, a 12-14 frame `contact-sheet.png`, and mobile crops for the hook, the rubric, the confidence interval, the regression gate, and CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Create shifted `narration.vtt` with a Python stdlib +3.2 s shift. Run `burn_openmotion_subtitles.py` with `narration-source.vtt`, `--offset 3.2`, the cached libass FFmpeg, and `/opt/homebrew/bin/ffprobe` to generate `narration.ass` and `11-10_OpenMotion_subtitled.mp4`. Generate `subtitle-contact.png` separately with `contact_sheet.py` from the captioned MP4. Verify the full media contract and save results to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-10-verification.json` and `11-10-openmotion.md` in English with the same boundary flags as Task 1. Record the heuristic-judge boundary, the 8-case teaching-set boundary, the `SHIP` demo boundary, all warnings, tool versions, and hashes.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1110.py -v`, the shared subtitle suite, the contact-sheet suite, and `git diff --check`. Require all tests to pass and no whitespace errors. Do not commit.

### Task 3: Integrate both episodes into the series handoff

**Files:**
- Modify: `video-productions/handoff/11-series-openmotion-status.md`
- Modify: `video-productions/handoff/11-series-openmotion.md`

**Interfaces:**
- Consumes: Task 1 and Task 2 verification JSON and handoff documents.
- Produces: a ten-episode series status with 11-09/11-10 marked delivered and not yet published.

- [ ] **Step 1: Add 11-09 and 11-10 to the current delivery table**

Add source export, captioned delivery, duration, caption cue count, and the exact status `Delivered; not published (separate request)` for both episodes. Preserve all existing 11-01 through 11-08 rows and publication facts.

- [ ] **Step 2: Update the overview and remaining work**

Change the series overview from eight to ten episodes. Add the new project paths, durations, caption counts, and export job identifiers. Keep full playback, listening review, and complete mobile-crop review open. Do not claim publication.

- [ ] **Step 3: Add verification summaries and factual boundaries**

Summarize each episode's contract tests, HyperFrames result, frame count, caption count, loudness, true peak, hashes, and remaining warnings. Add the 11-09 simulation/stub/sandbox boundaries and the 11-10 judge/8-case/SHIP boundaries.

- [ ] **Step 4: Run final consistency checks**

Parse both verification JSON files, confirm `published: false`, confirm all referenced files exist, confirm the series tables contain both episodes, and run `git diff --check`. Do not commit or publish.

### Task 4: Publish both episodes to Xiaohongshu

Controller-executed GUI task; do not delegate to an implementer.

- Upload `11-09_OpenMotion_subtitled.mp4` with the title `模型说调工具，谁真的执行？` and the 11-09 body and tags.
- Upload `11-10_OpenMotion_subtitled.mp4` with the title `5 条输出，能证明模型没退化？` and the 11-10 body and tags.
- Use the platform's default first-frame cover. Confirm each publish reaches its success page and each title appears in the note-manager list; record the note status (including `审核中` if shown).
- Update `11-09-verification.json`, `11-10-verification.json`, the two episode handoff headers, and the two series documents with the verified publication data. Do not claim a `published=true` URL if the new flow does not expose one.
