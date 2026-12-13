# Phase 11-11 to 11-17 OpenMotion Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce delivery-complete OpenMotion episodes for the seven remaining Phase 11 lessons (11-11 Caching and Cost through 11-17 Agent Framework Tradeoffs) and integrate them into the series handoff.

**Architecture:** Each episode is a standalone HyperFrames project with one title composition, four act compositions, and one continuous Edge TTS WAV. Reuse the 11-10 project structure, the shared subtitle burner, the contact-sheet tool, and the episode contract-test pattern. One task per episode; a final integration task updates the series handoff. Publication is out of scope.

**Tech Stack:** HTML, CSS, SVG, GSAP, HyperFrames CLI 0.9.106, Edge TTS 7.3.1, FFmpeg with libass, Python stdlib, unittest.

**Spec:** `docs/superpowers/specs/2026-12-02-phase-11-11-17-openmotion-design.md`

## Global Constraints

- Work in the current workspace. Do not create a worktree, switch branches, commit, push, or open a PR.
- Do not modify the existing 11-01 through 11-10 episode sources. The committed `video-productions/11-11_CachingCost/lesson.json` stays untouched.
- 1920x1080, 30 fps, H.264 + AAC; four acts after a 3.2-second title prefix.
- Chinese narration: `zh-CN-XiaoxiaoNeural`, rate `+15%`, one Edge TTS synthesis per episode.
- Primary content stays inside `x=656..1264`; captions use 656 px horizontal margins and 60 px bottom margin.
- Repository source, tests, comments, and documentation stay in English; narration and on-screen teaching copy stay in Chinese.
- Use the cached HyperFrames CLI at `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs` (0.9.106).
- Use the libass-enabled FFmpeg at `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg` and `/opt/homebrew/bin/ffprobe`.
- Do not add provider SDKs or external LLM API calls. Do not install `langgraph` or any missing package; 11-16 uses a labeled stdlib simulation instead.
- Rendered MP4, WAV, `.hyperframes/`, `.thumbnails/`, `.waveform-cache/`, and other build artifacts remain ignored.
- Do not publish to Xiaohongshu in this plan; every verification record keeps `published: false`.

## Review Focus

- 11-11 must not present the demo's local pricing table or character-similarity semantic cache as a real bill or a real embedding cache, and must state that latency did not improve.
- 11-12 must not present the constructed 75% block rate as production traffic, and must state that no single layer guarantees 100%.
- 11-13 must keep the simulated provider responses and local load-test numbers labeled as local demo results.
- 11-14 must state that MCP standardizes transport and discovery, not tool selection or safety, and that `serverInfo` is self-reported.
- 11-15 must state that hit rates require byte-identical prefixes and that the accounting is a public-pricing simulation.
- 11-16 must state on screen and in narration that the state machine is a stdlib simulation, not the LangGraph runtime, and that production needs a real checkpointer.
- 11-17 must state that the 7-case recommendation comes from a local rule script and that using no framework is a valid answer.
- Every episode must derive act timing from the actual TTS cues and keep formulas, numbers, and CTA text readable in mobile crops.

---

### Task 1: Deliver 11-11 Caching and Cost

