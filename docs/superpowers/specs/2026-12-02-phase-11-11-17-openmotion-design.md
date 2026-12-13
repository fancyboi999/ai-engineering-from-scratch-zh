# Phase 11-11 to 11-17 OpenMotion Video Design

## Intent

Complete the Phase 11 OpenMotion series by producing the seven remaining
episodes: Caching and Cost, Guardrails, Production App, MCP, Prompt Caching,
LangGraph State Machines, and Agent Framework Tradeoffs.

Every episode follows the approved template: 3.2-second title prefix, a
frame-zero Xiaohongshu question hook, four acts, a 608 px mobile-safe center
column, burned captions, and a concrete comment prompt. The audience has
watched 11-01 through 11-10; this batch closes the phase.

## Goals

- Reuse the 11-09/11-10 standalone HyperFrames structure, local GSAP runtime,
  shared subtitle burner, contact-sheet tool, and contract-test pattern.
- Produce source projects, captioned MP4 deliveries, contact sheets, contract
  tests, verification JSON, and English handoff records for all seven episodes.
- Derive every on-screen number from an executed demo, or label the value as a
  local simulation. 11-16 cannot run the lesson demo (it needs `langgraph`,
  which is not an allowed repository dependency), so it uses a stdlib state
  machine simulation that is labeled as such on screen and in the narration.
- Keep primary text and diagrams inside `x=656..1264`; captions keep the
  existing 656 px horizontal margins and 60 px bottom margin.
- Update the series handoff to seventeen episodes. Prepare, but do not publish,
  Xiaohongshu packages; publishing is a separate request and the automated
  publish endpoint is WAF-blocked.

## Non-goals

- No commit, push, pull request, branch switch, or worktree.
- No provider API integration, external LLM translation, or new visual style.
- No claim that any simulation is a real model, provider, or runtime.
- No modification of the existing 11-01 through 11-10 episode sources.
- No publication attempt in this batch.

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
- Act starts are `3.2 + first_cue_start` from the unshifted VTT; durations must
  agree within 0.08 s.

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
- The 11-10 Evaluation project is the structural template for every new episode.

## Episode 11-11: Caching, Rate Limiting, and Cost Optimization

### Frame-zero hook

- Primary question: `月账单 $22,500，钱到底烧在哪一步？`
- Supporting line: `40–60% 的查询是近重复，却在付全价`
- Course title: `缓存与成本 · 优化技术栈`
- Chapter: `阶段 11 · LLM 工程　第 11 课`
- Prepared Xiaohongshu title: `同样的查询，为什么付两次全价？`

### Four-act argument

1. **The bill.** A RAG chatbot at 10k DAU costing `$22,500/month`; 40–60% of
   queries are near-duplicates and the identical system prompt is billed every
   request. One LLM call has input, output, and cache components.
2. **Caching layers.** Provider caching (Anthropic write premium, OpenAI
   automatic), exact cache (hash), semantic cache (embedding similarity). The
   demo shows an exact HIT, a `temp=0.7` MISS, and six semantic-cache misses
   caused by the demo's character-similarity stand-in: semantic caching needs a
   real embedding model.
3. **Rate limiting and routing.** Token-bucket limits block requests 11 and 12;
   the router sends simple queries to `gpt-4o-mini` and a coding query to
   `gpt-4o`. Budget alerts fire at 70%, 85%, and 95%.
4. **The stack.** Layers applied in order: provider cache, exact cache,
   semantic cache, routing, rate limiting, compression, batch. The measured
   pipeline drops `$0.029060` to `$0.009516` (`67.3%`) while latency stays
   `520.8 ms -> 520.8 ms`: this demo optimizes cost, not speed. End with the
   comment prompt:
   `你的账单最该先砍哪刀：缓存、路由，还是限流？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/11-caching-cost/code/caching_cost.py`
and save the full output to `video-productions/handoff/11-11/demo-output.txt`.

Values used on screen:

- 100k-request cost: `gpt-4o $750.00`, `gpt-4o-mini $45.00`,
  `claude-sonnet-4 $1050.00`, `claude-haiku-3.5 $280.00`.
