#!/usr/bin/env node
// 用真实的 Mermaid 解析器检查仓库内全部 ```mermaid 代码块，语法错误会让课程页显示「图表无法渲染」。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modulesDir = process.argv[2];
if (!modulesDir) {
  console.error('usage: node scripts/check_mermaid.mjs <node_modules containing mermaid>');
  console.error('Example: npm install --prefix /tmp/mermaid --no-save mermaid@11.17.2 && node scripts/check_mermaid.mjs /tmp/mermaid/node_modules');
  process.exit(2);
}

const mermaidEntry = path.resolve(modulesDir, 'mermaid/dist/mermaid.core.mjs');
const load = async file => (await import(pathToFileURL(file))).default;
// Mermaid 解析标签时会调用 DOMPurify，而它在 Node 中没有 DOM 可用；这里只检查语法，不输出 HTML，原样返回即可。
const purifyDir = path.dirname(createRequire(mermaidEntry).resolve('dompurify'));
const purify = await load(path.join(purifyDir, 'purify.es.mjs'));
Object.assign(purify, { addHook() {}, sanitize: text => text });
const mermaid = await load(mermaidEntry);

const files = execFileSync('git', ['ls-files', '-z', '*.md'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const failures = [];
let blocks = 0;
for (const file of files) {
  const source = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  for (const match of source.matchAll(/^[ \t]*(`{3,})mermaid[ \t]*\n([\s\S]*?)^[ \t]*\1`*[ \t]*$/gm)) {
    blocks++;
    try {
      await mermaid.parse(match[2]);
    } catch (error) {
      const line = source.slice(0, match.index).split('\n').length;
      failures.push(`${file}:${line}: ${String(error.message).trim()}`);
    }
  }
}

for (const failure of failures) console.error(failure);
if (!blocks) failures.push('no mermaid blocks found');
console.log(`${files.length} Markdown files, ${blocks} Mermaid blocks parsed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
