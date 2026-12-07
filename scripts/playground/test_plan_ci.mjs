import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { REPO_ROOT } from './node-runtime.mjs';
import { buildOnlyRegex, diffFiles, escapeRegex, planCi } from './plan-ci.mjs';

function makeFixtureTree(lessons) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'playground-plan-ci-'));
  for (const [lessonPath, files] of Object.entries(lessons)) {
    const dir = path.join(root, lessonPath);
    fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs', 'zh.md'), '# lesson\n');
    for (const [rel, content] of Object.entries(files)) {
      const target = path.join(dir, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  }
  return root;
}

test('docs-only and README changes skip playground compat', () => {
  const plan = planCi({
    changedFiles: [
      'README.md',
      'ROADMAP.md',
      'phases/01-math-foundations/01-linear-algebra-intuition/docs/zh.md',
      'phases/01-math-foundations/01-linear-algebra-intuition/quiz.json',
    ],
  });
  assert.equal(plan.mode, 'skip');
  assert.deepEqual(plan.shards, []);
  assert.equal(plan.onlyRegex, '');
});

test('two lesson code changes produce incremental mode with exact anchored regex', () => {
  const plan = planCi({
    changedFiles: [
      'phases/01-math-foundations/01-linear-algebra-intuition/code/vectors.py',
      'phases/03-deep-learning-core/06-optimizers/code/main.py',
      'phases/03-deep-learning-core/06-optimizers/docs/zh.md',
    ],
  });
  assert.equal(plan.mode, 'incremental');
  assert.deepEqual(plan.shards, [1]);
  assert.deepEqual(plan.lessons, [
    'phases/01-math-foundations/01-linear-algebra-intuition',
    'phases/03-deep-learning-core/06-optimizers',
  ]);
  const re = new RegExp(plan.onlyRegex);
  assert.ok(re.test('phases/01-math-foundations/01-linear-algebra-intuition'));
  assert.ok(re.test('phases/03-deep-learning-core/06-optimizers'));
  assert.ok(!re.test('phases/03-deep-learning-core/06-optimizers-v2'));
  assert.ok(!re.test('x/phases/03-deep-learning-core/06-optimizers'));
});

test('mixing lesson changes with verifier, runtime, compat, package, or workflow triggers full 4-shard mode', () => {
  const infraFiles = [
    'scripts/playground/verify.mjs',
    'scripts/playground/compat.json',
    'scripts/playground/plan-ci.mjs',
    'site/playground/src/index.js',
    'site/build-playground.js',
    'site/build-practice.js',
    'site/playground-loader.js',
    'package.json',
    'package-lock.json',
    '.github/workflows/build.yml',
  ];
  for (const infra of infraFiles) {
    const plan = planCi({
      changedFiles: [
        'phases/14-agents/01-agent-loop/code/main.py',
        infra,
      ],
    });
    assert.equal(plan.mode, 'full', infra);
    assert.deepEqual(plan.shards, [1, 2, 3, 4], infra);
    assert.equal(plan.onlyRegex, '', infra);
  }
});

test('missing, zero, or invalid BASE_SHA falls back to full 4-shard mode', () => {
  assert.equal(diffFiles(REPO_ROOT, ''), null);
  assert.equal(diffFiles(REPO_ROOT, '0000000000000000000000000000000000000000'), null);
  assert.equal(diffFiles(REPO_ROOT, 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef'), null);

  const plan = planCi({ changedFiles: null });
  assert.equal(plan.mode, 'full');
  assert.deepEqual(plan.shards, [1, 2, 3, 4]);
  assert.equal(plan.reason, 'base-unavailable');
});

test('regex special characters in lesson paths are escaped and anchored', () => {
  const special = 'phases/99-test+dir/01-c++.v1_(beta)';
  const regex = buildOnlyRegex([special]);
  assert.equal(escapeRegex('a+b.c'), 'a\\+b\\.c');
  const re = new RegExp(regex);
  assert.ok(re.test(special));
  assert.ok(!re.test('phases/99-test+dir/01-c++Xv1_(beta)'));
  assert.ok(!re.test('phases/99-test+dir/01-c++.v1_(beta)-extra'));
});

test('cross-lesson support references pull dependent lessons into incremental scope', () => {
  const root = makeFixtureTree({
    'phases/01-demo/01-base': {
      'code/main.py': 'VALUE = 1\n',
    },
    'phases/01-demo/02-middle': {
      'code/main.py': 'REF = "../../01-base/code/main.py"\n',
    },
    'phases/01-demo/03-top': {
      'code/main.py': 'REF = "../../02-middle/code/main.py"\n',
    },
    'phases/01-demo/04-unrelated': {
      'code/main.py': 'print("ok")\n',
    },
  });
  try {
    const plan = planCi({
      root,
      changedFiles: ['phases/01-demo/01-base/code/main.py'],
    });
    assert.equal(plan.mode, 'incremental');
    assert.deepEqual(plan.shards, [1]);
    assert.deepEqual(plan.lessons, [
      'phases/01-demo/01-base',
      'phases/01-demo/02-middle',
      'phases/01-demo/03-top',
    ]);
    const re = new RegExp(plan.onlyRegex);
    assert.ok(re.test('phases/01-demo/03-top'));
    assert.ok(!re.test('phases/01-demo/04-unrelated'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('exceeding maxIncremental threshold falls back to full 4-shard mode', () => {
  const files = Array.from({ length: 41 }, (_, i) => `phases/01-math/lesson-${i}/code/main.py`);
  const plan = planCi({ changedFiles: files, maxIncremental: 40 });
  assert.equal(plan.mode, 'full');
  assert.deepEqual(plan.shards, [1, 2, 3, 4]);
  assert.equal(plan.reason, 'threshold-exceeded');
});

test('CLI writes GitHub Actions outputs when --github-output is provided', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'playground-plan-out-'));
  const outFile = path.join(tmpDir, 'github-output.txt');
  try {
    const stdout = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts', 'playground', 'plan-ci.mjs'),
      '--base', 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
      '--shards', '4',
      '--github-output', outFile,
    ], { encoding: 'utf8' });
    const parsed = JSON.parse(stdout);
    assert.equal(parsed.mode, 'full');
    const content = fs.readFileSync(outFile, 'utf8');
    assert.match(content, /^mode=full$/m);
    assert.match(content, /^only_regex=$/m);
    assert.match(content, /^shards=\[1,2,3,4\]$/m);
    assert.match(content, /^reason=base-unavailable$/m);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
