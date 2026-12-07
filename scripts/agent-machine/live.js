const svg = document.querySelector("[data-am-svg]");
const layer = svg.querySelector("[data-layer]");
const stage = document.querySelector("[data-am-stage]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const P = D.P;
const V = D.V;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ZERO = [0, 0, 0];

const nodes = {};
const meta = {};
D.items.forEach((item) => {
  meta[item.id] = item;
  nodes[item.id] = layer.querySelector(`:scope > g[data-i="${item.id}"]`);
});
const live = (name) => svg.querySelector(`[data-live="${name}"]`);

function trackAt(s) {
  const L = D.LOOP;
  const u = ((s % L) + L) % L;
  const i = Math.floor(u);
  const f = u - i;
  const a = D.track[i];
  const b = D.track[(i + 1) % D.track.length];
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), 0];
}

const RIG = D.RIG;
const STOP = {
  intake: D.STOPS.intake,
  memory: D.STOPS.memory,
  retrieval: D.STOPS.retrieval,
  model: D.STOPS.model,
  tools: D.STOPS.tools,
  verifier: D.STOPS.verifier,
  exit: D.STOPS.exit,
};
const SLOT = D.slots;
const TRAY_AT = [0, D.TRAY.y + D.TRAY.d / 2, D.TRAY.z];
const HOME_Y = D.TRACK.y;
const GH = D.GRIP_HOME;
const CARRY = 56;
const SLIP_CARRY = 46;
const CARD_HANG = D.RACK.h + 1.2;

function freshPose(config) {
  return {
    s: STOP.exit + 40,
    drawer: 0,
    rY: HOME_Y,
    rZ: GH,
    tY: HOME_Y,
    tZ: GH,
    mZ: 0,
    bolt: 0,
    crank: 0,
    timer: 0,
    flags: [0, 0, 0],
    varm: config.verification ? 0 : 16,
    plunger: 0,
    needle: 0,
    latch: 0,
    lock: config.retrieval ? 0 : 1,
    calc: "     0",
    cards: Array.from({ length: SLOT.length }, () => ({ vis: false, kind: "plain", at: "rack", w: [0, 0, 0], off: [0, 0, 0] })),
    slip: { vis: false, at: "tray", w: [0, 0, 0], off: [0, 0, 0], stamp: false },
    hot: [],
  };
}

const carriageAt = (pose) => trackAt(pose.s);
const gripR = (pose) => [RIG.retrieval.x, pose.rY, pose.rZ];
const gripT = (pose) => [RIG.tools.x, pose.tY, pose.tZ];
function cardAnchor(pose, i) {
  const card = pose.cards[i];
  if (card.at === "rack") return add(carriageAt(pose), [0, SLOT[i].y, SLOT[i].z]);
  if (card.at === "r") return add(gripR(pose), card.off);
  if (card.at === "t") return add(gripT(pose), card.off);
  return card.w;
}
function slipAnchor(pose) {
  const slip = pose.slip;
  if (slip.at === "tray") return add(carriageAt(pose), TRAY_AT);
  if (slip.at === "t") return add(gripT(pose), slip.off);
  return slip.w;
}
function nextS(from, stop) {
  const L = D.LOOP;
  let target = stop;
  while (target < from - 0.01) target += L;
  return target;
}

function getPath(obj, path) {
  return path.split(".").reduce((value, key) => value[key], obj);
}
function setPath(obj, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((v, key) => v[key], obj)[last] = value;
}
const clone = (value) => (Array.isArray(value) ? value.slice() : value);