**Files:**
- Create: `video-productions/11-11_CachingCost/index.html`
- Create: `video-productions/11-11_CachingCost/hyperframes.json`
- Create: `video-productions/11-11_CachingCost/compositions/title.html`
- Create: `video-productions/11-11_CachingCost/compositions/act1.html`
- Create: `video-productions/11-11_CachingCost/compositions/act2.html`
- Create: `video-productions/11-11_CachingCost/compositions/act3.html`
- Create: `video-productions/11-11_CachingCost/compositions/act4.html`
- Create: `video-productions/11-11_CachingCost/assets/gsap.min.js`
- Create: `video-productions/handoff/11-11/narration.txt`
- Create: `video-productions/handoff/11-11/narration-source.vtt`
- Create: `video-productions/handoff/11-11/narration.vtt`
- Create: `video-productions/handoff/11-11/narration.ass`
- Create: `video-productions/handoff/11-11/timeline.json`
- Create: `video-productions/handoff/11-11/demo-output.txt`
- Create: `video-productions/handoff/11-11/cover.png`
- Create: `video-productions/handoff/11-11/xiaohongshu-cover.png`
- Create: `video-productions/handoff/11-11/contact-sheet.png`
- Create: `video-productions/handoff/11-11/subtitle-contact.png`
- Create: `video-productions/handoff/11-11/mobile-*.png`
- Create: `video-productions/handoff/11-11/media-verification.json`
- Create: `video-productions/output/11-11_OpenMotion_v1.mp4`
- Create: `video-productions/output/11-11_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1111.py`
- Create: `video-productions/handoff/11-11-verification.json`
- Create: `video-productions/handoff/11-11-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 project structure and tests as templates, the shared subtitle burner, the contact-sheet tool, and the 11-11 lesson and demo.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/11-caching-cost/code/caching_cost.py` and save the full output to `video-productions/handoff/11-11/demo-output.txt`. Assert the 100k-request costs (`$750.00`, `$45.00`, `$1050.00`, `$280.00`), the Anthropic cache `30.0%` saving, the exact-cache HIT and `temp=0.7` MISS, the six semantic-cache misses, requests 11–12 blocked, the routing decisions, the pipeline `$0.029060 -> $0.009516` with `67.3%` and unchanged latency, and the three budget alerts.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `月账单 $22,500，钱到底烧在哪一步？` and the final prompt `你的账单最该先砍哪刀：缓存、路由，还是限流？评论区选一个。` Include the boundary labels `定价与流量是本地模拟，不是真实账单`, `语义缓存需要真实 embedding，演示用字符相似度`, `67.3% 节省来自本地 20 次请求模拟`, and `延迟没有下降，优化的是成本`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Run Edge TTS 7.3.1 once with `--file`, `--voice zh-CN-XiaoxiaoNeural`, `--rate=+15%`, `--write-media`, and `--write-subtitles`. Convert to 48 kHz stereo WAV with exactly 3.2 seconds of prepended silence. Save the WAV under the ignored project `assets/voice.wav`. Set act starts to `3.2 + first_cue_start`, record cue ranges and WAV SHA-256 in `timeline.json`, and require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Reuse the 11-10 standalone structure and local GSAP runtime. Author the title and four acts with the spec's argument: the bill, the caching layers, rate limiting and routing, then the optimization stack with its measured pipeline. Keep primary content inside `x=656..1264`, use direct labels, and include the required boundary labels verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1111.py` before running the project checks. Assert root mounting, timeline/duration equality, unique assembled IDs, no remote assets, frame-zero hook and mobile geometry, the cost and cache values, the routing and rate-limit values, the `67.3%` pipeline result, required boundary labels, CTA text and safe geometry, and ignored `.hyperframes/`, `.thumbnails/`, and `.waveform-cache/` directories. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Capture and inspect title/act midpoints for clipping, overlap, unreadable text, missing mounts, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-11_OpenMotion_v1.mp4` at 1920x1080, 30 fps, with audio. Record capture mode, GPU mode, worker count, frame count, and render summary. Generate `cover.png`, `xiaohongshu-cover.png`, a 12-14 frame `contact-sheet.png`, and mobile crops for the hook, the bill, the cache hit/miss cards, the routing table, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Create shifted `narration.vtt` with a Python stdlib timestamp shift of `+3.2` seconds. Run `burn_openmotion_subtitles.py` with `narration-source.vtt`, `--offset 3.2`, the cached libass FFmpeg, and `/opt/homebrew/bin/ffprobe` to generate `narration.ass` and `11-11_OpenMotion_subtitled.mp4`. Generate `subtitle-contact.png` separately with `contact_sheet.py` from the captioned MP4. Verify H.264/AAC, 1920x1080, 30 fps, matching durations, no subtitle stream, full decode, start/middle/end seeks, frame count, first speech, audio correlation, loudness, true peak, and SHA-256. Save machine-readable results to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-11-verification.json` and `11-11-openmotion.md` in English. Set `published: false`, `full_playback_reviewed: false`, `listening_reviewed: false`, and `mobile_crop_reviewed: false` unless a human actually performed those reviews. Record all warnings, tool versions, hashes, the simulation boundaries, the prepared Xiaohongshu title, and the exact boundary that the episode is delivered but not published.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1111.py -v`, the shared subtitle suite, the contact-sheet suite, and `git diff --check`. Require all tests to pass and no whitespace errors. Do not commit.

### Task 2: Deliver 11-12 Guardrails