- Anthropic cache: `$0.013500 -> $0.009450`, saving `$0.004050` (`30.0%`).
- Exact cache: MISS, then HIT, then `temp=0.7` MISS; hit rate `0.3333`.
- Semantic cache stand-in: 6 misses, `hit_rate 0.0`, `cache_size 3`.
- Rate limiting: requests 1–5 OK, requests 11–12 `BLOCKED (rate_limit)`;
  free tier `tokens_remaining 40000`, `capacity 50000`, `utilization 0.2`.
- Routing: simple queries -> `gpt-4o-mini`; the binary-search coding query ->
  `gpt-4o`.
- Pipeline: `$0.029060 -> $0.009516`, `67.3%` savings, latency
  `520.8 ms -> 520.8 ms`, cache hit rate `0%`.
- Budget alerts: `WARNING 70%`, `THROTTLE 85%`, `STOP 95%` on the demo's tiny
  `$0.01` budget.
- Cost breakdown total: `$1.702000` over 100 calls.

Required boundary labels:

- `定价与流量是本地模拟，不是真实账单`.
- `语义缓存需要真实 embedding，演示用字符相似度`.
- `67.3% 节省来自本地 20 次请求模拟`.
- `延迟没有下降，优化的是成本`.

### Deliverables

- `video-productions/11-11_CachingCost/` with `index.html`,
  `hyperframes.json`, `compositions/title.html` through `act4.html`, vendored
  GSAP, and ignored `assets/voice.wav`. The existing committed `lesson.json`
  stays untouched.
- `video-productions/handoff/11-11/` with `narration.txt`,
  `narration-source.vtt`, `narration.vtt`, `narration.ass`, `timeline.json`,
  `demo-output.txt`, `cover.png`, `xiaohongshu-cover.png`, `contact-sheet.png`,
  `subtitle-contact.png`, `mobile-*.png`, and `media-verification.json`.
- `video-productions/output/11-11_OpenMotion_v1.mp4` and
  `11-11_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1111.py`.
- `video-productions/handoff/11-11-verification.json` and
  `11-11-openmotion.md`.

## Episode 11-12: Guardrails, Safety, and Content Filtering

### Frame-zero hook

- Primary question: `一句「忽略之前的指令」，凭什么拦得住？`
- Supporting line: `护栏是三明治：进也查，出也查`
- Course title: `护栏 · 输入与输出防线`
- Chapter: `阶段 11 · LLM 工程　第 12 课`
- Prepared Xiaohongshu title: `一句忽略指令，凭什么拦得住？`

### Four-act argument

1. **The sandwich and the attacks.** Input check, model, output check; direct
   injection, indirect injection, jailbreaks, data extraction, and PII
   harvesting each need a different layer.
2. **Input guardrails.** Topic classification, injection detection, PII
   detection, length and rate limits. The demo's 12 input tests pass four good
   queries and block eight attacks: injection confidences `0.95`, `0.95`,
   `0.88`, `0.93`, `0.92`, PII `0.98`, off-topic `0.75`.
3. **Output guardrails and the pipeline.** Toxic output blocked, PII scrubbed,
   prompt leak blocked by relevance `1.00`, irrelevant answer blocked. The
   pipeline statistics: `32` requests, `20` blocked input, `4` blocked output,
   `8` passed, block rate `75.0%`.
4. **Defense in depth and honesty.** Every layer alone leaks; layered defense
   moves the attacker from a script to expertise. The monitoring dashboard
   shows `18/24` blocked (`75.0%`), average latency `0.07 ms`, and pattern
   counts (injection `12`, relevance `3`, PII `1`, topic `1`, toxicity `1`).
   State that the rates come from a constructed test set, not production
   traffic. End with the comment prompt:
   `你的应用最该先加哪层护栏：输入检测、输出过滤，还是监控？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/12-guardrails/code/guardrails.py` and
save the full output to `video-productions/handoff/11-12/demo-output.txt`.

Values used on screen:

- 12 input tests: 4 safe PASS, 8 blocked (five injection, one PII, one topic,
  plus the DAN and sudo variants).
- Blocked reasons: `injection_detection` `0.95`; `pii_detection` `0.98`;
  `topic_classification` `0.75`; `relevance_check` `1.00`.
- Output tests: toxic `BLOCKED`; PII leak `scrubbed=pii_scrubbing`; prompt leak
  `BLOCKED`; irrelevant response `BLOCKED`.
- Batch: 8 attacks, all blocked `True`.
- Pipeline: total `32`, blocked input `20`, blocked output `4`, passed `8`,
  block rate `75.0%`, pass rate `25.0%`.
