# Phase 11-07 and 11-08 OpenMotion Video Design

## Intent

Continue the established Phase 11 OpenMotion series with two standalone, reproducible episodes: Advanced RAG and LoRA/QLoRA fine-tuning. Each episode must teach from the course source, use a frame-zero Xiaohongshu question hook, keep the primary geometry inside the 608 px mobile-safe center column, and end with a concrete comment prompt.

The audience is a Chinese-speaking learner who has completed basic RAG and understands the difference between prompting, retrieval, and model training. Success means the viewer can explain why vector similarity is not the same as relevance, how hybrid retrieval and reranking fit together, why LoRA trains only a small adapter, and when QLoRA or fine-tuning is appropriate.

## Goals

- Reuse the approved 11-05/11-06 OpenMotion structure: 3.2-second title prefix, four acts, white background, rounded cards, GSAP seek-safe timelines, and one continuous Chinese narration track.
- Produce source projects, captioned MP4 deliveries, contact sheets, contract tests, verification JSON, and English handoff records for both episodes.
- Use measured or exactly calculable facts from the course lessons and demos; label teaching baselines and illustrative values honestly.
- Keep all primary text and diagrams inside `x=656..1264`, with captions using the existing 656 px horizontal margins.
- Update the series handoff only after both episode deliverables pass their own checks.

## Non-goals

- No publication to Xiaohongshu in this task; publishing requires a separate explicit request.
- No commit, push, pull request, or branch switch.
- No provider API integration, external LLM translation, stock footage, or new visual style.
- No claim that the course's TF-IDF, heuristic reranker, template HyDE, or simulated NF4 code is a production neural system.
- No modification of the existing 11-01 through 11-06 episode sources.

## Shared constraints

- Canvas: 1920x1080, 30 fps, H.264 video and AAC audio.
- Narration: Edge TTS `zh-CN-XiaoxiaoNeural`, rate `+15%`, synthesized once per episode with a 3.2-second silent prefix.
- Captions: existing `burn_openmotion_subtitles.py`, PingFang SC 42 px, 656 px horizontal margins, 60 px bottom margin.
- Source, tests, comments, and repository documentation stay in English; narration and on-screen teaching copy stay in Chinese.
- Rendered MP4, WAV, generated `.hyperframes/`, and other build artifacts remain ignored by git.
- Full playback, listening review, and complete mobile-crop review are separate evidence boundaries and must not be claimed from automated checks alone.

## Toolchain and reproducibility

- Use the cached HyperFrames CLI at `/Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs`, version `0.9.106`. Record the version and invocation path in each verification JSON.
- Use the proven libass-enabled FFmpeg at `/Users/lirichen/.local/share/openmotion/cache/native/mac-arm64/ffmpeg-c8ed4c4e6978a03c485edbfe4e0a5dc2380f8a30bba5150531b31b094492d924/ffmpeg`; use `/opt/homebrew/bin/ffprobe` for probing. The Homebrew FFmpeg lacks the required `ass` and `drawtext` filters.
- Use Edge TTS `7.3.1` at `$HOME/.local/bin/edge-tts`, voice `zh-CN-XiaoxiaoNeural`, rate `+15%`, one synthesis for the complete script, with subtitle output:
  `edge-tts --file narration.txt --voice zh-CN-XiaoxiaoNeural --rate=+15% --write-media speech.mp3 --write-subtitles narration-source.vtt`.