function beatsFor(sim) {
  const beats = [];
  let context = [];
  const slotOf = (id) => context.indexOf(id);
  const travel = (stop, hot = ["carriage"]) => beats.push({ d: "travel", stop, hot });
  const b = (d, to, extra = {}) => beats.push({ d, to, ...extra });
  sim.events.forEach((ev, index) => {
    const before = context;
    context = ev.context.slice();
    const added = context.filter((id) => !before.includes(id));
    const mark = beats.length;
    const kindOf = (id) => (id.startsWith("req") ? "request" : id.startsWith("mem") ? "memory" : id.startsWith("inv") || id.startsWith("doc") ? "doc" : id.startsWith("res") ? "result" : id.startsWith("err") ? "tool-error" : id.startsWith("fb") ? "feedback" : "plain");
    if (before.some((id, i) => context[i] !== id && context.includes(id))) {
      b(0.01, {}, { start: (pose) => relayout(pose, context, kindOf) });
    }
    const chute = (id, from, lip, hot) => {
      const i = slotOf(id);
      b(0.25, {}, { start: (pose) => Object.assign(pose.cards[i], { vis: true, kind: kindOf(id), at: "world", w: from.slice() }), hot });
      b(0.75, (pose) => ({ [`cards.${i}.w`]: [carriageAt(pose)[0], lip[1], lip[2]] }), { hot });
      b(0.45, (pose) => ({ [`cards.${i}.w`]: add(carriageAt(pose), [0, SLOT[i].y, SLOT[i].z]) }), { end: (pose) => (pose.cards[i].at = "rack"), hot });
    };
    switch (ev.type) {
      case "intake": {
        travel(STOP.intake);
        if (!added.length) break;
        const i = slotOf(added[0]);
        chute(added[0], [RIG.intake.from[0], RIG.intake.from[1] + SLOT[i].y, RIG.intake.from[2]], [0, trackAt(STOP.intake)[1] + SLOT[i].y, RIG.intake.lip[2]], [`card${i}`]);
        break;
      }
      case "memory": {
        travel(STOP.memory);
        if (!added.length) break;
        const i = slotOf(added[0]);
        chute(added[0], [RIG.memory.from[0], trackAt(STOP.memory)[1] + SLOT[i].y, RIG.memory.from[2]], [0, trackAt(STOP.memory)[1] + SLOT[i].y, RIG.memory.lip[2]], [`card${i}`]);
        break;
      }
      case "retrieve-off": {
        travel(STOP.retrieval);
        b(0.35, { drawer: 1.6 }, { hot: ["lockout", "drawer"] });
        b(0.35, { drawer: 0 }, { hot: ["lockout", "drawer"] });
        b(0.4, {}, { hot: ["lockout"] });
        break;
      }
      case "retrieve": {
        travel(STOP.retrieval);
        const ids = added;
        const slots = ids.map(slotOf).filter((i) => i >= 0);
        if (!slots.length) break;
        const R = RIG.retrieval;
        const hot = ["rhead", "rgrip", "drawer", ...slots.map((i) => `card${i}`)];
        b(0.55, { drawer: R.open }, { hot: ["drawer"] });
        b(0.6, { rY: R.cardsY }, {
          hot,
          start: (pose) =>
            slots.forEach((i, n) =>
              Object.assign(pose.cards[i], { vis: true, kind: "doc", at: "world", w: [R.x, R.cardsY - n * D.RACK.pitch, R.drawers[1][0] + 4] }),
            ),
        });
        b(0.45, { rZ: R.drawers[1][0] + 4 + CARD_HANG }, { hot });
        b(0.5, { rZ: CARRY }, { hot, start: (pose) => slots.forEach((i, n) => Object.assign(pose.cards[i], { at: "r", off: [0, -n * D.RACK.pitch, -CARD_HANG] })) });
        b(0.75, (pose) => ({ rY: carriageAt(pose)[1] + SLOT[slots[0]].y, drawer: 0 }), { hot });
        b(0.5, { rZ: SLOT[slots[0]].z + CARD_HANG }, { hot });
        b(0.45, { rZ: GH }, { hot: ["rhead", "rgrip"], start: (pose) => slots.forEach((i) => (pose.cards[i].at = "rack")) });
        b(0.4, { rY: HOME_Y }, { hot: ["rhead"] });
        break;
      }
      case "model": {
        travel(STOP.model);
        b(0.4, { mZ: -7 }, { hot: ["mhead"] });
        b(0.65, {}, { hot: ["mhead", "lamp"] });
        b(0.45, { mZ: 0 }, { hot: ["mhead", "slip"], start: (pose) => Object.assign(pose.slip, { vis: true, at: "tray", stamp: false }) });
        break;
      }
      case "schema": {
        travel(STOP.tools);
        const T = RIG.tools;
        const hot = ["thead", "tgrip", "slip", "schema"];
        b(0.55, (pose) => ({ tY: carriageAt(pose)[1] + TRAY_AT[1] }), { hot });
        b(0.4, { tZ: TRAY_AT[2] + 3.9 }, { hot });
        b(0.4, { tZ: SLIP_CARRY + 3.6 }, { hot, start: (pose) => Object.assign(pose.slip, { at: "t", off: [0, 0, -3.6] }) });
        b(0.7, { tY: T.gaugeY }, { hot });
        if (ev.ok) {
          b(0.4, { tZ: T.gaugeZ + 1.4 }, { hot });
          b(0.4, { tZ: SLIP_CARRY + 3.6 }, { hot });
        } else {
          b(0.35, { tZ: T.gaugeZ + 5 }, { hot });
          b(0.12, { tZ: T.gaugeZ + 6.4 }, { hot });
          b(0.12, { tZ: T.gaugeZ + 5 }, { hot });
          b(0.35, { tZ: SLIP_CARRY + 3.6 }, { hot, end: (pose) => (pose.slip.vis = false) });
        }
        break;
      }
      case "permit": {
        const T = RIG.tools;
        const hot = ["thead", "tgrip", "slip", "bolt", "permit"];
        b(0.45, { tY: T.boltY + 7.4 }, { hot });
        if (ev.ok) {
          b(0.4, { bolt: 1 }, { hot });
          b(0.5, { tY: T.boltY - 6 }, { hot });
        } else {
          b(0.18, { tY: T.boltY + 6.2 }, { hot });
          b(0.18, { tY: T.boltY + 7.4 }, { hot });
          b(0.4, {}, { hot, end: (pose) => (pose.slip.vis = false) });
        }
        break;
      }
      case "execute":
      case "timeout":
      case "tool-error": {
        const T = RIG.tools;
        if (ev.attempt === 1) {
          b(0.5, { tY: T.slotY }, { hot: ["thead", "tgrip", "slip"] });
          b(0.4, { tZ: T.slotZ + 1.2 }, { hot: ["thead", "tgrip", "slip"], end: (pose) => (pose.slip.vis = false) });
          b(0.3, { tZ: T.slotZ + 6 }, { hot: ["calculator"] });
        }
        if (ev.type === "execute") {
          b(0.9, (pose) => ({ crank: pose.crank + Math.PI * 4 }), { hot: ["calculator"], tick: (pose, t) => (pose.calc = spin(t, ev.result)) });
          b(0.3, {}, { hot: ["calculator"], start: (pose) => (pose.calc = calcText(ev.result)) });
        } else if (ev.type === "timeout") {
          b(0.5, (pose) => ({ crank: pose.crank + Math.PI * 0.6 }), { hot: ["calculator", "timer"] });
          b(1.3, { timer: 1 }, { hot: ["timer"] });
          b(0.35, {}, { hot: ["retries"], start: (pose) => (pose.flags[Math.min(ev.attempt, 3) - 1] = 1) });
        } else {
          b(0.5, (pose) => ({ crank: pose.crank + Math.PI * 0.6 }), { hot: ["calculator"] });
          b(0.35, {}, { hot: ["retries"], start: (pose) => (pose.flags[Math.min(ev.attempt, 3) - 1] = 1) });
        }
        break;
      }
      case "backoff": {
        b(0.55, { timer: 0 }, { hot: ["timer"] });
        b(0.25, {}, { hot: ["retries"] });
        break;
      }
      case "observe": {
        const id = added[0];
        const i = id === undefined ? -1 : slotOf(id);
        if (i < 0) break;
        if (ev.observation === "feedback") {
          const Vf = RIG.verifier;
          b(0.3, { plunger: 0 }, { hot: ["verifier"], start: (pose) => (pose.slip.vis = false) });
          const y = carriageAt({ s: STOP.verifier })[1] + SLOT[i].y;
          b(0.25, {}, { hot: [`card${i}`], start: (pose) => Object.assign(pose.cards[i], { vis: true, kind: "feedback", at: "world", w: [Vf.feed[0], y, Vf.feed[2]] }) });
          b(0.7, { [`cards.${i}.w`]: [Vf.lip[0] - 2, y, Vf.lip[2] - 0.6] }, { hot: [`card${i}`] });
          b(0.45, (pose) => ({ [`cards.${i}.w`]: add(carriageAt(pose), [0, SLOT[i].y, SLOT[i].z]) }), { hot: [`card${i}`], end: (pose) => (pose.cards[i].at = "rack") });
          break;
        }
        const T = RIG.tools;
        const source = { result: [T.slotY, T.slotZ - 2], failed: [T.slotY, T.slotZ - 2], schema: [T.gaugeY, T.gaugeZ - 3], denied: [T.boltY + 7.4, SLIP_CARRY - 1] }[ev.observation];
        const hot = ["thead", "tgrip", `card${i}`];
        b(0.45, { tY: source[0], tZ: source[1] + CARD_HANG }, { hot, start: (pose) => Object.assign(pose.cards[i], { vis: true, kind: kindOf(id), at: "world", w: [T.x, source[0], source[1]] }) });
        b(0.55, { tZ: CARRY, bolt: 0 }, { hot, start: (pose) => Object.assign(pose.cards[i], { at: "t", off: [0, 0, -CARD_HANG] }) });
        b(0.9, (pose) => ({ tY: carriageAt(pose)[1] + SLOT[i].y }), { hot });
        b(0.5, { tZ: SLOT[i].z + CARD_HANG }, { hot });
        b(0.45, { tZ: GH }, { hot: ["thead", "tgrip"], start: (pose) => (pose.cards[i].at = "rack") });
        b(0.4, { tY: HOME_Y }, { hot: ["thead"] });
        break;
      }
      case "verify": {
        travel(STOP.verifier);
        const hot = ["plunger", "varm", "slip"];
        b(0.5, { plunger: -16.6 }, { hot });
        b(0.6, { needle: needleOf(ev.verdict) }, { hot });
        b(0.3, {}, { hot, start: (pose) => (pose.slip.stamp = ev.verdict.ok) });
        if (ev.verdict.ok) b(0.4, { plunger: 0, needle: 0 }, { hot });
        break;
      }
      case "bypass": {
        travel(STOP.verifier);
        b(0.6, {}, { hot: ["varm", "slip"] });
        break;
      }
      case "exit": {
        travel(STOP.exit);
        const E = RIG.exit;
        const hot = ["latch", "slip", "exit"];
        if (ev.outcome.proposal) {
          b(0.35, { latch: -3 }, { hot });
          b(0.3, (pose) => ({ "slip.w": add(carriageAt(pose), [0, TRAY_AT[1] + 4, TRAY_AT[2] - 2]) }), { hot, start: (pose) => Object.assign(pose.slip, { at: "world", w: add(carriageAt(pose), TRAY_AT) }) });
          b(0.7, { "slip.w": [E.ex, E.ey + 30, 5] }, { hot });
          b(0.5, { "slip.w": [E.ex, E.ey + 52, 3.2], latch: 0 }, { hot });
        } else {
          b(0.6, {}, { hot: ["carriage"] });
        }
        break;
      }
      case "limit": {
        b(0.9, {}, { hot: ["lamp"] });
        break;
      }
      case "span": {
        if (ev.at && STOP[ev.at] !== undefined) travel(STOP[ev.at]);
        b(0.5, {}, { hot: ev.at === "retrieval" ? ["drawer"] : [] });
        break;
      }
      default:
        b(0.3, {});
    }
    if (beats.length === mark) b(0.2, {});
    beats[mark].event = index;
    beats[mark].first = true;
  });
  return beats;
}