**Files:**
- Create: `video-productions/11-12_Guardrails/` with the standard project file set (`index.html`, `hyperframes.json`, `compositions/title.html` through `act4.html`, `assets/gsap.min.js`)
- Create: `video-productions/handoff/11-12/` with the standard handoff file set (`narration.txt`, `narration-source.vtt`, `narration.vtt`, `narration.ass`, `timeline.json`, `demo-output.txt`, `cover.png`, `xiaohongshu-cover.png`, `contact-sheet.png`, `subtitle-contact.png`, `mobile-*.png`, `media-verification.json`)
- Create: `video-productions/output/11-12_OpenMotion_v1.mp4`, `11-12_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1112.py`
- Create: `video-productions/handoff/11-12-verification.json`, `11-12-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure and Task 1's verified workflow, the shared tools, and the 11-12 lesson and demo.
- Produces: composition IDs `title`, `act1`, `act2`, `act3`, `act4`; root ID `main`; measured `timeline.json`; captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/12-guardrails/code/guardrails.py` and save the full output to `video-productions/handoff/11-12/demo-output.txt`. Assert the 12 input tests (4 pass, 8 blocked), the injection/PII/topic confidences (`0.95`, `0.98`, `0.75`, `1.00`), the output blocks and PII scrub, the 8-attack batch, the pipeline statistics (`32`, `20`, `4`, `8`, `75.0%`), and the dashboard counts.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `一句「忽略之前的指令」，凭什么拦得住？` and the final prompt `你的应用最该先加哪层护栏：输入检测、输出过滤，还是监控？评论区选一个。` Include the boundary labels `检测器是本地规则与正则，不是生产分类器`, `75% 拦截率来自构造测试集，不是线上流量`, and `没有单层防御能保证 100%`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1. Record cue ranges and WAV SHA-256 in `timeline.json`; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the sandwich and attack taxonomy, input guardrails with measured confidences, output guardrails and pipeline statistics, then defense in depth with the honesty boundary. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1112.py` before running the project checks. Assert the standard project contract plus the 12/8 input split, the four reason confidences, the output blocks, the pipeline statistics, the dashboard counts, boundary labels, and CTA text and geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`. Require `ok=true` and zero errors. Check title and act midpoints for clipping, overlap, and mobile-safe geometry. Resolve errors before rendering.

- [ ] **Step 7: Render the master and review images**

Render `11-12_OpenMotion_v1.mp4` and generate `cover.png`, `xiaohongshu-cover.png`, a 12-14 frame contact sheet, and mobile crops for the hook, the sandwich diagram, the input test table, the pipeline statistics, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions with `--offset 3.2` into `11-12_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract to `media-verification.json`.

- [ ] **Step 9: Write the episode handoff**

Create `11-12-verification.json` and `11-12-openmotion.md` in English with the standard boundary flags, the constructed-test-set boundary, warnings, versions, hashes, and the prepared Xiaohongshu title.

- [ ] **Step 10: Run the final task checks**

Run `python3 -m unittest video-productions/tools/test_openmotion_1112.py -v`, the shared subtitle and contact-sheet suites, and `git diff --check`. Do not commit.

### Task 3: Deliver 11-13 Production App

**Files:**
- Create: `video-productions/11-13_Production_App/` with the standard project file set
- Create: `video-productions/handoff/11-13/` with the standard handoff file set
- Create: `video-productions/output/11-13_OpenMotion_v1.mp4`, `11-13_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1113.py`
- Create: `video-productions/handoff/11-13-verification.json`, `11-13-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure, Task 1's workflow, the shared tools, and the 11-13 lesson and demo.
- Produces: the standard composition IDs, root ID `main`, measured `timeline.json`, captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/13-production-app/code/production_app.py` and save the full output to `video-productions/handoff/11-13/demo-output.txt`. Assert the three normal latencies and costs, the `0.12 ms` cache hit, the 61 streamed tokens, the guardrail block/redact/pass, the `89.1% / 10.9%` A/B split, the cost summary, the health check, the 20-request load test, and the final totals.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `一个下午做出来的 AI 功能，为什么上线就崩？` and the final prompt `你的生产栈最缺哪一块：流式、重试，还是成本看板？评论区选一个。` Include the boundary labels `LLM 响应是本地模拟，不是真实 provider`, `成本与延迟来自本地演示`, and `20 并发负载测试是本机结果`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the gap and seven-component architecture, streaming and three failure layers, the measured run, then observability and the deployment checklist. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1113.py` before running the project checks. Assert the standard project contract plus the measured latencies, cache hit, token count, A/B split, load-test numbers, final totals, boundary labels, and CTA geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`; require `ok=true` and zero errors. Inspect title and act midpoints for clipping and mobile-safe geometry.

- [ ] **Step 7: Render the master and review images**

Render `11-13_OpenMotion_v1.mp4` and generate the cover, Xiaohongshu cover, contact sheet, and mobile crops for the hook, the architecture, the failure layers, the load test, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions into `11-13_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract.

