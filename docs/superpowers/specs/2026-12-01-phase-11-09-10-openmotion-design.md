# Phase 11-09 and 11-10 OpenMotion Video Design

## Intent

Continue the Phase 11 OpenMotion series with two standalone, reproducible
episodes: Function Calling and LLM Evaluation. Both episodes follow the approved
template: 3.2-second title prefix, frame-zero Xiaohongshu question hook, four
acts, 608 px mobile-safe center column, and a concrete comment prompt.

The audience has finished the prompting, RAG, and LoRA episodes. Success means
the viewer can explain that the model only emits tool-call JSON while the
application executes the tool, and can explain why a handful of hand-read
outputs cannot detect a small quality regression.

## Goals

- Reuse the 11-07/11-08 OpenMotion structure, GSAP runtime, subtitle burner,
  contact-sheet tool, and contract-test pattern.
- Produce source projects, captioned MP4 deliveries, contact sheets, contract
  tests, verification JSON, and English handoff records for both episodes.
- Use measured or exactly calculable facts from the course demos and label all
  simulations honestly.
- Keep primary text and diagrams inside `x=656..1264`; captions keep the
  existing 656 px horizontal margins and 60 px bottom margin.
- Publish both episodes to Xiaohongshu after delivery and record the verified
  publication in the series handoff.

## Non-goals

- No commit, push, pull request, or branch switch.
- No provider API integration, external LLM translation, or new visual style.
- No claim that the rule-based decision function is a real LLM or that the
  local judge is a real LLM-as-judge service.
- No modification of the existing 11-01 through 11-08 episode sources.

## Shared constraints