function relayout(pose, context, kindOf) {
  pose.cards.forEach((card, i) => {
    const id = context[i];
    card.vis = Boolean(id);
    card.at = "rack";
    if (id) card.kind = kindOf(id);
  });
}

function needleOf(verdict) {
  if (verdict.ok) return 0;
  if (verdict.code === "unsupported" || verdict.code === "uncited") return 1;
  return Math.max(-1, Math.min(1, (verdict.delta || 0) / 8));
}
const money = (n) => n.toLocaleString("en-US");
function calcText(result) {
  return (" " + money(result.diff)).slice(-6).padStart(6, " ");
}
function spin(t, result) {
  if (t > 0.92) return calcText(result);
  const n = Math.floor(t * 40);
  return String((n * 7919) % 999999).padStart(6, " ");
}

const state = {
  config: M.decode(location.search),
  sim: null,
  imported: null,
  beats: [],
  bi: 0,
  bt: 0,
  pose: null,
  playing: false,
  stopAt: -1,
  speed: 1,
  done: false,
  shown: -1,
  trace: [],
  explode: { target: 0, shares: {} },
  selected: null,
};
D.ASSEMBLIES.forEach((asm) => (state.explode.shares[asm] = { x: 0, v: 0 }));

function load(config, { autoplay = false } = {}) {
  state.config = M.configOf(config);
  state.imported = null;
  state.sim = M.simulate(state.config);
  start(autoplay);
  writeUrl();
}

function loadImported(sim, name, { autoplay = true } = {}) {
  state.imported = { sim, name };
  state.sim = sim;
  start(autoplay);
}

function restart() {
  if (state.imported) loadImported(state.imported.sim, state.imported.name, { autoplay: false });
  else load(state.config);
}

function start(autoplay) {
  state.beats = beatsFor(state.sim);
  state.pose = freshPose(state.sim.config);
  state.bi = 0;
  state.bt = 0;
  state.done = false;
  state.shown = -1;
  state.trace = [];
  state.stopAt = -1;
  syncControls();
  renderImport();
  renderPanels(null);
  draw();
  if (autoplay) play();
  else pause();
}

