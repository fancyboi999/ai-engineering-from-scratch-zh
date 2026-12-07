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

// 任意仓库路径（文件或目录）的最后修改日期，取自一次全量 git log 扫描；目录取其下最近的改动。
// 与 lessonDates 一样：浅克隆或没有 git 时返回空，不写一个错的日期。
const latestByRoot = new Map();

function pathDates(root = ROOT) {
  if (latestByRoot.has(root)) return latestByRoot.get(root);
  const dates = new Map();
  const today = new Date().toISOString().slice(0, 10);
  try {
    const git = args => execFileSync('git', args, {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 512 * 1024 * 1024, env: { ...process.env, TZ: 'UTC' },
    });
    if (git(['rev-parse', '--is-shallow-repository']).trim() === 'false') {
      let date = '';
      for (const line of git(['-c', 'core.quotePath=false', 'log', '--no-renames', '--name-only', '--date=format-local:%Y-%m-%d', '--format=%x01%cd']).split('\n')) {
        if (line.charCodeAt(0) === 1) {
          date = line.slice(1).trim();
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) date = '';
          continue;
        }
        if (!date || !line) continue;
        for (let name = line; name; name = name.includes('/') ? name.slice(0, name.lastIndexOf('/')) : '') {
          if ((dates.get(name) || '') >= date) break;
          dates.set(name, date);
        }
      }
    }
  } catch {
    dates.clear();
  }
  const latest = (...paths) => paths.flat().map(name => dates.get(String(name || '').replace(/\/+$/, '')) || '').sort().pop() || '';
  latestByRoot.set(root, latest);
  return latest;
}

// 单个 Markdown 文件里每个三级标题（如术语表词条）的最后修改日期，取自 git blame。
function headingDates(file, slugOf, root = ROOT) {
  const dates = new Map();
  const today = new Date().toISOString().slice(0, 10);
  try {
    const git = args => execFileSync('git', args, {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 512 * 1024 * 1024, env: { ...process.env, TZ: 'UTC' },
    });
    if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') return dates;
    let slug = '';
    let date = '';
    for (const line of git(['blame', '--line-porcelain', 'HEAD', '--', file]).split('\n')) {
      if (line.startsWith('committer-time ')) {
        date = new Date(Number(line.slice(15)) * 1000).toISOString().slice(0, 10);
        continue;
      }
      if (line[0] !== '\t') continue;
      // # 或 ## 标题（分类标题）结束当前术语，避免分类标题的改动算到上一个术语头上。
      const heading = /^(#{1,3})\s+(.+?)\s*$/.exec(line.slice(1));
      if (heading) slug = heading[1] === '###' ? slugOf(heading[2]) : '';
      if (slug && date <= today && (dates.get(slug) || '') < date) dates.set(slug, date);
    }
  } catch {
    dates.clear();
  }
  return dates;
}

module.exports = { lessonDates, pathDates, headingDates };
