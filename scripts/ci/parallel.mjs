#!/usr/bin/env node
// 并行运行一组互相独立的 CI 检查，按完成顺序折叠输出，最后汇总耗时；任何一项失败整体失败。
//
// 用法：node scripts/ci/parallel.mjs [--jobs N] < tasks.txt
// tasks.txt 每行一个检查：`名称 :: shell 命令`；空行和 # 开头的行忽略。
// 失败检查的输出不折叠，直接显示在日志里。
import { spawn } from 'node:child_process';
import os from 'node:os';

function parse(text) {
  return text.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => {
    const split = line.indexOf(' :: ');
    if (split < 0) throw new Error(`task line needs "name :: command": ${line}`);
    return { name: line.slice(0, split).trim(), command: line.slice(split + 4).trim() };
  });
}

function run(task) {
  return new Promise(resolve => {
    const started = performance.now();
    const child = spawn('bash', ['-eo', 'pipefail', '-c', task.command], { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.stderr.on('data', chunk => chunks.push(chunk));
    child.on('close', (code, signal) => resolve({ ...task, code: code ?? 1, signal, output: Buffer.concat(chunks).toString('utf8'), seconds: (performance.now() - started) / 1000 }));
  });
}

async function main() {
  const args = process.argv.slice(2);
  let jobs = os.availableParallelism();
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--jobs' && /^[1-9]\d*$/.test(args[i + 1] || '')) jobs = Number(args[++i]);
    else throw new Error(`usage: parallel.mjs [--jobs N] < tasks.txt (got ${args[i]})`);
  }
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const tasks = parse(input);
  if (!tasks.length) throw new Error('no tasks on stdin');
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const result = await run(tasks[next++]);
      results.push(result);
      const status = result.code === 0 ? 'ok' : `FAIL (exit ${result.code}${result.signal ? `, ${result.signal}` : ''})`;
      if (result.code === 0) process.stdout.write(`::group::${result.name} — ${status} ${result.seconds.toFixed(1)}s\n$ ${result.command}\n${result.output}\n::endgroup::\n`);
      else process.stdout.write(`::error title=${result.name}::${result.name} failed\n$ ${result.command}\n${result.output}\n`);
    }
  };
  const started = performance.now();
  await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, worker));
  const failed = results.filter(result => result.code !== 0);
  console.log(`\n${tasks.length} checks, ${failed.length} failed, ${((performance.now() - started) / 1000).toFixed(1)}s wall (concurrency ${Math.min(jobs, tasks.length)})`);
  for (const result of [...results].sort((a, b) => b.seconds - a.seconds)) console.log(`${result.code === 0 ? '  ok ' : 'FAIL '} ${result.seconds.toFixed(1).padStart(6)}s  ${result.name}`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