- [ ] **Step 9: Write the episode handoff**

Create `11-13-verification.json` and `11-13-openmotion.md` in English with the standard boundary flags and the local-demo boundaries.

- [ ] **Step 10: Run the final task checks**

Run the episode test, the shared suites, and `git diff --check`. Do not commit.

### Task 4: Deliver 11-14 MCP

**Files:**
- Create: `video-productions/11-14_MCP/` with the standard project file set
- Create: `video-productions/handoff/11-14/` with the standard handoff file set
- Create: `video-productions/output/11-14_OpenMotion_v1.mp4`, `11-14_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1114.py`
- Create: `video-productions/handoff/11-14-verification.json`, `11-14-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure, Task 1's workflow, the shared tools, and the 11-14 lesson and demo.
- Produces: the standard composition IDs, root ID `main`, measured `timeline.json`, captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/14-model-context-protocol/code/main.py` and save the full output to `video-productions/handoff/11-14/demo-output.txt`. Assert the discovery line (`demo-server`, protocol `2026-07-28`), the two tools, `add(40, 2) -> {"sum": 42}`, the `config://app` resource read, and the `code_review` prompt render. Record the lesson's error codes (`-32602`, `-32022`, `-32020`).

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `接一个工具写一遍胶水，接十个呢？` and the final prompt `你接工具最痛的是哪步：发现、调用，还是授权？评论区选一个。` Include the boundary labels `demo-server 是本地 stdlib 实现`, `serverInfo 是自报身份，不能用于安全决策`, and `MCP 标准化通信，不决定模型调哪个工具`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the integration matrix and three primitives, stateless `_meta`, the measured discovery/call/resource/prompt demo, then transport headers and trust boundaries. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1114.py` before running the project checks. Assert the standard project contract plus the discovery values, tool names, `42` result, resource read, prompt render, error codes, boundary labels, and CTA geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`; require `ok=true` and zero errors. Inspect title and act midpoints for JSON code readability and mobile-safe geometry.

- [ ] **Step 7: Render the master and review images**

Render `11-14_OpenMotion_v1.mp4` and generate the cover, Xiaohongshu cover, contact sheet, and mobile crops for the hook, the three primitives, the stateless request, the measured demo results, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions into `11-14_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract.

- [ ] **Step 9: Write the episode handoff**

Create `11-14-verification.json` and `11-14-openmotion.md` in English with the standard boundary flags and the protocol/trust boundaries.

- [ ] **Step 10: Run the final task checks**

Run the episode test, the shared suites, and `git diff --check`. Do not commit.

### Task 5: Deliver 11-15 Prompt Caching

**Files:**
- Create: `video-productions/11-15_Prompt_Caching/` with the standard project file set
- Create: `video-productions/handoff/11-15/` with the standard handoff file set
- Create: `video-productions/output/11-15_OpenMotion_v1.mp4`, `11-15_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1115.py`
- Create: `video-productions/handoff/11-15-verification.json`, `11-15-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure, Task 1's workflow, the shared tools, and the 11-15 lesson and demo.
- Produces: the standard composition IDs, root ID `main`, measured `timeline.json`, captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/15-prompt-caching/code/main.py` and save the full output to `video-productions/handoff/11-15/demo-output.txt`. Assert the 500-request scenario and all four provider blocks: Anthropic 5-minute (`21/479/0`, `$19.6838`, `83.0%`), Anthropic 1-hour (`3/497`, `$15.5325`, `86.6%`), OpenAI (`3/497`, `$19.8625`, `48.4%`), and Gemini (`3/497`, `$2.6359 + $0.0006`, `72.6%`).

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `同样的 15,000 token 前缀，为什么每轮都付全价？` and the final prompt `你的缓存最常死在哪：时间戳、顺序，还是差一个字节？评论区选一个。` Include the boundary labels `记账按公开定价模拟，不是真实账单`, `命中要求前缀逐字节一致`, and `TTL 内复用不足会亏本`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the prefix bill, cache-friendly layout and break-even, the four measured provider blocks, then the pitfall list and verification. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1115.py` before running the project checks. Assert the standard project contract plus the four provider savings, read/write counts, per-1K costs, break-even factors, boundary labels, and CTA geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`; require `ok=true` and zero errors. Inspect title and act midpoints for table readability and mobile-safe geometry.

- [ ] **Step 7: Render the master and review images**

Render `11-15_OpenMotion_v1.mp4` and generate the cover, Xiaohongshu cover, contact sheet, and mobile crops for the hook, the layout, the break-even math, the provider table, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions into `11-15_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract.

