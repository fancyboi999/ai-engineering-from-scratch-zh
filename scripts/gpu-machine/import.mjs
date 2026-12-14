import * as C from "../machine-import/core.mjs";

export const SHOWN_STEPS = 3;
export const REQUIRED = ["completed", "total_input_tokens", "total_output_tokens", "output_throughput", "median_ttft_ms", "median_tpot_ms"];

const n = (value) => Math.round(value).toLocaleString("en-US");
const ms = (value) => `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ms`;

export function runOf(record, line) {
  const where = line ? `第 ${line} 行` : "这条记录";
  if (!C.isObject(record)) throw C.fail(`${where}不是 JSON 对象。`);
  const missing = REQUIRED.filter((key) => C.finite(C.own(record, key)) === null);
  if (missing.length) throw C.fail(`${where}缺少 ${missing.join(", ")}。这里需要 SGLang 推理服务压测（--output-file）输出的一条结果记录。`);
  const info = C.own(record, "server_info");
  if (!C.isObject(info)) throw C.fail(`${where}没有 server_info 对象，无法得知 KV 缓存池大小。请对运行中的 SGLang 服务跑压测。`);
  const pool = C.finite(C.own(info, "max_total_num_tokens"));
  if (!pool || pool <= 0) throw C.fail(`${where}：server_info 缺少 max_total_num_tokens（以 token 计的 KV 缓存池大小）。`);
  const completed = C.finite(record.completed);
  if (!(completed > 0)) throw C.fail(`${where}：completed 为 ${record.completed}，没有请求完成。`);
  const warnings = [];
  const fixed = C.finite(C.own(record, "max_concurrency"));
  const measured = C.finite(C.own(record, "concurrency"));
  let users = fixed !== null && fixed > 0 ? Math.round(fixed) : null;
  if (users === null) {
    if (!(measured > 0)) throw C.fail(`${where}既没有 max_concurrency，也没有实测的 concurrency。`);
    users = Math.max(1, Math.round(measured));
    warnings.push(`这次运行设定的是请求速率，不是固定用户数。回放使用实测平均并发 ${users}。`);
  }
  const chunk = C.finite(C.own(info, "chunked_prefill_size"));
  const ttft = C.finite(record.median_ttft_ms);
  const tpot = C.finite(record.median_tpot_ms);
  const tokS = C.finite(record.output_throughput);
  if (ttft < 0 || tpot < 0 || tokS < 0) throw C.fail(`${where}里有负的时间或吞吐量。`);
  const input = Math.round(record.total_input_tokens / completed);
  const output = Math.round(record.total_output_tokens / completed);
  if (input < 1 || output < 1) throw C.fail(`${where}：每个请求的输入或输出不足 1 个 token。`);
  if (input + output > pool) warnings.push(`平均每个请求需要 ${n(input + output)} 个 token，超过 ${n(pool)} 个 token 的缓存池。请求长度必然有差异，所以回放不估算接纳数；实测数字仍然有效。`);
  const range = C.finite(C.own(record, "random_range_ratio"));
  if (C.own(record, "dataset_name") !== "random" || range !== 1) warnings.push(`这次运行的请求长度不一。回放使用平均值：输入 ${n(input)} 个 token，输出 ${n(output)} 个。`);
  if (String(C.own(record, "dataset_name") || "").includes("prefix")) warnings.push("记录没有说明 radix cache 命中了多少提示词 token，所以回放不显示前缀匹配步骤。");
  return {
    line: line || 1,
    model: C.clip(C.own(info, "served_model_name") || C.own(info, "model_path") || "未注明模型", 64),
    version: C.clip(C.own(info, "version") || "", 16),
    kvDtype: C.clip(C.own(info, "kv_cache_dtype") || "auto", 24),
    frac: C.finite(C.own(info, "mem_fraction_static")),
    radix: C.own(info, "disable_radix_cache") !== true,
    graphs: C.own(info, "disable_cuda_graph") !== true,
    pool: Math.round(pool),
    chunk: chunk && chunk > 0 ? Math.round(chunk) : null,
    users,
    completed: Math.round(completed),
    input,
    output,
    ttft: C.round(ttft, 2),
    tpot: C.round(tpot, 2),
    p99ttft: C.finite(C.own(record, "p99_ttft_ms")),
    tokS: C.round(tokS, 2),
    duration: C.finite(C.own(record, "duration")),
    warnings,
  };
}

