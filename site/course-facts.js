'use strict';

// 课程事实（课数、阶段数、编程语言、许可证、最后更新日期）只在这里计算一次，
// 构建时同步进首页、关于页、课程目录和 llms.txt，避免几处数字各自漂移。
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LANGUAGE_NAMES = { py: 'Python', ts: 'TypeScript', rs: 'Rust', jl: 'Julia', go: 'Go' };
const COUNT_WORDS = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
const FACT_ELEMENT = /(<([a-z0-9]+)\b[^>]*\bdata-fact="([a-z-]+)"[^>]*>)[^<]*(<\/\2>)/g;
const DATE_MODIFIED = /("dateModified": ")\d{4}-\d{2}-\d{2}(")/g;

function directories(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name) : [];
}

// 按课程 code/main.* 的扩展名统计语言，按使用课数从多到少排列。
function programmingLanguages(root = ROOT) {
  const counts = new Map();
  const phases = path.join(root, 'phases');
  for (const phase of directories(phases)) {
    for (const lesson of directories(path.join(phases, phase))) {
      const code = path.join(phases, phase, lesson, 'code');
      if (!fs.existsSync(code)) continue;
      for (const file of fs.readdirSync(code)) {
        const match = /^main\.([a-z]+)$/.exec(file);
        if (match) counts.set(match[1], (counts.get(match[1]) || 0) + 1);
      }
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([extension, lessons]) => ({ name: LANGUAGE_NAMES[extension] || extension, lessons }));
}

function licenseName(root = ROOT) {
  const file = path.join(root, 'LICENSE');
  const match = fs.existsSync(file) ? /^\s*(.+?)\s+License\b/m.exec(fs.readFileSync(file, 'utf8')) : null;
  return match ? match[1] : '';
}

function joined(names, word) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join('、')} ${word} ${names[names.length - 1]}`;
}

function longDate(date) {
  const [year, month, day] = String(date).split('-').map(Number);
  return `${year} 年 ${month} 月 ${day} 日`;
}

function courseFacts({ root = ROOT, lessons, phases, updated = '' }) {
  const names = programmingLanguages(root).map(language => language.name);
  return {
    lessons: String(lessons),
    phases: String(phases),
    languages: names.join('、'),
    'languages-and': joined(names, '和'),
    'languages-or': joined(names, '或'),
    'language-count': COUNT_WORDS[names.length] || String(names.length),
    license: licenseName(root),
    updated: updated ? longDate(updated) : '',
    updatedIso: updated,
  };
}

function syncFacts(html, facts) {
  return html
    .replace(FACT_ELEMENT, (whole, open, tag, key, close) => (facts[key] ? `${open}${facts[key]}${close}` : whole))
    .replace(DATE_MODIFIED, (whole, before, after) => (facts.updatedIso ? `${before}${facts.updatedIso}${after}` : whole));
}

module.exports = { programmingLanguages, licenseName, courseFacts, syncFacts, longDate };