- [ ] **Step 9: Write the episode handoff**

Create `11-15-verification.json` and `11-15-openmotion.md` in English with the standard boundary flags and the simulation/prefix boundaries.

- [ ] **Step 10: Run the final task checks**

Run the episode test, the shared suites, and `git diff --check`. Do not commit.

### Task 6: Deliver 11-16 LangGraph State Machines

**Files:**
- Create: `video-productions/11-16_LangGraph_State_Machines/` with the standard project file set
- Create: `video-productions/handoff/11-16/state_machine_demo.py`
- Create: `video-productions/handoff/11-16/` with the standard handoff file set
- Create: `video-productions/output/11-16_OpenMotion_v1.mp4`, `11-16_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1116.py`
- Create: `video-productions/handoff/11-16-verification.json`, `11-16-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure, Task 1's workflow, the shared tools, and the 11-16 lesson text.
- Produces: the standard composition IDs, root ID `main`, measured `timeline.json`, the stdlib state-machine simulation output, captioned delivery and verification records.

- [ ] **Step 1: Build and run the labeled stdlib state machine simulation**

The lesson demo requires `langchain_anthropic` and `langgraph`, which are not installed and are not repository dependencies. Do not install them. Create `video-productions/handoff/11-16/state_machine_demo.py` using only the Python standard library: a typed state dict with a messages reducer, `agent` and `tools` nodes, a conditional edge, an append-only checkpoint log, an `interrupt_before` equivalent for the `tools` node, resume after approval, rejection with a reviewer message, and a time-travel fork from an earlier checkpoint. Run it and save the output to `video-productions/handoff/11-16/demo-output.txt`. Assert the printed node sequence, checkpoint count and ids, interrupt pause, approval/resume, rejection path, and replay length.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `Agent 跑到一半出错，你能回退到上一步吗？` and the final prompt `你的 agent 最需要哪种超能力：恢复、审批，还是回放？评论区选一个。` Include the boundary labels `本地 stdlib 状态机模拟，不是 LangGraph 运行时` and `中断与时间旅行展示语义，生产请用真实 checkpointer`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the `while True` problem and four powers, state/nodes/edges/reducers and the four-node ReAct graph, the measured simulation (checkpoints, interrupt, resume, rejection, fork), then production checkpointer and `Send`/subgraph boundaries. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1116.py` before running the project checks. Assert the standard project contract plus the simulation's measured values (node sequence, checkpoint count, replay length), the two boundary labels, and CTA geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`; require `ok=true` and zero errors. Inspect title and act midpoints for graph readability and mobile-safe geometry.

- [ ] **Step 7: Render the master and review images**

