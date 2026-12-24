# AGENTS.md

本文档是贡献者和 AI agent 修改本仓库时的操作手册。开 PR 前必须阅读。

这是一套课程，不是 SaaS 应用。课程内容就是产品。中文翻译以 [TRANSLATION.md](TRANSLATION.md) 为唯一权威契约。

## 定位

核心课程按 `phases/`、README 与 ROADMAP 登记，数量以 `node site/build.js --check` 的当前结果为准。每个算法都先从原始数学构建，再使用生产框架完成同一操作。
你会亲手写出反向传播、分词器、注意力机制和 agent 循环，所以当 PyTorch 或其他库登场时，它们不再是黑盒。

`projects/` 是独立实战层，`manuals/` 是独立技术手册层。就绪状态和数量以各自清单与当前构建为准，不计入核心课程。

`certifications/` 是独立认证备考层；路线、课程、诊断和原创模拟题以各 program 与 track manifest 为准。
认证课程单独统计，使用独立的站点构建与学习路径。

`practice/` 是独立编程练习层，题目关联核心课程，数量以当前构建为准，不计入核心课程。
修改练习内容、检查器或运行器前读取 `practice/AUTHORING.md`；修改手册前读取 `manuals/AUTHORING.md`。

## 仓库结构

```text
phases/
  NN-phase-slug/
    NN-lesson-slug/
      docs/zh.md              # 中文课程正文
      code/                   # 实现与测试
      quiz.json               # 6 道题
      outputs/                # 可复用产物
certifications/<program>/
  program.json                # 项目声明、核验日期、官方链接
  tracks/*.json               # 考试蓝图、路线和学习计划
  lessons/NN-slug/            # 认证课程，也允许三位数字编号
  assessments/<exam-code>/    # 诊断和完整模拟题
glossary/terms.md              # 术语表唯一数据源
site/                          # 静态页面与构建器
api/                           # Vercel 只读 REST / MCP 接口
scripts/                       # 审计和构建工具
.github/workflows/build.yml    # 中文站 CI
```

## 强制规则

1. 新增课程时，每个 lesson 目录用一个原子提交。上游同步或批量翻译可按可审查的逻辑批次提交。
2. 提交标题使用约定式前缀且不超过 72 字符；本中文镜像优先使用 `sync(zh):`、`i18n(quiz):`、`feat(site):`、`fix(site):`。
3. 图表只使用 Mermaid、SVG 或站点注册的 `figure` 机制，不用 ASCII/绘图字符假装图表。
4. 所有代码围栏必须带语言标记。
5. 不使用外部 LLM API 做翻译；不提交考题泄露内容、机密题目或包过承诺。
6. 代码保持 stdlib-first，不为满足形式而伪造 provider API 集成。
7. 不直接 push `main`；所有更改走 PR。
8. 不提交构建产物 `site/sitemap.xml`、`site/llms.txt`、`site/build-meta.js`、`site/certification-data.js`、`site/certification-catalog.js`、`site/lessons/`。
9. 项目、手册、Hub、OG 数据与目录从中文源构建；不提交 `site/projects-data.js`、`site/project-content/`、`site/manuals-data.js`、`site/manuals.html`、`site/manual-*.html`、`site/hubs/`、`site/lesson-terms.json` 或 `site/og-cards.json`。
10. `site/data.js` 是中文仓跟踪的构建产物；课程、术语或站点数据变动后必须重建并与源文件一起提交。
11. `site/practice/`、`site/practice-map.json` 和 `site/manual/` 由中文源生成，部署时重建，不提交。

## 依赖约束

| 语言 | 允许的依赖 |
|---|---|
| Python | `numpy`、`torch`、`h5py`、`zstandard`、`safetensors`、标准库 |
| TypeScript | `hono`、`zod`、`ws`（只在需要 WebSocket 时）、`@hono/node-server`、Node 20+ 标准库 |
| Rust | 标准库，单文件 `rustc --edition 2021` |
| Julia | `Random`、`Statistics`、`LinearAlgebra`、`Printf` |
| Go | 标准库，单文件 `go run`，需通过 `gofmt` 与 `go vet` |

## 课程契约

### `docs/zh.md`

```markdown
# <标题>

> <一句话摘要>

**类型：** <Learn | Build | Reference>
**语言：** <与 code/main.* 匹配的语言>
**前置要求：** <课程链接或“无”>
**预计时间：** <分钟>

## 学习目标
- <4–6 条以动词开头的目标>
```

`**语言：**` 必须与 `code/` 中的实际实现文件一致。中文正文保存在 `docs/zh.md`；翻译和章节标题遵循 `TRANSLATION.md`。

### `quiz.json`

```json
{
  "lesson": "<dir-slug>",
  "title": "<标题>",
  "questions": [
    {"stage": "pre", "question": "...", "options": ["a", "b", "c", "d"], "correct": 0, "explanation": "..."}
  ]
}
```

新编课程通常采用 6 题：1 道 `pre`、3 道 `check`、2 道 `post`。同步课程保留上游实际题数与阶段分布。`correct` 是从 0 开始的索引；翻译及集成去偏按 `TRANSLATION.md` 执行，并核对正确答案内容不变。干扰项与正确选项长度相当，`python3 scripts/check_quiz_bias.py --check` 在 CI 中把关，规则见 `TRANSLATION.md` 的「选项长度」。

## Claude 认证契约