- Convert the synthesized audio to 48 kHz stereo WAV and prepend exactly 3.2 seconds of silence with the cached FFmpeg: `-af "aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=3200|3200" -ar 48000 -ac 2`. Keep the unshifted subtitle source as `narration-source.vtt`. Derive shifted `narration.vtt` with a Python stdlib timestamp shift of `+3.2` seconds, then pass `narration-source.vtt` plus `--offset 3.2` to the subtitle burner to produce `narration.ass` and the captioned MP4.
- Set each act start to `3.2 + first_cue_start` from the unshifted VTT. Require WAV duration, root duration, rendered duration, and final cue end to agree within 0.08 seconds.
- Create shifted `narration.vtt` with a Python stdlib script that parses each `HH:MM:SS.mmm --> HH:MM:SS.mmm` line, adds 3.2 seconds to both timestamps, and preserves cue text. Do not ask `burn_openmotion_subtitles.py` to write VTT; it only writes ASS and the captioned MP4.
- Generate `subtitle-contact.png` with `contact_sheet.py` from the captioned MP4, not with the subtitle burner.
- A new TTS take is a new timing revision: regenerate `timeline.json`, update the composition durations and animation beats, and rerun the contract tests. Record the WAV SHA-256 so the measured timeline is traceable.
- Generated `.hyperframes/`, `.thumbnails/`, `.waveform-cache/`, WAV, MP4, and other build artifacts must remain ignored. The episode contract tests must check all generated directories.

## Episode 11-07: Advanced RAG

### Frame-zero hook

- Primary question: `搜得准，为什么还答错？`
- Supporting line: `相似 ≠ 相关，候选 ≠ 答案`
- Course title: `进阶 RAG · 混合搜索与重排`
- Chapter: `阶段 11 · LLM 工程　第 07 课`

### Four-act argument

1. **Why top-k fails.** Contrast semantic similarity with relevance. The course's ambiguous revenue query and exact-code example are motivational scenarios, not outputs of the local demo. In the local demo, both TF-IDF vector search and BM25 rank the same chunk first for `What was revenue last quarter?`: the tail of the Acme Corp Q3 2025 Earnings Report. Q3 2024 appears only as a year-over-year customer-count comparison. The chunk containing the `$47.2M` answer is the beginning of the same Q3 2025 report and ranks second. Show that both retrievers can be source-level HIT yet still miss the answer-bearing chunk, and label `source-level HIT ≠ 答案正确`.
2. **Hybrid retrieval.** Run vector search and BM25 in parallel, retrieve a larger candidate pool, and merge rankings with reciprocal rank fusion. Show `RRF(d) = Σ 1 / (k + rank)` with `k = 60`.
3. **Rerank and rewrite.** Show the production pattern `Top 50 candidates -> cross-encoder -> Top 5`, explicitly labeled as a production pattern rather than this demo's candidate count. The local reranking demo uses 10 candidates and keeps the same top-1 chunk while increasing its score from `0.0328` to `5.1639`; present this as score separation, not a top-1 repair. Then show HyDE as a query-to-hypothetical-answer-to-real-documents bridge. Explicitly state that the course demo uses a word-overlap reranker and template HyDE, not a neural cross-encoder or LLM.
4. **Context and evaluation.** Show parent-child chunking as small-child retrieval with large-parent context. The demo creates 6 parents of up to 100 words and 23 children of up to 25 words; the final parent and child are shorter. Close with Recall@k, faithfulness, and answer correctness as evaluation definitions. Only faithfulness has local demo values; Recall@k and answer correctness must not be shown as measured results. End with the comment prompt: `你的 RAG 最常卡在哪：检索、重排，还是生成？评论区选一个。`

### Factual evidence

Source demo:

```bash
python3 phases/11-llm-engineering/07-advanced-rag/code/main.py
```

Values used on screen:

- BM25 top result for `What was revenue last quarter?`: `earnings`, score `4.9526`.
- TF-IDF vector top result for the same query: `earnings`, score `0.3773`.
- RRF top result: `earnings`, score `0.0328`.
- Reranking `enterprise refund policy`: top result `refund`, score `5.1639`.
- HyDE query `How much money did the company make?`: direct top-1 `refund` at `0.3069`; HyDE top-1 `refund` at `0.3052`. The teaching demo does not show a HyDE improvement, and the episode must say so.
- Parent-child demo: 555 words, 6 parent chunks of up to 100 words, 23 child chunks of up to 25 words, 3.8 children per parent.
- Faithfulness: grounded answer `1.00`; intentionally bad answer `0.67`, with the unsupported `$50 processing fee` claim flagged.
- The five-query comparison reports source-level HIT for vector, BM25, hybrid, and rerank. This is a small teaching set, not evidence of universal superiority, and source-level HIT does not prove the top chunk contains the complete answer.