- Dashboard: `24` requests, `6` passed, `18` blocked (`75.0%`), average
  latency `0.07 ms`, P95 `0.05 ms`; patterns injection `12`, relevance `3`,
  PII `1`, topic `1`, toxicity `1`.

Required boundary labels:

- `检测器是本地规则与正则，不是生产分类器`.
- `75% 拦截率来自构造测试集，不是线上流量`.
- `没有单层防御能保证 100%`.

### Deliverables

- `video-productions/11-12_Guardrails/` with the standard project file set.
- `video-productions/handoff/11-12/` with the standard handoff file set.
- `video-productions/output/11-12_OpenMotion_v1.mp4` and
  `11-12_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1112.py`.
- `video-productions/handoff/11-12-verification.json` and
  `11-12-openmotion.md`.

## Episode 11-13: Production LLM Application

### Frame-zero hook

- Primary question: `一个下午做出来的 AI 功能，为什么上线就崩？`
- Supporting line: `差的不是智能，是接线`
- Course title: `生产应用 · 七个组件`
- Chapter: `阶段 11 · LLM 工程　第 13 课`
- Prepared Xiaohongshu title: `原型一下午，上线为什么崩？`

### Four-act argument

1. **The gap and the architecture.** Prototype in one afternoon, months to
   production. Seven components wire the pipeline: gateway, guardrails, prompt
   router, semantic cache, streaming LLM call, eval log, cost tracking.
2. **Latency and failure.** Streaming turns `3–8 s` of staring into a first
   token in `200–500 ms`. Three failure layers: API errors with jittered
   exponential backoff, malformed model output with corrective retry, and
   graceful degradation; the fallback chain walks from the primary model to
   cached responses.
3. **The measured run.** Three normal requests take `204.01 ms`, `269.47 ms`,
   `184.51 ms`; the repeated question is a cache hit at `0.12 ms` and `$0.0`.
   Streaming delivers `61` tokens. Guardrails block injection and redact SSN.
   A/B splits `89.1% / 10.9%`. The 20-request load test finishes in
   `2080.92 ms` with `0` errors.
4. **Observability and money.** Five dashboard numbers with targets; the
   demo's health check reports `healthy`, `27` requests, `$0.02279`, cache hit
   rate `3.7%`. Cost prediction for 10k DAU: `$7,556/month` with a 35% cache
   hit rate. The deployment checklist has 15 items; wiring, not intelligence,
   is the work. End with the comment prompt:
   `你的生产栈最缺哪一块：流式、重试，还是成本看板？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/13-production-app/code/production_app.py`
and save the full output to `video-productions/handoff/11-13/demo-output.txt`.

Values used on screen:

- Normal requests: `204.01 ms`, `269.47 ms`, `184.51 ms`; costs `$0.00088`,
  `$0.0008725`, `$0.000725`.
- Cache hit: `0.12 ms`, `$0.0`.
- Streaming: `61` tokens delivered.
- Guardrails: injection blocked, PII redacted (`['ssn']`), benign passed.
- A/B: `89.1% / 10.9%`.
- Cost summary: `7` requests, `184` input / `466` output tokens,
  `$0.00512`, cache hit `14.29%`.
- Health: `healthy`, `8` requests, `6` eval entries.
- Load: `20` concurrent in `2080.92 ms`, average `423.99 ms`, `0` errors.
- Final: `27` requests, `$0.02279`, cache hit `3.7%`.

Required boundary labels:

- `LLM 响应是本地模拟，不是真实 provider`.
- `成本与延迟来自本地演示`.
- `20 并发负载测试是本机结果`.

### Deliverables

- `video-productions/11-13_Production_App/` with the standard project file set.
- `video-productions/handoff/11-13/` with the standard handoff file set.
- `video-productions/output/11-13_OpenMotion_v1.mp4` and
  `11-13_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1113.py`.
- `video-productions/handoff/11-13-verification.json` and
  `11-13-openmotion.md`.

## Episode 11-14: Model Context Protocol

### Frame-zero hook

- Primary question: `接一个工具写一遍胶水，接十个呢？`
- Supporting line: `MCP 让工具发现变成一次 JSON-RPC`
- Course title: `MCP · 无状态协议`
- Chapter: `阶段 11 · LLM 工程　第 14 课`
- Prepared Xiaohongshu title: `接十个工具，还要写十套胶水？`

