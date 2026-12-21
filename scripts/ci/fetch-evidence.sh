#!/usr/bin/env bash
# 并行取得 CI 需要的冻结上游证据源，并把对应环境变量写入 $GITHUB_ENV。
# 用法：scripts/ci/fetch-evidence.sh <名称>...；名称见下方 case。
# 每个来源在 $RUNNER_TEMP 下用独立的临时裸仓库只取一个提交（--depth=1），再用 git archive 解出指定目录：
# 不写当前检出的对象库和 shallow 记录（浅取会把本地完整仓库标成浅克隆），多个来源并行取也不争同一把锁。
set -euo pipefail

UPSTREAM=https://github.com/rohitg00/ai-engineering-from-scratch.git
ROOT="${RUNNER_TEMP:?RUNNER_TEMP is required}"
ENV_FILE="${GITHUB_ENV:-/dev/null}"

spec() {
  case "$1" in
    # 速查表英文证据（不将英文行号冒充中文行号）与本轮更新的速查表证据。
    cheatsheet) echo "45fa4084de6ba2f88fa96a41e69efa2166f868b3 aifs-cheatsheet-evidence phases manuals projects cheatsheets" ;;
    cheatsheet-updated) echo "3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a aifs-cheatsheet-evidence-updated phases manuals projects cheatsheets" ;;
    # SGLang 1.0 手册与 CAISSI 改名后刷新的速查表证据。
    cheatsheet-1206) echo "31b15de75b93b3f679e68a6c970d9b6f01ea5f86 aifs-cheatsheet-evidence-1206 phases manuals projects cheatsheets" ;;
    # 上游 #938：仅为受影响四张速查表提供固定版本证据。
    cheatsheet-938) echo "62947a10a2edf76f24a53f35dab18ad17d2eb9d1 aifs-cheatsheet-evidence-938 phases/11-llm-engineering/02-few-shot-cot phases/13-tools-and-protocols/20-opentelemetry-genai phases/14-agent-engineering phases/16-multi-agent-and-swarms/23-failure-modes-mast-groupthink phases/17-infrastructure-and-production/13-llm-observability phases/19-capstone-projects/11-llm-observability-dashboard phases/19-capstone-projects/28-observability-otel-traces projects/agent-trace-debugger projects/prompt-regression-tester projects/report-judge" ;;
    # 题库场景证据：中文手册已翻译，逐字节比对只认英文上游。
    interview) echo "31b15de75b93b3f679e68a6c970d9b6f01ea5f86 aifs-interview-evidence manuals" ;;
    # 冻结图表计算 oracle，不依赖浅克隆的 lane 对象。
    figure) echo "56c886c8821fc488b6f9608895c983d18f0d1ea3 aifs-figure-frozen site/figures/projects" ;;
    *) echo "unknown evidence source: $1" >&2; return 1 ;;
  esac
}

fetch() {
  local sha dir paths repo
  read -r sha dir paths <<<"$(spec "$1")"
  repo="$ROOT/$dir.git"
  # 缓存恢复出的同一提交直接复用；版本标记缺失或不符时重新取。
  if [ "$(cat "$ROOT/$dir/.aifs-upstream-revision" 2>/dev/null)" = "$sha" ]; then return 0; fi
  rm -rf "$repo" "$ROOT/$dir"
  git init --quiet --bare "$repo"
  git --git-dir="$repo" fetch --quiet --no-tags --depth=1 "$UPSTREAM" "$sha"
  mkdir -p "$ROOT/$dir"
  # shellcheck disable=SC2086
  git --git-dir="$repo" archive "$sha" $paths | tar -x -C "$ROOT/$dir"
  echo "$sha" > "$ROOT/$dir/.aifs-upstream-revision"
  rm -rf "$repo"
}

[ "$#" -gt 0 ] || { echo "usage: $0 <cheatsheet|cheatsheet-updated|cheatsheet-1206|cheatsheet-938|interview|figure>..." >&2; exit 2; }
for name in "$@"; do spec "$name" >/dev/null; done
pids=()
for name in "$@"; do fetch "$name" & pids+=("$!"); done
status=0
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
[ "$status" -eq 0 ] || { echo "evidence fetch failed" >&2; exit 1; }

for name in "$@"; do
  case "$name" in
    cheatsheet) echo "AIFS_CHEATSHEET_EVIDENCE_ROOT=$ROOT/aifs-cheatsheet-evidence" >> "$ENV_FILE" ;;
    # 多个冻结版本的速查表证据按请求的名称拼成一个查找路径。
    cheatsheet-updated) roots="${roots:+$roots:}$ROOT/aifs-cheatsheet-evidence-updated" ;;
    cheatsheet-1206) roots="${roots:+$roots:}$ROOT/aifs-cheatsheet-evidence-1206" ;;
    cheatsheet-938) roots="${roots:+$roots:}$ROOT/aifs-cheatsheet-evidence-938" ;;
    interview) echo "AIFS_EVIDENCE_ROOT=$ROOT/aifs-interview-evidence" >> "$ENV_FILE" ;;
    figure)
      echo "AIFS_FIGURE_FROZEN_ROOT=$ROOT/aifs-figure-frozen" >> "$ENV_FILE"
      echo "AIFS_FIGURES_FROZEN_ROOT=$ROOT/aifs-figure-frozen" >> "$ENV_FILE"
      ;;
  esac
done
if [ -n "${roots:-}" ]; then echo "AIFS_CHEATSHEET_EVIDENCE_ROOTS=$ROOT/aifs-cheatsheet-evidence:$roots" >> "$ENV_FILE"; fi
