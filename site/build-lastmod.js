'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// 仓库内每个文件和目录的最后提交日期（UTC，YYYY-MM-DD）。
// 一次 git log 扫完整个历史；目录取其下所有文件的最大日期。
// 浅克隆里每个文件都会被算成「最近一次提交」，日期不可信，所以浅克隆或没有 git 时返回空表：
// sitemap 就不写 lastmod，而不是用构建时间冒充。晚于今天的提交日期（时钟错误）直接忽略。
function repoDates(root = ROOT) {
  const git = args => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024, env: { ...process.env, TZ: 'UTC' },
  });
  const dates = new Map();
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') return dates;
    const log = git(['log', '--no-renames', '--date=format-local:%Y-%m-%d', '--format=%x00%cd', '--name-only']);
    for (const block of log.split('\0').slice(1)) {
      const [date, ...files] = block.split('\n');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) continue;
      for (const file of files.filter(Boolean)) {
        // git log 从新到旧输出，第一次见到的就是最新日期；目录逐级向上取最大值。
        for (let key = file; key && key !== '.'; key = path.posix.dirname(key)) {
          if (!dates.has(key) || dates.get(key) < date) dates.set(key, date);
        }
      }
    }
  } catch {
    return new Map();
  }
  return dates;
}

function latest(dates, sources) {
  let best;
  for (const source of sources) {
    const date = dates.get(source.replace(/\/+$/, ''));
    if (date && (!best || date > best)) best = date;
  }
  return best;
}

function globFiles(root, dir, pattern) {
  try {
    return fs.readdirSync(path.join(root, dir)).filter(name => pattern.test(name)).map(name => `${dir}/${name}`);
  } catch {
    return [];
  }
}

// 站点 URL → 生成它的仓库源文件。只列内容源，不列模板和构建脚本：
// 模板改动会让全站同时「更新」，那正是 lastmod 失去信号的原因。
function pageSources(loc, root = ROOT) {
  const url = new URL(loc, 'https://example.invalid');
  const parts = url.pathname.split('/').filter(Boolean);
  const html = file => (fs.existsSync(path.join(root, 'site', file)) ? [`site/${file}`] : []);
  if (url.pathname === '/') return html('index.html');
  if (parts[0] === 'lesson' && url.searchParams.get('path')) return [`${url.searchParams.get('path')}/docs/zh.md`];
  if (parts[0] === 'lessons' && parts.length === 3) return [`phases/${parts[1]}/${parts[2]}/docs/zh.md`];
  if (parts[0] === 'certification' && url.searchParams.get('id')) {
    const id = url.searchParams.get('id');
    for (const program of globFiles(root, 'certifications', /^[\w.-]+$/)) {
      for (const file of globFiles(root, `${program}/tracks`, /\.json$/)) {
        try { if (JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')).id === id) return [file]; } catch { /* 跳过坏文件 */ }
      }
    }
    return [];
  }
  if (parts[0] === 'phase' && parts[1]) {
    const dir = globFiles(root, 'phases', new RegExp(`^\\d+-${parts[1].replace(/[^\w-]/g, '')}$`))[0];
    if (!dir) return [];
    return [`${dir}/README.md`, ...globFiles(root, dir, /^\d+-/).map(lesson => `${lesson}/docs/zh.md`)];
  }
  if (parts[0] === 'glossary' && parts[1]) return ['glossary/terms.md', 'glossary/myths.md'];
  if (parts[0] === 'cheatsheets') return parts[1] ? [`cheatsheets/${parts[1]}.md`] : ['cheatsheets'];
  if (parts[0] === 'practice') {
    if (!parts[1]) return ['practice'];
    if (parts[1] === 'tracks') return ['practice/collections.json'];
    return [`practice/${parts[1]}`];
  }
  if (parts[0] === 'project' && parts[1]) {
    if (parts[2]) return [`projects/${parts[1]}/stages/${parts[2]}`];
    return [`projects/${parts[1]}/project.json`, `projects/${parts[1]}/README.md`];
  }
  const manual = /^manual-([\w.-]+)\.html$/.exec(parts[0] || '');
  if (manual) return [`manuals/${manual[1]}`];
  const extra = {
    'catalog.html': ['site/data.js'],
    'prereqs.html': ['site/data.js'],
    'skills.html': ['site/data.js'],
    'glossary.html': ['site/data.js', 'glossary/terms.md'],
    'learning-paths.html': ['learning-paths'],
    'landscape.html': ['landscape'],
    'certifications.html': globFiles(root, 'certifications', /^[\w.-]+$/).flatMap(program => [`${program}/program.json`, `${program}/tracks`]),
    'projects.html': globFiles(root, 'projects', /^[\w.-]+$/).map(project => `${project}/project.json`),
    'manuals.html': globFiles(root, 'manuals', /^[\w.-]+$/).map(manualDir => `${manualDir}/manual.json`),
  };
  return [...html(parts[0]), ...(extra[parts[0]] || [])];
}

module.exports = { repoDates, latest, pageSources };
