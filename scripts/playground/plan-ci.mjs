#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { lessonDirs, runFiles } = require('../../site/build-playground.js');

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const DEFAULT_SHARDS = 4;
export const DEFAULT_MAX_INCREMENTAL = 40;

const FULL_EXACT_PATHS = new Set([
  'site/build-playground.js',
  'site/build-practice.js',
  'site/playground-loader.js',
  'package.json',
  'package-lock.json',
  '.github/workflows/build.yml',
]);

const FULL_PREFIXES = [
  'site/playground/',
  'scripts/playground/',
];

const LESSON_FILE = /^phases\/([^/]+)\/([^/]+)\/(code|outputs)\/.+$/;

export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildOnlyRegex(lessons) {
  const unique = [...new Set(lessons)].sort();
  if (!unique.length) return '';
  return '^(?:' + unique.map(escapeRegex).join('|') + ')$';
}

export function isFullTrigger(filePath) {
  const normalized = String(filePath).replace(/\\/g, '/');
  if (FULL_EXACT_PATHS.has(normalized)) return true;
  return FULL_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

function fullShards(total) {
  return Array.from({ length: total }, (_, index) => index + 1);
}

export function expandSupportDependents(root, directLessons) {
  const affected = new Set(directLessons);
  if (!directLessons.size || !fs.existsSync(path.join(root, 'phases'))) return affected;
  const touchedPhases = new Set();
  for (const lesson of directLessons) {
    const [, phase] = lesson.split('/');
    if (phase) touchedPhases.add(phase);
  }
  for (const candidate of lessonDirs(root)) {
    const [, phase] = candidate.split('/');
    if (!touchedPhases.has(phase) || affected.has(candidate)) continue;
    const { siblings } = runFiles(root, candidate);
    if (siblings.some(sibling => directLessons.has(`phases/${phase}/${sibling}`))) {
      affected.add(candidate);
    }
  }
  return affected;
}

export function planCi({
  root = REPO_ROOT,
  changedFiles = null,
  shards = DEFAULT_SHARDS,
  maxIncremental = DEFAULT_MAX_INCREMENTAL,
} = {}) {
  if (!Number.isSafeInteger(shards) || shards < 1) {
    throw new Error('Invalid --shards ' + shards + '. Expected a positive integer.');
  }
  if (!Number.isSafeInteger(maxIncremental) || maxIncremental < 1) {
    throw new Error('Invalid --max-incremental ' + maxIncremental + '. Expected a positive integer.');
  }
  if (!Array.isArray(changedFiles)) {
    return {
      mode: 'full',
      shards: fullShards(shards),
      onlyRegex: '',
      lessons: [],
      reason: 'base-unavailable',
    };
  }
  const normalized = changedFiles.map(file => String(file).replace(/\\/g, '/')).filter(Boolean);
  if (normalized.some(isFullTrigger)) {
    return {
      mode: 'full',
      shards: fullShards(shards),
      onlyRegex: '',
      lessons: [],
      reason: 'infra-changed',
    };
  }
  const directLessons = new Set();
  for (const file of normalized) {
    const match = LESSON_FILE.exec(file);
    if (match) directLessons.add(`phases/${match[1]}/${match[2]}`);
  }
  if (!directLessons.size) {
    return {
      mode: 'skip',
      shards: [],
      onlyRegex: '',
      lessons: [],
      reason: 'no-playground-changes',
    };
  }
  const expanded = expandSupportDependents(root, directLessons);
  const lessons = [...expanded].sort();
  if (lessons.length > maxIncremental) {
    return {
      mode: 'full',
      shards: fullShards(shards),
      onlyRegex: '',
      lessons,
      reason: 'threshold-exceeded',
    };
  }
  return {
    mode: 'incremental',
    shards: [1],
    onlyRegex: buildOnlyRegex(lessons),
    lessons,
    reason: 'lesson-changes',
  };
}

export function diffFiles(root, base, head = 'HEAD') {
  if (!base || /^0+$/.test(base)) return null;
  try {
    execFileSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: root, stdio: 'ignore' });
    const output = execFileSync('git', ['diff', '--name-only', base, head], { cwd: root, encoding: 'utf8' });
    return output.split('\n').map(line => line.trim()).filter(Boolean);
  } catch {
    return null;
  }
}

export function parsePlanArgs(argv) {
  const options = {
    base: '',
    head: 'HEAD',
    root: REPO_ROOT,
    shards: DEFAULT_SHARDS,
    maxIncremental: DEFAULT_MAX_INCREMENTAL,
    githubOutput: '',
  };
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    if (flag === '--base') options.base = argv[++index] ?? '';
    else if (flag === '--head') options.head = argv[++index] ?? 'HEAD';
    else if (flag === '--root') options.root = path.resolve(argv[++index]);
    else if (flag === '--shards') options.shards = Number(argv[++index]);
    else if (flag === '--max-incremental') options.maxIncremental = Number(argv[++index]);
    else if (flag === '--github-output') options.githubOutput = argv[++index] ?? '';
    else throw new Error('Unknown flag ' + flag + '. Use --base <sha>, --head <ref>, --root <dir>, --shards <n>, --max-incremental <n>, or --github-output <file>.');
  }
  return options;
}

function writeGithubOutput(file, plan) {
  const lines = [
    `mode=${plan.mode}`,
    `only_regex=${plan.onlyRegex}`,
    `shards=${JSON.stringify(plan.shards)}`,
    `reason=${plan.reason}`,
  ];
  fs.appendFileSync(file, lines.join('\n') + '\n', 'utf8');
}

function main() {
  const options = parsePlanArgs(process.argv.slice(2));
  const changedFiles = diffFiles(options.root, options.base, options.head);
  const plan = planCi({
    root: options.root,
    changedFiles,
    shards: options.shards,
    maxIncremental: options.maxIncremental,
  });
  if (options.githubOutput) writeGithubOutput(options.githubOutput, plan);
  console.log(JSON.stringify(plan, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message || error);
    process.exit(2);
  }
}