Required boundary labels:

- `TF-IDF 教学基线，不是神经语义嵌入`.
- `词重叠重排器，不是 cross-encoder`.
- `模板 HyDE，不是真实 LLM 假设答案`.
- `小样本演示，不代表生产效果`.
- `source-level HIT ≠ 答案正确`.

### Deliverables

Follow the complete 11-06 handoff file set:

- `video-productions/11-07_Advanced_RAG/` with `index.html`, `hyperframes.json`, `compositions/title.html`, `compositions/act1.html` through `act4.html`, vendored GSAP, and ignored `assets/voice.wav`.
- `video-productions/handoff/11-07/narration.txt`
- `video-productions/handoff/11-07/narration-source.vtt`
- `video-productions/handoff/11-07/narration.vtt`
- `video-productions/handoff/11-07/narration.ass`
- `video-productions/handoff/11-07/timeline.json`
- `video-productions/handoff/11-07/demo-output.txt`
- `video-productions/handoff/11-07/cover.png`
- `video-productions/handoff/11-07/xiaohongshu-cover.png`
- `video-productions/handoff/11-07/contact-sheet.png`
- `video-productions/handoff/11-07/subtitle-contact.png`
- `video-productions/handoff/11-07/mobile-*.png`
- `video-productions/handoff/11-07/media-verification.json`
- `video-productions/output/11-07_OpenMotion_v1.mp4`
- `video-productions/output/11-07_OpenMotion_subtitled.mp4`
- `video-productions/tools/test_openmotion_1107.py`
- `video-productions/handoff/11-07-verification.json`
- `video-productions/handoff/11-07-openmotion.md`

## Episode 11-08: LoRA and QLoRA

### Frame-zero hook

- Primary question: `只训这一层的 0.78%，模型凭什么学会？`
- Supporting line: `冻结基座，只训练两个小矩阵`
- Course title: `LoRA · 低秩适配微调`
- Chapter: `阶段 11 · LLM 工程　第 08 课`

### Four-act argument

1. **The full fine-tuning bill.** Show a 4096x4096 matrix as 16,777,216 parameters, then connect the course table's 7B full fine-tuning example to approximately 56 GB of training memory and catastrophic forgetting. Do not mix the table's 7B/56 GB row with the lesson prose's inconsistent 8B arithmetic.
2. **LoRA mechanics.** Freeze `W` and use the course code's matrix convention: `A` is `d_in x r`, `B` is `r x d_out`, and `y = Wx + (alpha/r) * xAB`. Initialize `B` to zero. Show the rank-16 arithmetic: 131,072 trainable parameters, 0.78125% of the original 4096x4096 matrix. Note that other texts transpose the A/B notation.
3. **QLoRA.** Explain the production idea: quantize the frozen base to 4-bit NF4 while keeping adapters in higher precision. Use the course's 7B comparison of approximately 56 GB full fine-tuning, 18 GB LoRA, and 6 GB QLoRA. Explain NF4, double quantization, and paged optimizers. Clearly separate that production method from the lesson code's symmetric blockwise INT4 simulation, which dequantizes back to fp32 and does not implement NF4 or bitsandbytes.
4. **Decision and deployment.** Prompt first, use RAG for changing knowledge, and fine-tune for stable style, format, or behavior. Show separate adapters versus merged weights. Using the same course-code convention as Act 2, write `W' = W + (alpha/r) * (AB)^T`, and the comment prompt: `你更想先试：Prompt、RAG，还是 LoRA？评论区选一个。`

### Factual evidence

Source lesson:

- `phases/11-llm-engineering/08-fine-tuning-lora/docs/zh.md`
- `phases/11-llm-engineering/08-fine-tuning-lora/code/lora.py`

Exactly calculable values:

- `4096 * 4096 = 16,777,216`.
- Rank-16 LoRA on that matrix: `2 * 4096 * 16 = 131,072`.
- Trainable share: `131,072 / 16,777,216 = 0.78125%`.
- Course demo architecture: 399,370 base parameters.
- LoRA on demo layers `0` and `2` at rank 8: 14,336 trainable parameters. This is 3.59% of the original 399,370-parameter base, or 3.47% of the 413,706 post-injection total. On screen, use `约 3.5%` for the small demo and do not confuse it with the 0.78% single-layer 4096x4096 example.
- With `alpha = 2r`, the LoRA scaling factor is 2.

Course-table values, labeled as course examples rather than local measurements:

- 7B full fine-tuning: about 56 GB training memory.
- 7B LoRA: about 18 GB.
- 7B QLoRA: about 6 GB.

The current environment does not have PyTorch installed. Do not install it for this task and do not fabricate training losses or benchmark timings. Create `video-productions/handoff/11-08/calculation.txt` with the stdlib arithmetic, the exact commands used, and an explicit note that the PyTorch training demo was not executed. Use the lesson's published memory table only as a labeled course example. Record the missing dependency in the verification JSON.

Required boundary labels:

- `课程显存示例，不是本机实测`.
- `4-bit 分块量化教学模拟，不是 NF4/bitsandbytes`.
- `0.78% 是 4096x4096、r=16 单层示例`.
- `小模型 demo 的可训练比例约为 3.5%`.

### Deliverables

Follow the complete 11-06 handoff file set:

- `video-productions/11-08_Fine_Tuning_LoRA/` with `index.html`, `hyperframes.json`, `compositions/title.html`, `compositions/act1.html` through `act4.html`, vendored GSAP, and ignored `assets/voice.wav`.
- `video-productions/handoff/11-08/narration.txt`
- `video-productions/handoff/11-08/narration-source.vtt`
- `video-productions/handoff/11-08/narration.vtt`
- `video-productions/handoff/11-08/narration.ass`
- `video-productions/handoff/11-08/timeline.json`
- `video-productions/handoff/11-08/calculation.txt`
- `video-productions/handoff/11-08/cover.png`
- `video-productions/handoff/11-08/xiaohongshu-cover.png`
- `video-productions/handoff/11-08/contact-sheet.png`
- `video-productions/handoff/11-08/subtitle-contact.png`
- `video-productions/handoff/11-08/mobile-*.png`
- `video-productions/handoff/11-08/media-verification.json`
- `video-productions/output/11-08_OpenMotion_v1.mp4`
- `video-productions/output/11-08_OpenMotion_subtitled.mp4`
- `video-productions/tools/test_openmotion_1108.py`
- `video-productions/handoff/11-08-verification.json`
- `video-productions/handoff/11-08-openmotion.md`

## Verification and handoff contract

Each episode must include:

- Contract tests for root mounting, measured timeline alignment, unique IDs, local-only assets, frame-zero hook, mobile-safe geometry, required factual labels, comment CTA, and ignored generated artifacts.
- `node /Users/lirichen/.npm/_npx/702923228c2ce1e6/node_modules/hyperframes/bin/hyperframes.mjs check <project> --json --snapshots` with no errors, using version 0.9.106.
- A review master and captioned delivery with matching duration, frame count, H.264/AAC streams, and no embedded subtitle stream.
- Full decode and start/middle/end seek checks.
- First-speech, source-audio correlation, loudness, true-peak, and SHA-256 measurements.
- Master and captioned contact sheets, plus selected mobile crops.
- Honest `full_playback_reviewed`, `listening_reviewed`, and `mobile_crop_reviewed` flags.
- An English handoff documenting warnings and deferred review boundaries.

The final series handoff must add 11-07 and 11-08 with the status `Delivered; not published (separate request)`. Each verification JSON must set `review_boundaries.published: false`. The 3:4 covers are in scope because they derive from the approved frame-zero hook; post title/body/tag copy is out of scope until a separate publication request.

Here, complete means local delivery-complete: source, captioned MP4, automated verification, and handoff records exist in the working tree. It does not mean committed, pushed, merged, published, or human-reviewed.