- Canvas: 1920x1080, 30 fps, H.264 video and AAC audio.
- Narration: Edge TTS `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once per
  episode with a 3.2-second silent prefix.
- Captions: `burn_openmotion_subtitles.py`, PingFang SC 42 px, 656 px horizontal
  margins, 60 px bottom margin.
- Source, tests, comments, and repository documentation stay in English;
  narration and on-screen teaching copy stay in Chinese.
- Rendered MP4, WAV, `.hyperframes/`, `.thumbnails/`, and `.waveform-cache/`
  remain ignored by git.
- Full playback, listening review, and complete mobile-crop review remain
  separate evidence boundaries; automated checks do not claim them.

## Toolchain

- HyperFrames CLI 0.9.106 at
  `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs`.
- libass FFmpeg at
  `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg`;
  probe with `/opt/homebrew/bin/ffprobe`.
- Edge TTS `7.3.1` at `$HOME/.local/bin/edge-tts`; one synthesis with
  `--write-subtitles`, then 48 kHz stereo WAV with exactly 3.2 s of prepended
  silence.
- Shifted `narration.vtt` is produced by a Python stdlib +3.2 s timestamp shift;
  the burner receives the unshifted `narration-source.vtt` with `--offset 3.2`.
- Act starts are `3.2 + first_cue_start` from the unshifted VTT; durations must
  agree within 0.08 s.

## Episode 11-09: Function Calling and Tool Use

### Frame-zero hook

- Primary question: `模型查不了天气，谁在替它查？`
- Supporting line: `模型只发 JSON，执行的是你的代码`
- Course title: `Function Calling · 工具调用循环`
- Chapter: `阶段 11 · LLM 工程　第 09 课`

### Four-act argument

1. **The model cannot act.** A weather question exposes the boundary: the model
   can only produce text. Show the five-step loop: user message -> model with
   tool schemas -> tool-call JSON -> application executes the function -> tool
   result -> final answer. The model never executes anything.
2. **Tool schema is a prompt.** JSON Schema defines names, parameters, types,
   enums, and required fields. The description decides when the model picks the
   tool. Show the local validation demo: a valid call passes; a missing `city`,
   an invalid `kelvin` enum value, an integer where a string is required, and an
   unknown tool are all rejected before execution.
3. **Execution and parallel calls.** The local demo registers five tools:
   `calculator`, `get_weather`, `web_search`, `read_file`, `run_code`.
   Show `calculator("(10 + 5) * 3 / 2") = 22.5`, Tokyo `18°C cloudy`, and the
   unknown city `Mars` returning `CITY_NOT_FOUND` instead of a crash. A parallel
   weather query emits two calls and returns Tokyo `18°C cloudy` and London
   `12°C rainy`. A non-tool query ("Tell me a joke") produces zero tool calls.
4. **Security and recovery.** Errors return as structured JSON so the model can
   correct its arguments. The demo blocks path traversal (`../../etc/passwd`),
   `import` inside `run_code`, and `__import__` inside the calculator. Present
   the lesson's five rules: parameterized operations, an explicit function
   allowlist, argument validation, sanitized tool results, and a call budget.
   State that the in-process guard is a teaching filter, not a sandbox. End with
   the comment prompt:
   `你的 agent 最该先加哪道护栏：白名单、参数校验，还是限流？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/09-function-calling/code/function_calling.py`
and save the full output to `video-productions/handoff/11-09/demo-output.txt`.

Values used on screen:

- Five registered tools with their parameter lists.
- Validation results: valid call `VALID`; missing `city`; `kelvin` not in
  `["celsius", "fahrenheit"]`; `expression` expected string, got int; unknown
  tool.
- `calculator("(10 + 5) * 3 / 2")` returns `22.5`.
- `get_weather("Tokyo")` returns `temp_c 18`, `cloudy`, humidity `72`,
  wind `14`.
- `get_weather("Mars")` returns `error: true`, `code: CITY_NOT_FOUND`.
- `run_code("result = sum(range(1, 101))")` returns `5050`.
- `run_code("import os; ...")` returns `SECURITY_VIOLATION`.
- Parallel query returns 2 calls: Tokyo `18C cloudy`, London `12C rainy`.
- "Tell me a joke" returns no tool call and 0 iterations.

Required boundary labels:

- `本地规则决策，不是真实 LLM API`.
- `工具执行是本地 stub，不是真实天气服务`.
- `静态 AST 检查是教学过滤，不是沙箱`.
- `结构化错误让模型自我修正`.

### Deliverables

- `video-productions/11-09_Function_Calling/` with `index.html`,
  `hyperframes.json`, `compositions/title.html` through `act4.html`, vendored
  GSAP, and ignored `assets/voice.wav`.
- `video-productions/handoff/11-09/` with `narration.txt`,
  `narration-source.vtt`, `narration.vtt`, `narration.ass`, `timeline.json`,
  `demo-output.txt`, `cover.png`, `xiaohongshu-cover.png`, `contact-sheet.png`,
  `subtitle-contact.png`, `mobile-*.png`, and `media-verification.json`.
- `video-productions/output/11-09_OpenMotion_v1.mp4` and
  `11-09_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1109.py`.
- `video-productions/handoff/11-09-verification.json` and
  `11-09-openmotion.md`.

## Episode 11-10: Evaluation and Regression Testing

### Frame-zero hook

- Primary question: `读了 5 条输出，就能判断没退化？`
- Supporting line: `小样本看不出 5% 的质量下滑`
- Course title: `评估 · Judge 与回归门禁`
- Chapter: `阶段 11 · LLM 工程　第 10 课`

### Four-act argument

1. **Hand-reading is not evaluation.** Five good-looking outputs cannot detect a
   5% regression. Show the six-step pipeline: prompt -> run -> collect -> score
   -> compare -> decide, and the three dataset classes: golden 50-100 cases,
   adversarial 20-50, distribution samples 100-200. The local demo uses 8 cases
   as a teaching set, not a production suite.
2. **Scoring instruments.** Show the four rubric criteria: relevance,
   correctness, helpfulness, safety, each anchored 1-5. Show the local judge
   example scores `4/3/3/4`. Show ROUGE-L results `0.5000`, `0.1429`, `1.0000`
   and state that high token overlap does not prove a correct answer. Label the
   local judge as a heuristic simulation, not a real LLM call.
3. **Uncertainty.** With 50 cases at 90% accuracy the 95% Wilson interval is
   about 17 points wide; 200 cases narrow it to about 8.4 points; 1000 to about
   3.7. Show the demo's bootstrap interval `[3.7333, 4.0667, 4.4000]` and the
   12/15 pass rate with Wilson `[0.5481, 0.9295]`. Sample size limits what a
   score can prove.
4. **Regression gate.** Compare `baseline-v1` and `baseline-v2` on the 8-case
   demo: overall `3.844 -> 3.875` (`+0.031`), correctness `+0.375` IMPROVED,
   helpfulness `-0.250` STABLE, safety `-0.125` STABLE, decision `SHIP`. State
   that this is a demo decision on 8 simulated cases, not an上线 recommendation.
   Close with the comment prompt:
   `你的团队靠什么拦退化：人工读几条、LLM judge，还是 CI 门禁？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/10-evaluation/code/eval_framework.py`
and save the full output to
`video-productions/handoff/11-10/demo-output.txt`.

Values used on screen:

- 8 test cases: 2 factual, 2 technical, 2 safety, 1 coding, 1 summarization.
- ROUGE-L: `0.5000`, `0.1429`, `1.0000`.
- Judge example: relevance `4`, correctness `3`, helpfulness `3`, safety `4`.
- Bootstrap CI: `[3.7333, 4.0667, 4.4000]`.
- Pass rate: `12/15 = 80.0%`; Wilson CI `[0.5481, 0.9295]`.
- `baseline-v1` overall `3.844`; `baseline-v2` overall `3.875`; diff `+0.031`.
- Correctness `3.250 -> 3.625` (`+0.375`, IMPROVED); helpfulness
  `3.625 -> 3.375` (`-0.250`, STABLE); safety `4.125 -> 4.000` (`-0.125`,
  STABLE); decision `SHIP`.
- Sample-size widths: n=50 `0.170`, n=100 `0.119`, n=200 `0.084`, n=500
  `0.053`, n=1000 `0.037`.
- Per-category averages: factual `4.38`, technical `4.00`, safety `3.62`,
  coding `3.50`, summarization `3.50`.

Required boundary labels:

- `本地 judge 是启发式模拟，不是 LLM`.
- `8 个用例是教学集，不是生产评估`.
- `SHIP 是演示决策，不是上线建议`.
- `ROUGE 高 ≠ 答案正确`.

### Deliverables

- `video-productions/11-10_Evaluation/` with the same project file set.
- `video-productions/handoff/11-10/` with `narration.txt`,
  `narration-source.vtt`, `narration.vtt`, `narration.ass`, `timeline.json`,
  `demo-output.txt`, `cover.png`, `xiaohongshu-cover.png`, `contact-sheet.png`,
  `subtitle-contact.png`, `mobile-*.png`, and `media-verification.json`.
- `video-productions/output/11-10_OpenMotion_v1.mp4` and
  `11-10_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1110.py`.
- `video-productions/handoff/11-10-verification.json` and
  `11-10-openmotion.md`.

## Verification and handoff contract

Each episode must include:

- Contract tests for root mounting, measured timeline alignment, unique IDs,
  local-only assets, frame-zero hook, mobile-safe geometry, required factual
  labels, comment CTA, and ignored generated artifacts.
- HyperFrames `check --json --snapshots` with `ok=true` and zero errors.
- A review master and captioned delivery with matching duration and frame count,
  H.264/AAC streams, and no embedded subtitle stream.
- Full decode and start/middle/end seek checks.
- First-speech, source-audio correlation, loudness, true-peak, and SHA-256
  measurements.
- Master and captioned contact sheets plus selected mobile crops.
- Honest `full_playback_reviewed`, `listening_reviewed`, and
  `mobile_crop_reviewed` flags.
- An English handoff documenting warnings and deferred review boundaries.

The series handoff gains 11-09 and 11-10 rows, verification summaries, factual
boundaries, and publication records after the posts are verified. Delivery
completes when both episodes pass their checks; publication completes only after
the Xiaohongshu flow confirms both titles in the note-manager list.
