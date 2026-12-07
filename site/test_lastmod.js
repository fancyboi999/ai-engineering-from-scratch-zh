const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { repoDates, latest, pageSources } = require('./build-lastmod');

function repo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-dates-'));
  const git = (args, date) => execFileSync('git', args, {
    cwd: root, stdio: 'ignore',
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' },
  });
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  const commit = (date, subject) => {
    git(['add', '-A'], date);
    git(['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '--message', subject], date);
  };
  git(['init', '-q']);
  write('site/about.html', '<h1>About</h1>\n');
  write('glossary/terms.md', '# Terms\n');
  write('practice/adam/problem.md', '# Adam\n');
  write('practice/collections.json', '[]\n');
  write('projects/demo/project.json', '{}\n');
  write('projects/demo/stages/01-a/README.md', '# A\n');
  write('certifications/claude/tracks/f.json', '{"id":"claude-f"}\n');
  write('phases/01-math/README.md', '# Math\n');
  write('phases/01-math/01-vectors/docs/zh.md', '# Vectors\n');
  commit('2026-01-05T12:00:00Z', 'first');
  write('practice/adam/tests.py', 'assert True\n');
  write('phases/01-math/01-vectors/docs/zh.md', '# Vectors\n\nMore.\n');
  commit('2026-03-09T12:00:00Z', 'second');
  write('phases/01-math/01-vectors/code/main.py', 'print(1)\n');
  commit('2026-04-01T12:00:00Z', 'code only');
  write('site/about.html', '<h1>About</h1>\n<p>Future</p>\n');
  commit('2099-01-01T12:00:00Z', 'a commit with a clock set far ahead');
  return root;
}

test('every file and directory gets its last commit date; future dates and shallow clones are ignored', () => {
  const root = repo();
  const dates = repoDates(root);
  assert.equal(dates.get('glossary/terms.md'), '2026-01-05');
  assert.equal(dates.get('practice/adam'), '2026-03-09');
  assert.equal(dates.get('phases/01-math/01-vectors'), '2026-04-01');
  assert.equal(dates.get('site/about.html'), '2026-01-05');
  assert.equal(latest(dates, ['glossary/terms.md', 'practice/adam/']), '2026-03-09');
  assert.equal(latest(dates, ['missing.md']), undefined);

  const shallow = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-dates-shallow-'));
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${root}`, shallow], { stdio: 'ignore' });
  assert.equal(repoDates(shallow).size, 0);
  assert.equal(repoDates(os.tmpdir()).size, 0);
});

test('site URLs map to the content files that generate them, not to templates', () => {
  const root = repo();
  const dates = repoDates(root);
  const dateOf = loc => latest(dates, pageSources(loc, root));
  assert.deepEqual(pageSources('/about.html', root), ['site/about.html']);
  assert.deepEqual(pageSources('/glossary/adamw', root), ['glossary/terms.md', 'glossary/myths.md']);
  assert.deepEqual(pageSources('/practice/tracks/x', root), ['practice/collections.json']);
  assert.deepEqual(pageSources('/certification?id=claude-f', root), ['certifications/claude/tracks/f.json']);
  assert.deepEqual(pageSources('/lesson?path=certifications%2Fclaude%2Flessons%2F00-a', root), ['certifications/claude/lessons/00-a/docs/zh.md']);
  assert.equal(dateOf('/practice/adam'), '2026-03-09');
  assert.equal(dateOf('/project/demo/'), '2026-01-05');
  assert.equal(dateOf('/project/demo/01-a/'), '2026-01-05');
  // 阶段页看 README 和各课正文；只改代码不算阶段页更新。
  assert.equal(dateOf('/phase/math'), '2026-03-09');
  assert.equal(dateOf('/lessons/01-math/01-vectors/'), '2026-03-09');
  assert.deepEqual(pageSources('/nowhere.html', root), []);
});
