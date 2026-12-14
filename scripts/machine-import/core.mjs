export const LIMITS = { bytes: 4 * 1024 * 1024, records: 50000, depth: 64, text: 160 };

export function fail(message) {
  const error = new Error(message);
  error.name = "ImportError";
  return error;
}

export function byteLength(text) {
  if (typeof TextEncoder === "function") return new TextEncoder().encode(text).length;
  return text.length;
}

export function normalize(raw, limits = LIMITS) {
  if (typeof raw !== "string") throw fail("输入不是文本。");
  if (raw.length > limits.bytes || byteLength(raw) > limits.bytes) throw fail(`输入超过 ${mib(limits.bytes)}。请裁剪到一次运行的数据后重试。`);
  const text = raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  if (!text.trim()) throw fail("输入为空。请选择文件、粘贴文本或载入样例。");
  return text;
}

export function mib(bytes) {
  return `${Math.round((bytes / 1048576) * 10) / 10} MB`;
}

export function lineOf(text, position) {
  let line = 1;
  for (let i = 0; i < position && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function depthOk(value, limit) {
  const stack = [[value, 0]];
  while (stack.length) {
    const [item, depth] = stack.pop();
    if (item === null || typeof item !== "object") continue;
    if (depth > limit) return false;
    for (const key of Object.keys(item)) stack.push([item[key], depth + 1]);
  }
  return true;
}

export function parseJson(text, label = "输入", limits = LIMITS) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const at = /position (\d+)/.exec(String(error && error.message));
    throw fail(`${label}不是有效的 JSON${at ? `（第 ${lineOf(text, Number(at[1]))} 行）` : ""}。`);
  }
  if (!depthOk(value, limits.depth)) throw fail(`${label}嵌套超过 ${limits.depth} 层。`);
  return value;
}

export function parseJsonLines(text, limits = LIMITS) {
  const lines = text.split("\n");
  const records = [];
  const lastFilled = lines.reduce((last, line, i) => (line.trim() ? i : last), -1);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (records.length >= limits.records) throw fail(`记录超过 ${limits.records.toLocaleString("en-US")} 条。请把文件裁剪到一次运行。`);
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      const cut = i === lastFilled && !text.endsWith("\n");
      throw fail(cut ? `第 ${i + 1} 行被截断：最后一行不是完整的 JSON。` : `第 ${i + 1} 行不是有效的 JSON。`);
    }
    if (!depthOk(value, limits.depth)) throw fail(`第 ${i + 1} 行嵌套超过 ${limits.depth} 层。`);
    records.push({ line: i + 1, value });
  }
  if (!records.length) throw fail("没有找到记录。");
  return records;
}

export function parseAny(text, limits = LIMITS) {
  const head = text.trimStart();
  if (!head.startsWith("{") && !head.startsWith("[")) throw fail("输入不是以 { 或 [ 开头，所以既不是 JSON，也不是 JSON Lines。");
  const body = head.trimEnd();
  const cut = body.indexOf("\n");
  if (cut < 0) return { kind: "document", value: parseJson(text, "输入", limits) };
  try {
    JSON.parse(body.slice(0, cut));
  } catch {
    return { kind: "document", value: parseJson(text, "输入", limits) };
  }
  return { kind: "lines", records: parseJsonLines(text, limits) };
}

export const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function own(object, key) {
  return isObject(object) && Object.prototype.hasOwnProperty.call(object, key) ? object[key] : undefined;
}

export function clip(value, max = LIMITS.text) {
  const text = String(value === undefined || value === null ? "" : value).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

export function finite(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && /^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(value.trim())) return Number(value);
  return null;
}

export function bigIntOf(value) {
  if (typeof value === "string" && /^\d{1,20}$/.test(value.trim())) return { value: BigInt(value.trim()), exact: true };
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return { value: BigInt(value), exact: Number.isSafeInteger(value) };
  return null;
}

export function msBetween(from, to) {
  return Number(to - from) / 1e6;
}

export function round(value, places = 2) {
  const k = 10 ** places;
  return Math.round(value * k) / k;
}

// 中文没有单复数变化；unit 自带量词，如 "个 span"。
export function plural(count, unit) {
  return `${count.toLocaleString("en-US")} ${unit}`;
}

const NON_FINITE_WORDS = ["-Infinity", "Infinity", "NaN"];

export function nonFiniteToNull(text) {
  let out = "";
  let from = 0;
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    if (inString) {
      if (ch === 92) i++;
      else if (ch === 34) inString = false;
      continue;
    }
    if (ch === 34) {
      inString = true;
      continue;
    }
    const word = NON_FINITE_WORDS.find((candidate) => text.startsWith(candidate, i)) || "";
    if (word) {
      out += text.slice(from, i) + "null";
      i += word.length - 1;
      from = i + 1;
    }
  }
  return from ? out + text.slice(from) : text;
}
