#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { extractMath, parseMd } = require('../site/lesson-markdown');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const katexIndex = args.indexOf('--katex');
const katexPath = katexIndex >= 0 ? args.splice(katexIndex, 2)[1] : process.env.KATEX_PATH;
const phaseFilter = args[0] || '';

if (!katexPath) {
  console.error('usage: node scripts/check_lesson_math.js --katex <path to katex.min.js> [phase prefix]');
  console.error('Download the build pinned in site/lesson.html, for example katex@0.16.47/dist/katex.min.js.');
  process.exit(2);
}

const katex = require(path.resolve(katexPath));
const phasesDir = path.join(root, 'phases');
let count = 0;
let docsScanned = 0;
const failures = [];

for (const phase of fs.readdirSync(phasesDir).sort()) {
  if (!phase.startsWith(phaseFilter)) continue;
  const phaseDir = path.join(phasesDir, phase);
  if (!fs.statSync(phaseDir).isDirectory()) continue;
  for (const lesson of fs.readdirSync(phaseDir).sort()) {
    const doc = path.join(phaseDir, lesson, 'docs', 'zh.md');
    if (!fs.existsSync(doc)) continue;
    docsScanned++;
    const markdown = fs.readFileSync(doc, 'utf8');
    // 渲染后仍可见的 $$ 说明块级定界符写进了行内，页面会原样显示它。
    const visible = parseMd(markdown).replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '');
    for (const match of visible.matchAll(/.{0,20}\$\$.{0,20}/g)) {
      failures.push(`${path.relative(root, doc)}: literal $$ in rendered text, use $...$ inline: ${match[0]}`);
    }
    for (const item of extractMath(markdown)) {
      count++;
      try {
        katex.renderToString(item.tex, { displayMode: item.display, throwOnError: true, strict: 'ignore' });
      } catch (error) {
        failures.push(`${path.relative(root, doc)}:${item.line}: ${error.message}`);
      }
    }
  }
}

for (const failure of failures) console.log(failure);
if (!docsScanned) { console.error('No Chinese lesson docs matched the requested scope'); process.exit(2); }
console.log(`${docsScanned} Chinese lesson docs, ${count} math spans checked, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
