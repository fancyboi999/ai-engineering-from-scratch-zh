'use strict';

const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LESSON_DOCS = ['phases/*/*/docs/zh.md', 'certifications/*/lessons/*/docs/zh.md'];

// 课程最后修改日期：取中文仓自己 git 历史里最近一次改动 docs/zh.md 的提交日期（UTC）。
// 浅克隆里每个文件都会被算成「最近一次提交」，日期不可信，所以浅克隆或没有 git 时返回空表，
// 页面和 sitemap 就不写日期，而不是写一个错的。晚于今天的提交日期（时钟错误）直接忽略。
function lessonDates(root = ROOT) {
  const git = args => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024, env: { ...process.env, TZ: 'UTC' },
  });
  const dates = new Map();
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') return dates;
    // 一次 git log 扫完全部课程文件，比逐文件调用 git 快两个数量级。
    const log = git(['log', '--no-renames', '--date=format-local:%Y-%m-%d', '--format=%x00%cd', '--name-only', '--', ...LESSON_DOCS]);
    for (const block of log.split('\0').slice(1)) {
      const [date, ...files] = block.split('\n');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) continue;
      for (const file of files.filter(Boolean)) {
        const lesson = file.replace(/\/docs\/zh\.md$/, '');
        if (!dates.has(lesson) || dates.get(lesson) < date) dates.set(lesson, date);
      }
    }
  } catch {
    return new Map();
  }
  return dates;
}

module.exports = { lessonDates };