function beatDuration(beat) {
  if (beat.d === "travel") {
    const from = state.pose.s;
    const to = nextS(from, beat.stop);
    beat._to = to;
    return to - from < 0.5 ? 0.05 : 0.35 + (to - from) / 150;
  }
  return beat.d;
}
function beginBeat(beat) {
  beat._dur = beatDuration(beat);
  if (beat.first) onEvent(beat.event);
  if (beat.start) beat.start(state.pose);
  const to = beat.d === "travel" ? { s: beat._to } : typeof beat.to === "function" ? beat.to(state.pose) : beat.to || {};
  beat._target = to;
  beat._from = {};
  for (const key of Object.keys(to)) beat._from[key] = clone(getPath(state.pose, key));
  state.pose.hot = beat.hot || [];
}
function applyBeat(beat, t) {
  const e = ease(t);
  for (const [key, target] of Object.entries(beat._target)) {
    const from = beat._from[key];
    setPath(state.pose, key, Array.isArray(target) ? target.map((v, i) => lerp(from[i], v, e)) : lerp(from, target, e));
  }
  if (beat.tick) beat.tick(state.pose, t);
}
function endBeat(beat) {
  applyBeat(beat, 1);
  if (beat.end) beat.end(state.pose);
}

function advance(dt) {
  let left = dt;
  while (left > 0 && state.bi < state.beats.length) {
    const beat = state.beats[state.bi];
    if (state.bt === 0 && !beat._begun) {
      if (state.stopAt >= 0 && beat.first && beat.event > state.stopAt) {
        state.playing = false;
        state.stopAt = -1;
        syncButtons();
        return;
      }
      beginBeat(beat);
      beat._begun = true;
    }
    const remaining = beat._dur - state.bt;
    if (left >= remaining) {
      endBeat(beat);
      left -= remaining;
      state.bi += 1;
      state.bt = 0;
    } else {
      state.bt += left;
      applyBeat(beat, state.bt / beat._dur);
      left = 0;
    }
  }
  if (state.bi >= state.beats.length && !state.done) {
    state.done = true;
    state.playing = false;
    state.pose.hot = ["slip"];
    renderPanels(state.sim.events.length - 1, true);
    syncButtons();
  }
}

function onEvent(index) {
  const ev = state.sim.events[index];
  state.shown = index;
  state.trace.push(ev);
  renderPanels(index);
  announce(ev);
}

const explodeVec = (asm) => mul(D.EXPLODE[asm] || ZERO, state.explode.shares[asm] ? state.explode.shares[asm].x : 0);
let lastOrder = "";
const drawerCache = new Map();

function draw() {
  const pose = state.pose;
  const C = carriageAt(pose);
  const T = {};
  const ex = (asm) => explodeVec(asm);
  for (const item of D.items) T[item.id] = ex(item.asm);
  T.carriage = add(C, ex("carriage"));
  pose.cards.forEach((card, i) => {
    const anchor = cardAnchor(pose, i);
    T[`card${i}`] = add(sub(anchor, [0, SLOT[i].y, SLOT[i].z]), card.at === "rack" ? ex("carriage") : ZERO);
  });
  T.slip = add(sub(slipAnchor(pose), TRAY_AT), pose.slip.at === "tray" ? ex("carriage") : ZERO);
  T.rhead = add([0, pose.rY - HOME_Y, 0], ex("retrieval"));
  T.rgrip = add([0, pose.rY - HOME_Y, pose.rZ - GH], ex("retrieval"));
  T.thead = add([0, pose.tY - HOME_Y, 0], ex("tools"));
  T.tgrip = add([0, pose.tY - HOME_Y, pose.tZ - GH], ex("tools"));
  T.mhead = add([0, 0, pose.mZ], ex("model"));
  T.bolt = add([pose.bolt * 9.5, 0, 0], ex("tools"));
  T.varm = add([0, 0, pose.varm], ex("verifier"));
  T.plunger = add([0, 0, pose.varm + pose.plunger], ex("verifier"));
  T.latch = add([0, 0, pose.latch], ex("exit"));
  T.lockout = add([0, 0, (1 - pose.lock) * 18], ex("retrieval"));

  const keyed = D.items.map((item) => [item.id, item.key + dot(T[item.id], V)]);
  keyed.sort((a, b) => a[1] - b[1]);
  const order = keyed.map((entry) => entry[0]).join(",");
  for (const item of D.items) {
    const t = T[item.id];
    const node = nodes[item.id];
    const text = t[0] || t[1] || t[2] ? K.translateAlong(P, t) : "";
    if (node._t !== text) {
      if (text) node.setAttribute("transform", text);
      else node.removeAttribute("transform");
      node._t = text;
    }
  }
  if (order !== lastOrder) {
    const fragment = document.createDocumentFragment();
    keyed.forEach(([id]) => fragment.appendChild(nodes[id]));
    layer.appendChild(fragment);
    lastOrder = order;
  }

  pose.cards.forEach((card, i) => {
    const group = live(`card${i}`);
    const display = card.vis ? "" : "无";
    if (group.style.display !== display) group.style.display = display;
    if (group._kind !== card.kind) {
      group.querySelectorAll("[data-tab]").forEach((tab) => (tab.style.display = tab.dataset.tab === card.kind ? "" : "none"));
      group._kind = card.kind;
    }
  });
  const slip = live("slip");
  slip.style.display = pose.slip.vis ? "" : "无";
  slip.querySelector("[data-stamp]").style.display = pose.slip.stamp ? "" : "无";

  const rod = (tag, z) => {
    const x = tag === "r" ? RIG.retrieval.x : RIG.tools.x;
    live(`${tag}rod`).setAttribute("d", K.segment([x, HOME_Y, D.GANTRY_Z - 8 - (z - GH)], [x, HOME_Y, GH + 2.6], P));
  };
  rod("r", pose.rZ);
  rod("t", pose.tZ);

  const open = Math.round(pose.drawer * 4) / 4;
  const drawer = live("drawer");
  if (drawer._open !== open) {
    if (!drawerCache.has(open)) drawerCache.set(open, drawerSvg(open));
    drawer.innerHTML = drawerCache.get(open);
    drawer._open = open;
  }
  const lock = live("lockout");
  lock.style.opacity = String(pose.lock);

  const Tl = RIG.tools;
  const [cx, cy, cz] = Tl.crank;
  live("crank").setAttribute("d", K.segment([cx, cy, cz], [cx, cy + Math.cos(pose.crank) * 4.4, cz + Math.sin(pose.crank) * 4.4], P));
  const ta = pose.timer * Math.PI * 1.8;
  live("timer").setAttribute("d", K.lineOnTop(Tl.timer, [Tl.timer[0] + Math.sin(ta) * 4.8, Tl.timer[1] - Math.cos(ta) * 4.8], Tl.flagsZ + 7.2, P));
  pose.flags.forEach((flag, i) => {
    const node = live(`flag${i}`);
    node.style.opacity = String(flag);
  });
  const na = pose.needle * Math.PI * 0.72;
  const dial = RIG.verifier.dial;
  live("vneedle").setAttribute("d", K.lineOnTop(dial, [dial[0] + Math.sin(na) * 7.6, dial[1] - Math.cos(na) * 7.6], RIG.verifier.dialZ, P));
  setText("calc", pose.calc);

  const ev = state.shown >= 0 ? state.sim.events[state.shown] : null;
  const steps = ev ? ev.index + 1 : 0;
  const odo = String(steps).padStart(5, "0");
  for (let i = 0; i < 5; i++) setText(`odo${i}`, odo[i]);
  setText("laps", "L" + (ev ? ev.laps : 0));
  const clock = ev ? ev.clock : 0;
  const ca = (clock / (state.imported ? Math.max(1, state.sim.totals.clock) : 12000)) * Math.PI * 2;
  const cd = RIG.clock;
  live("clock").setAttribute("d", K.lineOnTop([cd.x - Math.sin(ca) * 2.5, cd.y + Math.cos(ca) * 2.5], [cd.x + Math.sin(ca) * 10.5, cd.y - Math.cos(ca) * 10.5], cd.z, P));
  const turns = ev ? ev.turn : 0;
  const turnMax = state.imported ? Math.max(1, state.sim.totals.turns) : 4;
  const qa = -Math.PI / 2 - Math.PI * 0.4 + (Math.min(turns, turnMax) * Math.PI * 0.8) / turnMax + Math.PI / 2;
  const q = RIG.quad;
  live("turns").setAttribute("d", K.lineOnTop([q.x, q.y], [q.x + Math.sin(qa) * 6, q.y - Math.cos(qa) * 6], q.z, P));
  const cores = state.explode.shares.model.x;
  live("mcore").style.opacity = String(Math.min(1, cores * 1.6));
  live("ccore").style.opacity = String(Math.min(1, state.explode.shares.controller.x * 1.6));
  drawTape();

  const hot = new Set(pose.hot);
  if (state.selected) D.items.forEach((item) => item.asm === state.selected && hot.add(item.id));
  for (const id of Array.from(hot)) if (meta[id] && nodes[`tag-${meta[id].asm}`]) hot.add(`tag-${meta[id].asm}`);
  for (const item of D.items) {
    const on = hot.has(item.id);
    const node = nodes[item.id];
    if (on !== node._hot) {
      if (on) node.setAttribute("data-hot", "");
      else node.removeAttribute("data-hot");
      node._hot = on;
    }
  }
  if (!hot.size && state.selected === null && pose.cards[0].vis) nodes.card0.setAttribute("data-hot", "");
}