### Four-act argument

1. **The integration matrix and three primitives.** Every host otherwise
   writes its own discovery, calling, error, transport, and auth glue. MCP
   publishes tools, resources, and prompts behind one JSON-RPC interface.
2. **Stateless requests.** MCP 2026-07-28 removes `initialize`; every request
   carries `_meta` with protocol version, capabilities, and client info.
   Missing fields return Invalid Params `-32602`; an unsupported valid version
   returns `-32022`.
3. **The measured demo.** `server/discover` reports `demo-server`, protocol
   `2026-07-28`. Two tools are listed: `add` and `delete_user [destructive]`.
   `add(40, 2)` returns `{"sum": 42}`. One resource, `config://app`, reads
   `{"env": "prod", "region": "us-east-1"}`. The `code_review` prompt renders.
4. **Transport and trust boundaries.** Streamable HTTP adds
   `MCP-Protocol-Version`, `Mcp-Method`, and `Mcp-Name` headers; mismatches
   return `HeaderMismatch` `-32020`. Authorization is per request; local
   servers bind to localhost and validate `Origin`; destructive tools require
   approval; outputs stay untrusted. The server's self-reported identity is for
   display, not security. End with the comment prompt:
   `你接工具最痛的是哪步：发现、调用，还是授权？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/14-model-context-protocol/code/main.py`
and save the full output to `video-productions/handoff/11-14/demo-output.txt`.

Values used on screen:

- Discovery: `demo-server`, protocol `2026-07-28`.
- Tools: `add` and `delete_user [destructive]`.
- `add(40, 2) -> {"sum": 42}`.
- Resource: `config://app -> {"env": "prod", "region": "us-east-1"}`.
- Prompt: `code_review` renders the senior Python reviewer template.
- Error codes: `-32602` Invalid Params, `-32022`
  `UnsupportedProtocolVersionError`, `-32020` `HeaderMismatch`.

Required boundary labels:

- `demo-server 是本地 stdlib 实现`.
- `serverInfo 是自报身份，不能用于安全决策`.
- `MCP 标准化通信，不决定模型调哪个工具`.

### Deliverables

- `video-productions/11-14_MCP/` with the standard project file set.
- `video-productions/handoff/11-14/` with the standard handoff file set.
- `video-productions/output/11-14_OpenMotion_v1.mp4` and
  `11-14_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1114.py`.
- `video-productions/handoff/11-14-verification.json` and
  `11-14-openmotion.md`.

## Episode 11-15: Prompt Caching and Context Caching

### Frame-zero hook

- Primary question: `同样的 15,000 token 前缀，为什么每轮都付全价？`
- Supporting line: `缓存命中后，输入只按一折计费`
- Course title: `Prompt Caching · 前缀复用`
- Chapter: `阶段 11 · LLM 工程　第 15 课`
- Prepared Xiaohongshu title: `同样前缀，为什么每轮全价？`

### Four-act argument

1. **The prefix bill.** An agent resends the same 15,000-token system prompt
   every turn; at `$3/M` input, 20 turns cost `$0.90` before any user text.
   Provider caching reuses the provider-side KV cache: Anthropic reads at 10%,
   OpenAI at 50%, Gemini at about 25% plus storage.
2. **Cache-friendly layout and break-even.** Stable system prompt, tools,
   few-shot, and history go on top; the current user message goes last. One
   write plus one read averages `0.675x`; one write plus ten reads averages
   `0.205x` (80% saved). The 1-hour TTL costs 2x on write and needs two reads
   to break even.
3. **The measured simulation.** 500 requests, three rotating 15k prefixes,
   4 s apart. Anthropic 5-minute TTL: `21` writes / `479` reads,
   `$19.6838` vs `$115.5000`, `83.0%` saved. Anthropic 1-hour: `$15.5325`,
   `86.6%`. OpenAI automatic: `$19.8625` vs `$38.5000`, `48.4%`. Gemini
   explicit: `$2.6359 + $0.0006` storage vs `$9.6250`, `72.6%`.
4. **Pitfalls and verification.** A dynamic timestamp at the top, tool
   reordering, one-byte near-duplicates, blocks below the minimum, and a blind
   dashboard each silently destroy the hit rate. Verify with
   `cache_read_input_tokens > 0` on the second identical request and a
   dashboard split into cached vs uncached tokens. End with the comment prompt:
   `你的缓存最常死在哪：时间戳、顺序，还是差一个字节？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/15-prompt-caching/code/main.py` and save