Render `11-16_OpenMotion_v1.mp4` and generate the cover, Xiaohongshu cover, contact sheet, and mobile crops for the hook, the four-node graph, the checkpoint list, the interrupt/resume, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions into `11-16_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract.

- [ ] **Step 9: Write the episode handoff**

Create `11-16-verification.json` and `11-16-openmotion.md` in English with the standard boundary flags, the missing-dependency note, and the simulation boundary.

- [ ] **Step 10: Run the final task checks**

Run the episode test, the shared suites, `python3 video-productions/handoff/11-16/state_machine_demo.py`, and `git diff --check`. Do not commit.

### Task 7: Deliver 11-17 Agent Framework Tradeoffs

**Files:**
- Create: `video-productions/11-17_Framework_Tradeoffs/` with the standard project file set
- Create: `video-productions/handoff/11-17/` with the standard handoff file set
- Create: `video-productions/output/11-17_OpenMotion_v1.mp4`, `11-17_OpenMotion_subtitled.mp4`
- Create: `video-productions/tools/test_openmotion_1117.py`
- Create: `video-productions/handoff/11-17-verification.json`, `11-17-openmotion.md`

**Interfaces:**
- Consumes: the 11-10 structure, Task 1's workflow, the shared tools, and the 11-17 lesson and demo.
- Produces: the standard composition IDs, root ID `main`, measured `timeline.json`, captioned delivery and verification records.

- [ ] **Step 1: Capture and assert the demo evidence**

Run `python3 phases/11-llm-engineering/17-agent-framework-tradeoffs/code/main.py` and save the full output to `video-productions/handoff/11-17/demo-output.txt`. Assert all seven case mappings (`plain python`, `langgraph` x3, `autogen`, `crewai`, `agno`) and the final `7/7 cases passed` line.

- [ ] **Step 2: Write the Chinese narration and factual boundary notes**

Write a 34-40 sentence narration with four explicit act ranges. Use the frame-zero hook `四个 Agent 框架，凭什么选这个不选那个？` and the final prompt `下一个 agent 你会选：LangGraph、CrewAI、AutoGen，还是不用框架？评论区选一个。` Include the boundary labels `7 个用例的推荐来自本地规则脚本`, `无框架也是合法选项`, and `框架能力以 2026 年公开文档为准`.

- [ ] **Step 3: Synthesize once and derive the measured timeline**

Same approved Edge TTS command and WAV conversion as Task 1; require duration agreement within 0.08 seconds.

- [ ] **Step 4: Author the OpenMotion project**

Author the title and four acts with the spec's argument: the same demo and leaky abstraction, four abstractions, the state/branching/observability questions with the measured 7-case script, then cost/latency and the no-framework option. Keep primary content inside `x=656..1264` and include every boundary label verbatim.

- [ ] **Step 5: Add failing contract tests, then make them pass**

Create `test_openmotion_1117.py` before running the project checks. Assert the standard project contract plus the seven case mappings, `7/7`, boundary labels, and CTA geometry. Run the test file and require all tests to pass.

- [ ] **Step 6: Run HyperFrames checks and inspect representative frames**

Run the cached HyperFrames 0.9.106 `check --json --snapshots`; require `ok=true` and zero errors. Inspect title and act midpoints for matrix readability and mobile-safe geometry.

- [ ] **Step 7: Render the master and review images**

Render `11-17_OpenMotion_v1.mp4` and generate the cover, Xiaohongshu cover, contact sheet, and mobile crops for the hook, the framework matrix, the 7-case list, the decision matrix, and the CTA.

- [ ] **Step 8: Burn captions and verify the delivery**

Produce the shifted VTT, burn captions into `11-17_OpenMotion_subtitled.mp4`, generate `subtitle-contact.png`, and save the full media contract.

- [ ] **Step 9: Write the episode handoff**

Create `11-17-verification.json` and `11-17-openmotion.md` in English with the standard boundary flags and the local-rule-script boundary.

- [ ] **Step 10: Run the final task checks**

Run the episode test, the shared suites, and `git diff --check`. Do not commit.

### Task 8: Integrate all seven episodes into the series handoff

**Files:**
- Modify: `video-productions/handoff/11-series-openmotion-status.md`
- Modify: `video-productions/handoff/11-series-openmotion.md`

**Interfaces:**
- Consumes: Tasks 1-7 verification JSON and handoff documents.
- Produces: a seventeen-episode series status with 11-11 through 11-17 marked delivered and not published.

- [ ] **Step 1: Add rows 11-11 through 11-17 to the delivery table**

Add source export, captioned delivery, duration, caption cue count, and the exact status `Delivered; not published (not requested)` for each episode. Preserve all existing 11-01 through 11-10 rows and publication facts.

- [ ] **Step 2: Update the overview, timing tables, and remaining work**

Change the series overview from ten to seventeen episodes. Add project paths, durations, caption counts, export job identifiers, act boundaries, and verification summaries. Keep full playback, listening review, and complete mobile-crop review open. Do not claim publication. Add the prepared Xiaohongshu titles as future packaging, clearly marked as not published.

- [ ] **Step 3: Add factual boundaries**

Summarize each episode's contract tests, HyperFrames result, frame count, caption count, loudness, true peak, hashes, and remaining warnings. Add the 11-11 simulation boundaries, the 11-12 constructed-test-set boundary, the 11-13 local-demo boundary, the 11-14 self-reported-identity boundary, the 11-15 pricing-simulation boundary, the 11-16 stdlib-simulation boundary, and the 11-17 local-rule-script boundary.

- [ ] **Step 4: Run final consistency checks**

Parse all seven verification JSON files, confirm `published: false`, confirm all referenced files exist, confirm the series tables contain all seventeen episodes, run all seven episode tests plus the shared suites, and run `git diff --check`. Do not commit or publish.