function setText(name, value) {
  const node = live(name);
  if (node && node.textContent !== value) node.textContent = value;
}

function drawerSvg(open) {
  const R = RIG.retrieval;
  const cab = R.cab;
  const face = R.face;
  const [z0, z1] = R.drawers[1];
  const box = (x0, y0, za, x1, y1, zb, tone, r = 0.4) => K.solidSvg(K.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r }, za, zb - za, P, r ? 3 : 1), { tone });
  const out = [];
  const yF = face + open;
  if (open > 0.4) {
    out.push(box(cab.x + 4, face - 0.2, z0 + 0.6, cab.x + cab.w - 4, yF, z1 - 1.5, "lo", 0));
    const tops = [];
    for (let i = 0; i < 7; i++) {
      const y = yF - 2 - i * 2.6;
      if (y < face + 0.8) break;
      tops.push(K.lineOnTop([cab.x + 7, y], [cab.x + cab.w - 7, y], z1 - 2.2, P));
    }
    out.push(K.lineSvg(tops.join(""), { tone: "mid" }));
  }
  out.push(box(cab.x + 3, yF, z0, cab.x + cab.w - 3, yF + 1.2, z1, "mid"));
  const cx = cab.x + cab.w / 2;
  out.push(box(cx - 7, yF + 1.2, z1 - 6.4, cx + 7, yF + 1.7, z1 - 2.4, "lo", 0));
  out.push(box(cx - 5, yF + 1.2, z0 + 2.6, cx + 5, yF + 3.6, z0 + 4.4, "hi", 0.6));
  return out.join("");
}

function drawTape() {
  const tape = live("tape");
  const key = state.trace.length;
  if (tape._key === key) return;
  tape._key = key;
  const Pr = RIG.printer;
  const lines = state.trace.slice(-6).reverse();
  tape.innerHTML = lines
    .map((ev, n) => {
      const y = Pr.t0 + 4.6 + n * 5;
      if (y > Pr.t1 - 1) return "";
      const text = `${String(ev.index + 1).padStart(2, "0")} ${ev.type}`;
      return `<text class="iso-face-text" data-tone="${n === 0 ? "hi" : "mid"}" transform="${K.topMatrix([Pr.x0, y], 0.32, P, "x")}" font-size="3">${text}</text>`;
    })
    .join("");
}

let frame = 0;
let last = 0;
let visible = true;
function tick(now) {
  if (state.recording) {
    frame = 0;
    last = 0;
    return;
  }
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  if (state.playing) advance(dt * state.speed * (still.matches ? 40 : 1));
  const moving = stepExplode(dt);
  draw();
  frame = visible && (state.playing || moving) ? requestAnimationFrame(tick) : 0;
  if (!frame) last = 0;
}
function kick() {
  if (!frame && visible) {
    last = 0;
    frame = requestAnimationFrame(tick);
  }
}
new IntersectionObserver((entries) => {
  visible = entries[entries.length - 1].isIntersecting;
  if (visible) kick();
}, { rootMargin: "120px 0px" }).observe(stage);