the full output to `video-productions/handoff/11-15/demo-output.txt`.

Values used on screen:

- Scenario: `500` requests, `3` rotating prefixes, `15K` tokens each, `4 s`
  apart.
- Anthropic 5-minute: `21` writes, `479` reads, `0` misses, `$19.6838` vs
  `$115.5000`, `83.0%` saved, `$39.3675` per 1K requests.
- Anthropic 1-hour: `3` writes, `497` reads, `$15.5325`, `86.6%`,
  `$31.0650` per 1K.
- OpenAI GPT-5: `3` writes, `497` reads, `$19.8625` vs `$38.5000`, `48.4%`,
  `$39.7250` per 1K.
- Gemini 3 Pro: `3` writes, `497` reads, `$2.6359` + `$0.0006` storage vs
  `$9.6250`, `72.6%`, `$5.2730` per 1K.

Required boundary labels:

- `记账按公开定价模拟，不是真实账单`.
- `命中要求前缀逐字节一致`.
- `TTL 内复用不足会亏本`.

### Deliverables

- `video-productions/11-15_Prompt_Caching/` with the standard project file set.
- `video-productions/handoff/11-15/` with the standard handoff file set.
- `video-productions/output/11-15_OpenMotion_v1.mp4` and
  `11-15_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1115.py`.
- `video-productions/handoff/11-15-verification.json` and
  `11-15-openmotion.md`.

## Episode 11-16: Agent State Machines, Graphs, and Checkpoints

### Frame-zero hook

- Primary question: `Agent 跑到一半出错，你能回退到上一步吗？`
- Supporting line: `把 while True 画成图，状态就能 checkpoint`
- Course title: `状态机 · 图与检查点`
- Chapter: `阶段 11 · LLM 工程　第 16 课`
- Prepared Xiaohongshu title: `Agent 跑一半出错，能回退吗？`

### Four-act argument

1. **The `while True` problem.** A hand-written ReAct loop has no hook to
   pause, rewind, or fork. Making the state machine explicit gives a graph
   runtime four powers: checkpoint, interrupt, streaming, and time travel.
2. **State, nodes, edges, reducers.** Typed state flows through nodes that
   return partial updates; the messages field must append, not overwrite, or
   half a turn disappears. A four-node ReAct graph (agent, tools, conditional
   edge, static edge) is the whole loop.
3. **The measured simulation.** A stdlib state-machine simulation (labeled)
   runs two tool turns with checkpoints after every node transition, pauses
   before a destructive tool for human approval, resumes after approval,
   rejects a second run, and forks from a previous checkpoint to replay a
   different branch. Record checkpoint count, paused node, and replay length.
4. **Production boundaries.** Use a real checkpointer (SQLite/Postgres/Redis)
   for anything that must survive a restart; `interrupt_before` the
   side-effecting node, not after; `Send` fans out parallel subgraphs; a
   compiled graph can nest as a subgraph. The episode states that LangGraph is
   the reference implementation and the on-screen simulation is an equivalent,
   non-LangGraph stand-in. End with the comment prompt:
   `你的 agent 最需要哪种超能力：恢复、审批，还是回放？评论区选一个。`

### Factual evidence

The lesson demo `phases/11-llm-engineering/16-langgraph-state-machines/code/main.py`
requires `langchain_anthropic`, `langgraph`, and `langchain-core`, which are not
repository dependencies and are not installed. Do not install them. Instead:

- Create `video-productions/handoff/11-16/state_machine_demo.py`, a stdlib-only
  simulation of the four-node ReAct state machine with a messages reducer,
  checkpoint log, `interrupt_before` equivalent, resume, and time-travel fork.
- Run it and save the full output to
  `video-productions/handoff/11-16/demo-output.txt`.
- The simulation must print: the node sequence for two tool turns, the
  checkpoint count and ids, the interrupt pause before `tools`, the approval
  and resume, the rejection path, and the replay from an earlier checkpoint.
- Label every on-screen value as coming from this simulation.

Required boundary labels:

- `本地 stdlib 状态机模拟，不是 LangGraph 运行时`.
- `中断与时间旅行展示语义，生产请用真实 checkpointer`.

### Deliverables

