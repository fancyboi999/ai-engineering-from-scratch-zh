#!/usr/bin/env node
// 把站点地图里的 URL 通过 IndexNow 提交给必应等搜索引擎，加快新页面收录。
//
// 用法（站点已部署、key 文件可访问之后运行）：
//   node scripts/indexnow-ping.mjs            # 读取线上 sitemap.xml 并提交
//   node scripts/indexnow-ping.mjs --dry-run  # 只打印将要提交的批次，不发请求
//   node scripts/indexnow-ping.mjs --sitemap site/sitemap.xml
//   node scripts/indexnow-ping.mjs --since-days 2  # 只提交 lastmod 在最近 2 天内的页面
//
// 正式站每次部署成功后，.github/workflows/indexnow.yml 会用 --since-days 自动运行；
// 协议要求只提交有变化的页面，全量提交留给标题、结构化数据等全站性改动后手动执行。
//
// IndexNow key 与验证文件由 site/build-feed.js 在构建时生成到站点根目录
// （/<key>.txt）。提交前脚本会先确认线上 key 文件可访问，避免白提交。
// 协议：POST https://api.indexnow.org/indexnow，单批 urlList ≤ 10000。

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { INDEXNOW_KEY } = require('../site/build-feed.js');

const HOST = 'aieng-zh.cn';
const ORIGIN = `https://${HOST}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10000;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const sitemapArg = args.indexOf('--sitemap');
const sitemapPath = sitemapArg >= 0 ? args[sitemapArg + 1] : null;
const sinceArg = args.indexOf('--since-days');
const sinceDays = sinceArg >= 0 ? Number(args[sinceArg + 1]) : null;
if (sinceArg >= 0 && !(Number.isInteger(sinceDays) && sinceDays > 0)) {
  console.error('--since-days 需要一个正整数。');
  process.exit(1);
}

async function loadSitemap() {
  if (sitemapPath) return readFileSync(sitemapPath, 'utf8');
  const res = await fetch(`${ORIGIN}/sitemap.xml`);
  if (!res.ok) throw new Error(`读取 ${ORIGIN}/sitemap.xml 失败：HTTP ${res.status}`);
  return res.text();
}

function parseUrls(xml) {
  const urls = [];
  const cutoff = sinceDays ? new Date(Date.now() - sinceDays * 86400000).toISOString().slice(0, 10) : '';
  for (const block of xml.split('<url>').slice(1)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block);
    if (!loc) continue;
    // 没有 lastmod 的页面无法判断是否变化，按天筛选时不提交。
    if (cutoff && ((/<lastmod>([^<]+)<\/lastmod>/.exec(block) || [])[1] || '') < cutoff) continue;
    const url = loc[1].replace(/&amp;/g, '&').trim();
    if (url.startsWith(`${ORIGIN}/`) || url === ORIGIN) urls.push(url);
  }
  return [...new Set(urls)];
}

async function assertKeyLive() {
  const keyUrl = `${ORIGIN}/${INDEXNOW_KEY}.txt`;
  const res = await fetch(keyUrl);
  const body = res.ok ? (await res.text()).trim() : '';
  if (!res.ok || body !== INDEXNOW_KEY) {
    throw new Error(`IndexNow key 文件不可用：${keyUrl}（HTTP ${res.status}）。先确认站点已部署最新构建再提交。`);
  }
}

async function main() {
  const urls = parseUrls(await loadSitemap());
  if (!urls.length && sinceDays) {
    console.log(`最近 ${sinceDays} 天没有页面更新，不提交。`);
    return;
  }
  if (!urls.length) throw new Error('sitemap 里没有本站 URL，停止提交。');
  const batches = [];
  for (let i = 0; i < urls.length; i += BATCH) batches.push(urls.slice(i, i + BATCH));
  console.log(`共 ${urls.length} 个 URL，分 ${batches.length} 批提交到 IndexNow（host=${HOST}）。`);

  if (dryRun) {
    for (const [i, batch] of batches.entries()) {
      console.log(`[dry-run] 第 ${i + 1} 批：${batch.length} 个 URL，首个 ${batch[0]}`);
    }
    return;
  }

  await assertKeyLive();
  for (const [i, batch] of batches.entries()) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: INDEXNOW_KEY,
        keyLocation: `${ORIGIN}/${INDEXNOW_KEY}.txt`,
        urlList: batch,
      }),
    });
    // 200 已接收，202 已接收待验证 key；其余状态码按失败处理并报告。
    console.log(`第 ${i + 1} 批：${batch.length} 个 URL → HTTP ${res.status}`);
    if (res.status !== 200 && res.status !== 202) {
      throw new Error(`IndexNow 提交失败：HTTP ${res.status} ${await res.text()}`);
    }
  }
  console.log('提交完成。搜索引擎收录是异步的，之后在必应站长平台看抓取情况。');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