const SPRING = { stiffness: 64, damping: 14.2, stagger: 0.04 };
function stepExplode(dt) {
  let moving = false;
  const order = state.explode.target ? D.ASSEMBLIES : D.ASSEMBLIES.slice().reverse();
  order.forEach((asm, index) => {
    const share = state.explode.shares[asm];
    const delay = index * SPRING.stagger;
    share.wait = share.wait === undefined ? 0 : share.wait;
    if (share.goal !== state.explode.target) {
      share.goal = state.explode.target;
      share.wait = delay;
    }
    if (share.wait > 0) {
      share.wait -= dt;
      moving = true;
      return;
    }
    if (still.matches) {
      share.x = share.goal;
      share.v = 0;
      return;
    }
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      share.v += (SPRING.stiffness * (share.goal - share.x) - SPRING.damping * share.v) * h;
      share.x += share.v * h;
    }
    if (Math.abs(share.goal - share.x) < 5e-4 && Math.abs(share.v) < 5e-4) {
      share.x = share.goal;
      share.v = 0;
    } else moving = true;
  });
  return moving;
}

function play() {
  if (state.done) restart();
  state.stopAt = -1;
  state.playing = true;
  state.explode.target = 0;
  syncButtons();
  kick();
}
function pause() {
  state.playing = false;
  syncButtons();
  kick();
}
function step() {
  if (state.done) restart();
  state.explode.target = 0;
  state.stopAt = state.shown + 1;
  state.playing = true;
  syncButtons();
  kick();
}

const BREAK_ORDER = [
  { label: "检索", config: { retrieval: false } },
  { label: "校验（同时让工具始终超时）", config: { verification: false, fault: "timeout-always" } },
  { label: "工具访问", config: { tools: false } },
  { label: "工具调用 schema", config: { fault: "malformed" } },
];
let breakIndex = 0;
function breakOne() {
  const choice = BREAK_ORDER[breakIndex % BREAK_ORDER.length];
  breakIndex += 1;
  load({ ...M.DEFAULTS, ...choice.config }, { autoplay: true });
  flash(`已禁用${choice.label}，重放同一请求。`);
}
function repair() {
  load(M.DEFAULTS, { autoplay: true });
  flash("已恢复所有依赖，重放同一请求。");
}
function toggleExplode() {
  state.explode.target = state.explode.target ? 0 : 1;
  if (state.explode.target) state.playing = false;
  syncButtons();
  kick();
}

function syncControls() {
  const c = state.config;
  $("#am-retrieval").checked = c.retrieval;
  $("#am-tools").checked = c.tools;
  $("#am-verify").checked = c.verification;
  $("#am-fault").value = c.fault;
}
function syncButtons() {
  const run = $("[data-am-run]");
  run.textContent = state.playing ? "暂停" : state.done ? "再次运行" : state.shown >= 0 ? "继续" : "运行";
  run.setAttribute("aria-pressed", String(state.playing));
  $("[data-am-explode]").setAttribute("aria-pressed", String(Boolean(state.explode.target)));
  $("[data-am-explode]").textContent = state.explode.target ? "收起" : "展开";
}
function writeUrl() {
  const query = M.encode(state.config);
  const url = location.pathname + (query ? "?" + query : "") + location.hash;
  history.replaceState(null, "", url);
}
let flashTimer = 0;
function flash(text) {
  const node = $("[data-am-flash]");
  node.textContent = text;
  node.dataset.on = "";
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => delete node.dataset.on, 3200);
}
const politely = $("[data-am-live]");
function announce(ev) {
  if (ev.type === "exit") politely.textContent = "运行结束：" + M.STATUS_LABEL[ev.outcome.status] + "。" + ev.outcome.text;
}

const STAGE_NAMES = {
  intake: "入口：请求卡片进入",
  memory: "记忆：已加载保存的偏好",
  retrieve: "检索：从文件柜取出账单",
  "retrieve-off": "检索：已禁用，没有文档",
  model: "模型：读取上下文，提出下一步",
  schema: "schema 检查：检查工具调用",
  permit: "权限锁：是否允许执行工具？",
  execute: "工具：计算器运行",
  timeout: "工具：计时结束仍未响应",
  backoff: "重试：等待后再次尝试",
  observe: "观察：结果返回上下文",
  verify: "校验器：根据证据重算",
  bypass: "校验器：已关闭，未经检查",
  limit: "运行时：达到轮次上限",
  exit: "出口：答案与执行轨迹离开机器",
};

const IMPORT_STAGES = {
  intake: "入口：执行轨迹的顶层 span",
  memory: "记忆：一个记忆 span",
  retrieve: "检索：一个检索 span",
  model: "模型：一次模型调用 span",
  execute: "工具：成功的工具 span",
  timeout: "工具：超时的工具 span",
  "tool-error": "工具：失败的工具 span",
  backoff: "重试：同一工具再次运行前的间隔",
  observe: "观察：返回上下文",
  verify: "校验器：一个 verify span",
  bypass: "校验器：执行轨迹里没有 verify span",
  span: "span：这个操作没有对应工位",
  exit: "出口：执行轨迹结束",
};
const SIM_HONEST = $("[data-am-honest]").textContent;
const IMPORT_HONEST = "这是你自己的执行轨迹，只在当前标签页读取，不会上传。每个 span 在它的操作名对应的工位上回放。时间上重叠的 span 依次回放，时钟显示已到达的最晚结束时间。计算器显示每个工具 span 的运行时长，单位 ms。";
const SIM_CLOCK_LABEL = $("[data-am-clock]").previousElementSibling.textContent;
const SIM_REQUEST = $("[data-am-request]").textContent;
const traceTime = (value) => (value < 1000 ? `${value.toLocaleString("en-US")} ms` : `${(value / 1000).toFixed(2)} s`);