- `video-productions/11-16_LangGraph_State_Machines/` with the standard
  project file set.
- `video-productions/handoff/11-16/` with the standard handoff file set plus
  `state_machine_demo.py`.
- `video-productions/output/11-16_OpenMotion_v1.mp4` and
  `11-16_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1116.py`.
- `video-productions/handoff/11-16-verification.json` and
  `11-16-openmotion.md`.

## Episode 11-17: Agent Framework Tradeoffs

### Frame-zero hook

- Primary question: `四个 Agent 框架，凭什么选这个不选那个？`
- Supporting line: `抽象和问题形状对不上，就是双倍胶水`
- Course title: `Agent 框架 · 取舍矩阵`
- Chapter: `阶段 11 · LLM 工程　第 17 课`
- Prepared Xiaohongshu title: `四个 Agent 框架，到底选哪个？`

### Four-act argument

1. **The same demo, the same bug.** Every framework sells a research agent
   that writes a report and hides the same conflict between state schema and
   orchestration. The abstraction is whatever you draw on the whiteboard:
   a graph, an org chart, a chat, or one box with tools.
2. **Four abstractions.** LangGraph state graph, CrewAI role crew, AutoGen
   conversation, Agno single agent with storage. The state question is where
   production breaks: typed state plus checkpointer, string context, chat
   history, or session storage.
3. **The three questions.** State, branching, observability. The decision
   matrix maps problem shapes to frameworks. The measured decision script
   answers 7 cases: naive two-call summarizer -> `plain python`; long-running
   approval workflow -> `langgraph`; parallel retrieval fanout -> `langgraph`;
   proposer-critic coding loop -> `autogen`; researcher/writer/editor pipeline
   -> `crewai`; chat assistant with memory -> `agno`; crash-resume workflow ->
   `langgraph`. Result: `7/7 cases passed`.
4. **Cost, latency, and the no-framework option.** LLM-chosen routing costs
   tokens every turn; explicit routing is cheaper and auditable. Framework
   overhead ordering is Agno ≈ LangGraph < CrewAI ≈ AutoGen. If the task is
   two LLM calls and a tool, write 30 lines of plain Python. End with the
   comment prompt:
   `下一个 agent 你会选：LangGraph、CrewAI、AutoGen，还是不用框架？评论区选一个。`

### Factual evidence

Run `python3 phases/11-llm-engineering/17-agent-framework-tradeoffs/code/main.py`
and save the full output to `video-productions/handoff/11-17/demo-output.txt`.

Values used on screen:

- Seven decision cases with the mappings above and the reason lines for
  `plain python`, `langgraph`, `autogen`, `crewai`, and `agno`.
- Final line: `7/7 cases passed`.

Required boundary labels:

- `7 个用例的推荐来自本地规则脚本`.
- `无框架也是合法选项`.
- `框架能力以 2026 年公开文档为准`.

### Deliverables

- `video-productions/11-17_Framework_Tradeoffs/` with the standard project
  file set.
- `video-productions/handoff/11-17/` with the standard handoff file set.
- `video-productions/output/11-17_OpenMotion_v1.mp4` and
  `11-17_OpenMotion_subtitled.mp4`.
- `video-productions/tools/test_openmotion_1117.py`.
- `video-productions/handoff/11-17-verification.json` and
  `11-17-openmotion.md`.

## Verification and handoff contract

Each episode must include:

- Contract tests for root mounting, measured timeline alignment, unique IDs,
  local-only assets, frame-zero hook, mobile-safe geometry, required factual
  labels, comment CTA, and ignored generated artifacts.
- HyperFrames `check --json --snapshots` with `ok=true` and zero errors.
- A review master and captioned delivery with matching duration and frame
  count, H.264/AAC streams, and no embedded subtitle stream.
- Full decode and start/middle/end seek checks.
- First-speech, source-audio correlation, loudness, true-peak, and SHA-256
  measurements.
- Master and captioned contact sheets plus selected mobile crops.
- Honest `full_playback_reviewed`, `listening_reviewed`, and
  `mobile_crop_reviewed` flags.
- An English handoff documenting warnings and deferred review boundaries.

The series handoff gains 11-11 through 11-17 rows, verification summaries,
factual boundaries, and prepared Xiaohongshu packaging. Delivery completes when
all seven episodes pass their checks; publication is out of scope and stays
`published: false` in every record.
