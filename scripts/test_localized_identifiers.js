#!/usr/bin/env node

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
// esbuild 用 Go 正则解析 mangleProps，不支持 \u 转义，所以写字面字符。
const HAN = /[㐀-鿿]/;
// 这些字段在数据里只存英文枚举值；label、title、textContent 等显示文案可以是中文，不在此列。
const ENUM_FIELDS = 'id|kind|lang|level|mode|role|run|source|stage|state|status|type';
const HAN_STRING = '"[^"\\n]*[㐀-鿿][^"\\n]*"';
const EQUALS = '\\s*[!=]==?\\s*';
const ENUM_COMPARISON = new RegExp(`\\.(?:${ENUM_FIELDS})\\b${EQUALS}${HAN_STRING}|${HAN_STRING}${EQUALS}[\\w$.\\[\\]]*\\.(?:${ENUM_FIELDS})\\b(?!\\s*[.(\\[])`, 'g');

// esbuild 只把成员访问、未加引号的键和解构键当作属性名，字符串、注释和加引号的键（合法的中文数据键）不计入。
function mistakes(code) {
  const result = esbuild.transformSync(code, { charset: 'utf8', mangleProps: HAN, mangleCache: {}, logLevel: 'silent' });
  return Object.keys(result.mangleCache).concat(result.code.match(ENUM_COMPARISON) || []);
}

function inlineScripts(html) {
  return Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
    .filter(([, attributes]) => !/\bsrc\s*=|\btype\s*=\s*["']?application\/(?:ld\+)?json/i.test(attributes))
    .map(([, , code]) => code);
}

test('the check flags translated property names and enum values, not Chinese text', () => {
  for (const code of ['x = p.last核验于;', 'x = p?.核验;', 'const { 核验: y } = p;', 'x = { 状态: 1 };']) assert.equal(mistakes(code).length, 1, code);
  for (const code of ["p.source === '社区'", "p.status != '完成'", "'社区' === item.source"]) assert.equal(mistakes(code).length, 1, code);
  for (const code of [
    "x = '社区';", "// p.核验\nx = `a.核验`;", "x = { '中文': 1 }['中文'];", "fact.label === '有效期'", "heading.textContent.trim() === '提示'",
    "p.source === 'community' ? '社区' : '核心'", "x = [['community', '社区']];",
  ]) assert.deepEqual(mistakes(code), [], code);
  assert.deepEqual(inlineScripts('<script src="a.js"></script><script type="application/ld+json">{"名":1}</script><script>a.b</script>'), ['a.b']);
});

test('site and API scripts use no translated property names or enum values', () => {
  const files = execFileSync('git', ['ls-files', 'site', 'api', 'lib'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter(file => /\.(?:m?js|html)$/.test(file) && !/(?:^|\/)test_/.test(file));
  assert.ok(files.includes('site/projects.js') && files.includes('site/catalog.html') && files.includes('api/markdown.js'));
  const found = [];
  for (const file of files) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const code of file.endsWith('.html') ? inlineScripts(source) : [source]) {
      for (const mistake of mistakes(code)) found.push(`${file}: ${mistake}`);
    }
  }
  assert.deepEqual(found, []);
});