function renderPanels(index, final = false) {
  const sim = state.sim;
  const imported = state.imported;
  const ev = index === null || index < 0 ? null : sim.events[index];
  const corner = document.querySelector("[data-readout]");
  const stageText = ev ? (imported ? `${IMPORT_STAGES[ev.type] || ev.type} · ${ev.trace}` : STAGE_NAMES[ev.type]) : imported ? "执行轨迹已就绪 · 点击运行" : "就绪 · 点击运行";
  if (corner) corner.textContent = ev ? `第 ${ev.index + 1} / ${sim.events.length} 步 · ${ev.type}` : `就绪 · 共 ${sim.events.length} 步`;
  $("[data-am-stage-name]").textContent = stageText;
  const evidence = ev ? ev.evidence : [];
  $("[data-am-evidence]").textContent = evidence.length ? evidence.join(", ") : "无";
  $("[data-am-calls]").textContent = ev ? `${ev.calls} 次调用 · ${ev.attempts} 次尝试` : "0 次调用";
  const verdict = ev && ev.verdict ? (ev.verdict.ok ? "通过 · " + ev.verdict.code : "拒绝 · " + ev.verdict.code) : sim.config.verification ? "尚未运行" : imported ? "没有 verify span" : "已关闭";
  $("[data-am-verdict]").textContent = verdict;
  const turns = imported ? sim.totals.turns : M.LIMITS.turns;
  $("[data-am-steps]").textContent = ev ? `${ev.index + 1} / ${sim.events.length} · 第 ${ev.turn} / ${turns} 轮` : `0 / ${sim.events.length}`;
  $("[data-am-clock]").previousElementSibling.textContent = imported ? "轨迹时间" : SIM_CLOCK_LABEL;
  $("[data-am-clock]").textContent = imported ? (ev ? `轨迹内 ${traceTime(ev.clock)}` : "轨迹内 0 ms") : ev ? (ev.clock / 1000).toFixed(2) + " s" : "0.00 s";
  $("[data-am-request]").textContent = imported ? sim.source.request : SIM_REQUEST;
  $("[data-am-honest]").textContent = imported ? IMPORT_HONEST : SIM_HONEST;
  const list = $("[data-am-trace]");
  renderTraceList(list, state.trace, (item) => [
    ["am-n", String(item.index + 1).padStart(2, "0")],
    ["am-t", item.type],
    ["am-d", item.trace],
    ["am-c", imported ? `${item.cost.toLocaleString("en-US")} ms` : `+${item.cost} ms`],
  ]);
  list.scrollTop = list.scrollHeight;
  const out = $("[data-am-output]");
  const status = $("[data-am-status]");
  const truth = $("[data-am-truth]");
  if (final || (ev && ev.type === "exit")) {
    const o = sim.outcome;
    status.textContent = M.STATUS_LABEL[o.status];
    status.dataset.status = o.status;
    out.textContent = o.text;
    if (imported) truth.textContent = `自身耗时最长的 span：${sim.source.slowest}。`;
    else truth.innerHTML = truthNote(o);
  } else {
    status.textContent = ev ? "运行中" : "等待中";
    status.dataset.status = ev ? "running" : "idle";
    out.textContent = ev && ev.proposal && ev.proposal.kind === "answer" ? "草稿：" + ev.proposal.text : imported ? "执行轨迹里没有答案文本。span 只记录耗时、状态和 token。" : "尚无答案。";
    truth.textContent = "";
  }
  const labels = imported ? sim.labels : null;
  const items = ev ? ev.context.map((id) => (labels && labels[id]) || id) : [];
  $("[data-am-context]").replaceChildren(
    ...(items.length ? items : ["空"]).map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }),
  );
}

function renderImport() {
  const box = $("[data-am-import-banner]");
  const imported = state.imported;
  $$("[data-am-share]").forEach((button) => (button.hidden = Boolean(imported)));
  if (!imported) return clearImportBanner(box);
  const src = imported.sim.source;
  renderImportBanner(box, {
    heading: `${src.format} · ${imported.name}`,
    exitLabel: "回到模拟",
    onExit: () => {
      load(state.config);
      flash("已回到内置模拟。");
    },
    facts: [
      ["span 数", src.replayed === src.spans ? src.spans.toLocaleString("en-US") : `回放 ${src.replayed} / ${src.spans.toLocaleString("en-US")}`],
      ["总耗时", traceTime(src.wallMs)],
      ["token", src.tokens.toLocaleString("en-US")],
      ["出错 span", String(src.errors)],
    ],
    warnings: imported.sim.warnings,
  });
}

function truthNote(outcome) {
  const fixture = "样本的正确答案为增加 $3,100，比四月增长 25.0%。";
  if (outcome.status === "verified") return `已经检查，答案正确。 ${fixture}`;
  if (outcome.status === "declined") return "agent 表示无法回答。上下文中没有账单，拒答符合证据。重新开启检索，观察它如何计算。";
  if (outcome.status === "failed") return `运行在限制内停止，并留下执行轨迹。 ${fixture}`;
  if (outcome.correct) return `答案未经检查，本次碰巧正确。 ${fixture}`;
  return `<strong>答案未经检查，而且是错的。</strong> ${fixture}`;
}