export function simulateRun(run, gpu, cells, bandwidth) {
  const need = run.input + run.output;
  const estimated = run.pool >= need;
  const fits = estimated ? Math.floor(run.pool / need) : null;
  const running = estimated ? Math.min(run.users, fits) : run.users;
  const queued = run.users - running;
  const others = Math.max(0, running - 1);
  const events = [];
  const state = { tokens: 0, poolUsed: 0, mine: 0, reused: 0, step: 0, out: 0, chunk: 0, waiting: 0, clock: null };
  const push = (type, station, trace, fields = {}) => events.push({ index: events.length, type, station, trace, ...state, ...fields });
  push("arrive", "ingress", "来自你压测运行的一个请求到达", { lamp: "ok" });
  state.tokens = run.input;
  push("tokenize", "tokenizer", `分词器把文本转换为 ${n(run.input)} 个 token ID（本次运行的平均值）`, { lamp: "ok" });
  const othersUsed = others * need;
  state.poolUsed = othersUsed;
  if (queued > 0) {
    state.waiting = queued;
    state.poolUsed = running * need;
    push("queue", "scheduler", `${n(run.pool)} 个 token 的缓存池可容纳 ${n(fits)} 个 ${n(need)} token 的请求，因此 ${n(running)} 个运行、${n(queued)} 个等待：当前请求等待空位`, { lamp: "bad", poolFull: true });
    state.poolUsed = othersUsed;
  }
  state.waiting = 0;
  state.mine = Math.min(need, run.pool);
  state.poolUsed = estimated ? Math.min(run.pool, othersUsed + need) : run.pool;
  if (estimated) push("admit", "scheduler", `已接纳：预留 ${n(need)} 个 token，缓存池已使用 ${n(state.poolUsed)}/${n(run.pool)} 个 token（${Math.round((state.poolUsed / run.pool) * 100)}%），${n(Math.max(1, running))} 个运行中`, { lamp: queued > 0 ? "bad" : "ok" });
  else push("admit", "scheduler", `已接纳：平均每个请求需要 ${n(need)} 个 token，超过 ${n(run.pool)} 个 token 的缓存池，但运行仍然完成，所以页面不估算同时运行的请求数`, { lamp: "bad" });
  push("send", "link", `${n(run.input)} 个 token ID 传到 GPU`, { lamp: "ok" });
  const chunks = run.chunk ? Math.max(1, Math.ceil(run.input / run.chunk)) : 1;
  for (let i = 0; i < chunks; i++) {
    const size = run.chunk ? Math.min(run.chunk, run.input - i * run.chunk) : run.input;
    state.chunk = i + 1;
    push("prefill", "sms", `prefill ${chunks > 1 ? `第 ${i + 1}/${chunks} 块` : "一次完成"}：${n(size)} 个 token，key 和 value 写入缓存池`, { chunks, size, lamp: "ok" });
  }
  state.chunk = 0;
  state.out = 1;
  state.clock = run.ttft;
  push("first", "sms", `${ms(run.ttft)} 后生成首 token（你这次运行的中位数）`, { lamp: queued > 0 ? "bad" : "ok" });
  const shown = Math.min(SHOWN_STEPS, run.output - 1);
  for (let k = 1; k <= shown; k++) {
    state.step = k;
    state.out = k + 1;
    state.clock = C.round(run.ttft + k * run.tpot, 2);
    push("decode", "weights", `解码步骤 ${k}：${n(Math.max(1, running))} 个 token，每个运行中的请求一个；每步 ${ms(run.tpot)}（你这次运行的中位数）`, { lamp: "ok" });
  }
  if (run.output - 1 > shown) {
    state.step = run.output - 1;
    state.out = run.output;
    state.clock = C.round(run.ttft + (run.output - 1) * run.tpot, 2);
    push("decode-rest", "weights", `解码步骤 ${shown + 1} 到 ${run.output - 1}：同样的步骤再重复 ${n(run.output - 1 - shown)} 次`, { lamp: "ok" });
  }
  push("detok", "detok", `解码器把 ${n(run.output)} 个 token ID 转回文本`, { lamp: "ok" });
  const status = queued > 0 ? "queued" : "served";
  let summary = "请求无需等待即可运行。";
  if (!estimated) summary = "平均请求大于缓存池，所以页面不估算接纳数。";
  else if (status === "queued") summary = `${n(run.pool)} 个 token 的缓存池可容纳 ${n(fits)} 个请求，因此 ${n(queued)}/${n(run.users)} 个请求需要等待。`;
  const text = `${summary}你的运行：输出 ${run.tokS.toLocaleString("en-US")} tok/s，首 token 中位耗时 ${ms(run.ttft)}，每 token 中位耗时 ${ms(run.tpot)}，共 ${n(run.completed)} 个请求。`;
  const outcome = { status, flags: status === "queued" ? ["queued"] : [], measured: true, text };
  state.poolUsed = othersUsed;
  state.mine = 0;
  push("exit", "ingress", `结果：${status === "queued" ? "排队等待" : "已响应"}，全部 ${n(run.users)} 个用户合计输出 ${run.tokS.toLocaleString("en-US")} tok/s`, { outcome, lamp: status === "served" ? "ok" : "bad" });
  const point = { x: run.users, tokS: run.tokS, ttft: run.ttft, tpot: run.tpot };
  const admission = { need, fits, running, queued, users: run.users, matched: 0, prefixFits: null, used: Math.min(run.pool, running * need), input: run.input, output: run.output, own: need };
  const decode = { tokensPerStep: Math.max(1, running), weightsGB: null, kvGB: null, readGB: null, floorMs: null, tpot: run.tpot, share: null, effectiveGBs: null, basis: "记录里没有权重大小，所以页面不把单步时间拆成权重读取和计算", bandwidth };
  const memory = { totalGiB: null, weightsGiB: null, kvGiB: null, restGiB: null, cells, weightCells: 0, kvCells: cells, restCells: 0 };
  const sim = {
    config: { gpu, dtype: run.kvDtype, frac: run.frac === null ? "" : String(run.frac), graphs: run.graphs, workload: "unique", users: run.users, shared: 0, radix: run.radix, clock: "cool" },
    events,
    outcome,
    run: null,
    point,
    pool: run.pool,
    memory,
    admission,
    decode,
    launch: null,
    imported: run,
    totals: { steps: events.length, chunks, prefill: run.input, pool: run.pool, running, queued, usage: C.round(admission.used / run.pool, 3), tokS: run.tokS, ttft: run.ttft, tpot: run.tpot, share: null },
  };
  sim.serve = { machine: gpu, model: run.model, prefillTokens: run.input, prefillChunks: chunks, decodeTokens: run.output, tokensPerStep: decode.tokensPerStep, kvPagesUsed: admission.used, kvPagesTotal: run.pool, kvPageTokens: 1, running, waiting: queued, weightReadShare: null, computeShare: null, bandwidthGBs: null, peakGBs: bandwidth, stepMs: run.tpot, firstTokenMs: run.ttft, tokS: run.tokS, source: `你的文件，第 ${run.line} 行` };
  return sim;
}

export function parse(raw) {
  const parsed = C.parseAny(C.nonFiniteToNull(C.normalize(raw)));
  let records;
  if (parsed.kind === "lines") records = parsed.records;
  else if (Array.isArray(parsed.value)) records = parsed.value.map((value, i) => ({ line: null, value, item: i + 1 }));
  else records = [{ line: null, value: parsed.value }];
  if (!records.length) throw C.fail("文件里是一个空列表。");
  if (C.isObject(records[0].value) && Array.isArray(C.own(records[0].value, "resourceSpans"))) throw C.fail("这是 OpenTelemetry trace。请在 agent 机器页面载入；这台机器读取的是推理服务压测结果。");
  const runs = records.map((record) => runOf(record.value, record.line));
  const chosen = runs[runs.length - 1];
  const warnings = chosen.warnings.slice();
  if (runs.length > 1) warnings.unshift(`文件包含 ${runs.length} 条压测记录。回放最后一条（并发 ${chosen.users}）。`);
  return { kind: "gpu-run", runs: runs.length, run: chosen, warnings };
}