- 每节认证课必须有可运行 `main.*` 和至少 5 个确定性测试。
- 概念课用场景运行器、政策评分器、产物校验器、批准模拟器、威胁模型检查器或证据评分器承载实践。
- 完整课程必须包含 `交互实验`、`实践实验`、`交付产物`、`验证`、`综合项目关联`，并嵌入已注册 figure。
- `program.json` 管理独立性声明、核验日期和官方链接。
- `prerequisites.json` 管理课程依赖图；`tracks/*.json` 管理考试蓝图、权重、路线、评估和学习计划。
- 诊断和模拟题的 `correct` 始终是数组；`single` 只有一个索引，`multiple` 至少两个。
- 题目必须映射到公开 objective，包含实质性解析，且不得复制或推测真实考题。
- 公开页面和课程必须明确声明：这是独立社区课程，不隶属于 Anthropic，不颁发证书，不保证通过。

## AI-native 认证学习模式

准备 Google Cloud 认证时，先读 `skills/google-certification/SKILL.md`，按已发布的路线逐课练习并记录进度。

准备 AWS 认证时，先读 `skills/aws-certification/SKILL.md`。只教授共享离线基础课和已发布的考试路线；筹备中的路线请查阅 AWS 官方指南。

当用户要求选择、开始、继续、学习、练习或评估 Claude 认证时，先阅读 `skills/claude-certification/SKILL.md`。

学习模式必须：

- 每次读取当前 track manifest，不凭记忆虚构路线、权重或政策。
- 每次教一课，运行真实实验和测试，要求学习者在 `learning-artifacts/` 产出自己的交付物。
- 进度写入 `CLAUDE-CERTIFICATION.md`，不覆盖仓库内置的 `outputs/` 参考产物。
- 练习百分比不是 Anthropic 官方量表分数。

## 本地验证

编程练习变动需要 NumPy，并运行真实参考解、空实现与错误实现校验：

```bash
python3 scripts/practice/test_harness.py
python3 scripts/practice/validate.py
node site/build-practice.js --check
node --test site/test_practice.js site/test_practice_store.js
```

浏览器验证覆盖 Python 实际运行、失败反馈、通过后解锁、编辑内容与进度的刷新恢复，以及移动端。
课程阅读器交互同时验证 `/lessons/` 预渲染入口和 `lesson.html?path=` 运行时入口。

提交前按实际改动执行：

```bash
node site/build.js
node site/build.js --check
python3 scripts/audit_certifications.py
python3 scripts/backfill_certification_references.py --check
find certifications/claude/lessons -path '*/code/tests/test_*.py' -print0 | xargs -0 -n1 python3
find certifications/claude/lessons -path '*/code/main.py' -print0 | xargs -0 -n1 python3
node scripts/check_figure_loader.js
node scripts/test_tts.js
```

改动 `site/figures*.js`、`site/lesson-figures.js` 或汉化文案时，再运行图表几何审计。它在 Chrome 中按桌面和手机宽度挂载每张课程图（含中文覆盖层），必须输出 `TOTAL 0`：

```bash
CHROME_PATH=<chrome> NODE_PATH=<含 puppeteer-core 的目录>/node_modules node scripts/audit_lesson_figures.js
```

改动共享样式、颜色 token 或 `vercel.json` 时，先读 [CONTRIBUTING.md 的「共享样式与部署配置」](CONTRIBUTING.md#共享样式与部署配置)。

项目与手册整合还需运行：

```bash
python3 scripts/project_test.py --all --solution --strict --report /tmp/project-grade.json
node --test site/test*.js lib/test*.js scripts/test_site_integration.js
node scripts/audit_manuals.js --skip-capture
node scripts/check_manual_outputs.js
node scripts/check_hubs.js
node scripts/test_og.js
node scripts/check_og_cards.js --require-manifests
```

图表冻结对等回归需要 `AIFS_FIGURE_FROZEN_ROOT`（组 1/2）与 `AIFS_FIGURES_FROZEN_ROOT`（组 3）指向冻结的 `56c886c8821fc488b6f9608895c983d18f0d1ea3` 源根；CI 显式取得该 oracle，缺源不能跳过。OG 字集在全部元数据生成后由开发机用固定 OFL 字体运行 `scripts/build-og-fonts.js` 重建，CI 和部署只检查，不启动 Chromium。卡片 URL 的内容 hash 同时包括字体与 renderer。

`.github/workflows/build.yml` 定义 CI 检查命令。`audit_certifications.py` 校验认证题的答案位置与分布。课程时长以各课 `docs/zh.md` 为源，ROADMAP 行与阶段汇总随正文更新；专项路径的必修范围和时长以 `learning-paths/*.json` 为源。

交付与验证：

1. 按改动范围运行对应检查；站点改动先构建，再在真实浏览器里验证受影响页面、交互和移动端。预渲染页面用 `python3 -m http.server 8000 --directory site`，打开 `/lessons/<phase>/<lesson>/`。本地课程与认证源文件的联调从仓库根运行 `python3 -m http.server 8001`，打开 `/site/lesson.html?path=phases/...` 或 `/site/certifications.html`。
2. 明确列出执行结果、warning 和验证边界。
3. 通过 PR 合并，再验证 `https://aieng-zh.cn` 的受影响页面。

## 同步与冲突

- 只跟踪 `upstream/main`，以 `.sync-upstream-base` 作为已检视基准。同步前读取 `.sync-upstream-pending.json`（若存在），先处理其中未完成的批次；上游新增提交数为 0 不表示这些批次已完成。每项通过对应本地和线上验证后移出 pending 清单。
- 不用上游英文 `build.js`、`lesson.html`、域名、GitHub 链接或营销数据覆盖中文保护层。
- 必须保留 `aieng-zh.cn`、中文仓链接、`docs/zh.md`、`md-render.js` 单一渲染器、静态 `/lessons/` 预渲染和中文 quiz 锚点。
- 冲突时以当前中文实现为基底，语义移植上游变更，不整文件覆盖。

---

最后审校：2026-12-24。