$("[data-am-run]").addEventListener("click", () => (state.playing ? pause() : play()));
$("[data-am-step]").addEventListener("click", step);
$("[data-am-break]").addEventListener("click", breakOne);
$("[data-am-repair]").addEventListener("click", repair);
$("[data-am-explode]").addEventListener("click", toggleExplode);
$("[data-am-reset]").addEventListener("click", () => {
  state.explode.target = 0;
  state.selected = null;
  inspect(null);
  load(M.DEFAULTS);
  kick();
});
const configFromForm = () => ({ retrieval: $("#am-retrieval").checked, tools: $("#am-tools").checked, verification: $("#am-verify").checked, fault: $("#am-fault").value });
["#am-retrieval", "#am-tools", "#am-verify", "#am-fault"].forEach((selector) =>
  $(selector).addEventListener("change", () => load(configFromForm(), { autoplay: state.playing || state.shown >= 0 })),
);
$$("[data-am-speed]").forEach((button) =>
  button.addEventListener("click", () => {
    state.speed = Number(button.dataset.amSpeed);
    $$("[data-am-speed]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
  }),
);
$$("[data-am-scenario]").forEach((button) =>
  button.addEventListener("click", () => {
    load({ ...M.DEFAULTS, ...JSON.parse(button.dataset.amScenario) }, { autoplay: true });
    $$("[data-am-scenario]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    showTab("run");
  }),
);
$("[data-am-share]").addEventListener("click", async () => {
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    flash("链接已复制，打开后会恢复当前开关配置。");
  } catch (error) {
    flash(url);
  }
});

function showTab(name) {
  $$("[data-am-tab]").forEach((tab) => {
    const on = tab.dataset.amTab === name;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
  });
  $$("[data-am-panel]").forEach((panel) => (panel.hidden = panel.dataset.amPanel !== name));
}
$$("[data-am-tab]").forEach((tab, index, tabs) => {
  tab.addEventListener("click", () => showTab(tab.dataset.amTab));
  tab.addEventListener("keydown", (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    showTab(next.dataset.amTab);
    next.focus();
  });
});

function inspect(asm) {
  state.selected = asm;
  const panel = $("[data-am-inspect]");
  const info = asm ? D.INFO[asm] : null;
  $$("[data-am-part]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.amPart === asm)));
  if (!info) {
    panel.innerHTML = `<p class="am-muted">点击机器部件，或从列表选择，查看它在真实 agent 中对应什么。</p>`;
    kick();
    return;
  }
  const deep = document.body.dataset.amDepth === "deep";
  panel.innerHTML = `<p class="am-label">${D.CONCEPT[asm]}</p><h3>${info.name}</h3><p class="am-kicker">${info.is}</p><dl><dt>它做什么</dt><dd>${info.does}</dd><dt>为什么需要</dt><dd>${info.why}</dd><dt>缺少它会怎样</dt><dd>${info.without}</dd>${deep ? `<dt>代码实现</dt><dd>${info.code}</dd>` : ""}</dl><a class="am-lesson" href="${info.lesson.href}">课程：${info.lesson.title} →</a>`;
  kick();
}
$$("[data-am-part]").forEach((button) => button.addEventListener("click", () => inspect(state.selected === button.dataset.amPart ? null : button.dataset.amPart)));
$$("[data-am-depth]").forEach((button) =>
  button.addEventListener("click", () => {
    document.body.dataset.amDepth = button.dataset.amDepth;
    $$("[data-am-depth]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    inspect(state.selected);
  }),
);
layer.addEventListener("click", (event) => {
  const node = event.target.closest("g[data-i]");
  if (!node) return;
  const asm = meta[node.dataset.i].asm;
  if (!D.INFO[asm]) return;
  inspect(state.selected === asm ? null : asm);
  showTab("inspect");
});
stage.addEventListener("keydown", (event) => {
  if (event.target !== stage) return;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    state.playing ? pause() : play();
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    step();
  } else if (event.key === "e" || event.key === "E") toggleExplode();
  else if (event.key === "b" || event.key === "B") breakOne();
  else if (event.key === "r" || event.key === "R") repair();
});

const TOUR = D.TOUR;
let tourAt = -1;
function showTour(index) {
  tourAt = Math.max(0, Math.min(TOUR.length - 1, index));
  const item = TOUR[tourAt];
  $("[data-am-tour-n]").textContent = `${tourAt + 1} / ${TOUR.length}`;
  $("[data-am-tour-title]").textContent = item.title;
  $("[data-am-tour-text]").textContent = item.text;
  $("[data-am-tour-prev]").disabled = tourAt === 0;
  $("[data-am-tour-next]").textContent = tourAt === TOUR.length - 1 ? "完成" : "下一步";
  if (item.part) {
    inspect(item.part);
    showTab("inspect");
  }
  if (item.config) load({ ...M.DEFAULTS, ...item.config }, { autoplay: true });
}
$("[data-am-tour-start]").addEventListener("click", () => {
  $("[data-am-tour]").hidden = false;
  showTour(0);
});
$("[data-am-tour-prev]").addEventListener("click", () => showTour(tourAt - 1));
$("[data-am-tour-next]").addEventListener("click", () => {
  if (tourAt === TOUR.length - 1) {
    $("[data-am-tour]").hidden = true;
    return;
  }
  showTour(tourAt + 1);
});

mountImport({
  id: "am-import",
  trigger: $("[data-am-import]"),
  title: "回放你自己的 agent 执行轨迹",
  intro: "载入你的 agent 导出的执行轨迹，机器会逐个 span 回放。每个 span 在它的操作名对应的工位上运行。没有对应操作的 span 只出现在执行轨迹列表里，不占工位。",
  formats: [
    "OTLP JSON：OpenTelemetry 的 trace 导出（resourceSpans、scopeSpans、spans），可以是一个完整文档，也可以每行一份导出。gen_ai.operation.name 决定工位：chat、text_completion 或 generate_content 走模型，execute_tool 走工具，retrieval 或 embeddings 走检索。token 取自 gen_ai.usage.input_tokens 和 gen_ai.usage.output_tokens。",
    "Span JSON Lines：每行一个 span，格式与 Agent Trace Debugger 项目相同：id、parent、name、以 ms 计的 start 和 end、取值 ok 或 error 的 status、tokens。可选的 op 字段按同样的操作名选择工位，另外支持 memory 和 verify。",
  ],
  accept: ".json,.jsonl,.ndjson,application/json",
  maxBytes: MIC.LIMITS.bytes,
  samples: MI_SAMPLES,
  workerSource: MI_WORKER,
  parseHere: MIA.parse,
  onLoad: (sim, name) => {
    $$("[data-am-scenario]").forEach((other) => other.setAttribute("aria-pressed", "false"));
    loadImported(sim, name);
    showTab("run");
    flash(`已从 ${name} 载入 ${sim.source.spans.toLocaleString("en-US")} 个 span，开始回放。`);
  },
});

window.__agentMachine = { state, load, loadImported, play, pause, step, breakOne, repair, toggleExplode, inspect, finish: () => advance(1e6), seek: (n) => { state.stopAt = n; state.playing = true; advance(1e6); state.playing = false; draw(); }, by: (sec) => { state.playing = true; advance(sec); state.playing = false; draw(); } };
load(state.config);
let started = false;
if (document.documentElement.hasAttribute("data-poster")) {
  started = true;
  window.__agentMachine.seek(3);
  state.pose.hot = ["mhead", "slip"];
  draw();
}
new IntersectionObserver((entries) => {
  const entry = entries[entries.length - 1];
  if (entry.isIntersecting && !started && !still.matches && !/[?&]still\b/.test(location.search)) {
    started = true;
    setTimeout(() => state.shown < 0 && !state.playing && play(), 900);
  }
}, { threshold: 0.35 }).observe(stage);
