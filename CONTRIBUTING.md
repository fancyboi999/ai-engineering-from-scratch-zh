# 贡献指南

欢迎贡献中文课程、翻译修订、代码修复和可复用产物。每个 PR 围绕一个可审查的目标组织改动。

## 开始前

- 阅读 [AGENTS.md](AGENTS.md) 的仓库约束与验证要求。
- 中文正文、章节标题和术语遵循 [TRANSLATION.md](TRANSLATION.md)。
- 新课程以 [LESSON_TEMPLATE.md](LESSON_TEMPLATE.md) 为模板。
- 原始英文课程来自 [rohitg00/ai-engineering-from-scratch](https://github.com/rohitg00/ai-engineering-from-scratch)；本仓库维护中文正文与中文站点。

## 课程与翻译

课程保存在 `phases/XX-phase-name/NN-lesson-name/`：

```text
NN-lesson-name/
├── code/           实现、配置与测试
├── docs/
│   └── zh.md       中文课程正文
├── quiz.json       课前、课中与课后测验
└── outputs/        可复用产物与项目参考文件
```

可按课程需要添加 `notebook/`。正文包含标题、摘要、类型、语言、前置要求、预计时间和学习目标，
章节名称使用翻译契约中的固定译法。依赖与代码入口应与实际文件一致。

同步英文课程时，将正文译为 `docs/zh.md`。保留代码、路径、URL 与机器读取的字段，翻译面向读者的说明。
翻译完成后，中文仓库仅保留 `docs/zh.md` 作为课程正文。

新编课程通常包含 6 题：1 道 `pre`、3 道 `check`、2 道 `post`。同步课程保留上游实际题数与阶段分布。题目使用
`stage`、`question`、`options`、`correct`、`explanation` 字段；`correct` 为从 0 开始的选项索引。
翻译时保持选项顺序和答案索引。集成去偏按 `TRANSLATION.md` 重排选项并同步索引，验证正确答案内容不变。
干扰项与正确选项长度要相当；`python3 scripts/check_quiz_bias.py --check` 与 `python3 scripts/debias_quizzes.py --check` 分别在 CI 中检查长度和答案位置。

Claude 认证课使用独立的目录、测验和实验契约，见 [AGENTS.md](AGENTS.md#claude-认证契约)。

## 分批同步认证课程

一次同步可以固定同一个上游提交，不必把读者界面、几百节课、试题和生成文件混进一个 PR。记录起点、目标、负责的路径和未完成项。已检查到某个提交不等于所有内容都已上线。

1. **先修入口。** 阅读器、页面路由和筛选独立修改。用已发布课程复现问题，带上无认证上下文的对照。预渲染入口、带 `track` / `fromTrack` 的链接、从仓库根启动的 `/site/` 预览都要能打开。
2. **先共享，后分线。** 同一个目录由一个人负责；共享基础课及配套输出优先。每次只接一条能独立学习的路线，课程、实验、题库、模板、图表和清单作为一个可核验单元。缺少依赖时先留在工作分支，不发布半条路线。跨线链接和正式入口等目标已存在再接。
3. **分开审校和生成。** 每批核对译名与产品名、命令、单位、判断条件和答案含义。按中文版说明实际跑默认样例、恰好达标的边界和一个失败样例，用相同输入操作交互图。区分内置数据、学员要自己构造的反例和额外练习。不要用同一组答案换序冒充不同情境。最后由整合人一次性重建这批涉及的跟踪产物。
4. **每批先验收再推进。** 按目标分支跑 CI，验证同一提交的预览，再合并、核对生产页面和内容协商接口。后续批次应基于实际合入的主分支；若使用堆叠 PR，核实上层也触发检查。仅在验收后关闭相应 pending；未达站点收录门槛的条目继续保留。

### 验证认证入口、分片和题目

```bash
node site/build.js
node site/build.js --check
python3 scripts/audit_certifications.py
python3 scripts/audit_mcpa.py
python3 scripts/check_certification_editorial.py
python3 scripts/debias_certification_questions.py --provider aws --check
python3 scripts/debias_certification_questions.py --provider google --check
node --test site/test_certification_delivery.js site/test_certification_state.js site/test_teaching_contracts.js
```

这组检查补充而不取代 [本地验证](AGENTS.md#本地验证)。编辑检查只能发现已知模式，不代表全部内容经过逐字审校。课程的正文、测验与文件清单生成一份 JSON，每套测评独立生成一份。哈希以生成内容为准。不要提交 `site/certification-content/`，统计当前版本以目录引用为准，不统计本地旧缓存。

生产入口的认证数据预算按 gzip 6 级单独核算，不含通用页面脚本、字体或图片。共享目录最多 110 KiB；单课另外最多 20 KiB，单套测评另外最多 32 KiB。先检查是否误把正文或整库带回目录，不要为消除失败直接提高上限。旧版缓存页面仍可使用兼容文件 `certification-data.js`，新入口不应请求它。

用 `node scripts/serve-agent-site.js` 联调线上路由。浏览器检查分组导航、补充课程的返回链接、课末跳转、答题后刷新恢复和移动端布局。打开普通核心课不取认证数据，补充课和路线只取目录，打开具体认证课或测验时才多取一个分片。测试脚本 `scripts/test_ui_display.js` 会用真实浏览器验证这些入口的资源请求。

## 课程目录与站点数据

`site/build.js` 读取 README、ROADMAP、课程正文、术语表和路径清单。更新课程时：

1. 在 README 与 ROADMAP 对应阶段的表格中登记课程，并更新 README 阶段标题的课数。
2. ROADMAP 课程名使用指向实际目录的 Markdown 链接；状态使用 `✅`、`🚧`、`⬚`。
3. ROADMAP 的单课时长与正文一致，阶段小时数由该阶段各课时长汇总。专项路径按 `learning-paths/*.json` 维护必修顺序和估算。
4. 运行 `node site/build.js`，检查并提交 `site/data.js` 及受影响的跟踪文件。
5. 运行 `node site/build.js --check` 和 `python3 scripts/audit_lessons.py --strict`。

构建器识别以下格式：

- 阶段标题：`### Phase N: Name \`X lessons\``，或现有的 `<details>` / `<summary>` 形式。
- 课程表格：`| # | Lesson | Type | Lang |`；综合项目表格：`| # | Project | Combines | Lang |`。
- `Lang` 列接受语言名以及解析器支持的语言图标。

构建产物的改动应与源文件相符。课程、时长、术语或路径更新都可能改变站点数据。
`site/lessons/`、`site/sitemap.xml`、`site/llms.txt` 等忽略文件由部署构建生成。

## 共享样式与部署配置

HTML 在浏览器最多缓存 5 分钟，样式表缓存 1 天。改了样式却不升级版本号，回访读者会用旧样式渲染新页面。

- 改 `site/style.css` 或 `site/header.js`：升级 `lib/site-navigation.js` 的 `HEADER_ASSET_VERSION`。
- 改 `certifications.css`、`roadmap.css`、`projects.css`、`landscape.css` 等共用样式表：升级 `site/build.js` 的 `SHARED_STYLE_VERSION`，并同步 `site/test_build_artifacts.js` 中的 `release`。
- 改其他在 HTML 里写死日期版本号的样式表，例如 `highlights.css`、`code.css`、`lesson-walkthrough.css`：在每个引用它的 HTML 中升级 `?v=`。
- 改由 `site/header.js` 按需加载的脚本：升级该文件中对应的版本号。
- 其余共享脚本多按内容自动取版本号。升级后运行 `node site/build.js`，提交受影响的页面。

颜色取值以 `site/style.css` 为准。增改颜色 token 时，同步 `skills/course-style/references/tokens.md` 和 `skills/motion-figure/references/tokens.md`；`site/test_design_tokens.js` 会检查两边一致。

Vercel 先匹配 `vercel.json` 的 `routes`，命中后不再套用 `headers`。需要覆盖全站的响应头写在 `routes` 首条，并设置 `"continue": true`；写在 `headers` 里，首页、阶段页和术语页都拿不到。
修改 `vercel.json` 后运行：

```bash
node scripts/test_agent_negotiation.js
node --test scripts/test_agent_search.js site/test_compare.js
```

`scripts/test_function_bundles.js` 用 Vercel 的路由编译器检查同一份配置，依赖安装方式见 [build.yml](.github/workflows/build.yml)。部署后用 `curl -I` 复核线上响应头。

## 搜索与 AI 可见性

- 站名、`og:locale`、大图预览许可和导航页结构化数据由 `site/build-head.js` 在构建末尾统一补齐，新页面不必手写；站名统一为「AI 工程从零开始」。
- 由脚本渲染的列表（项目、认证路线）要同时输出静态链接，且用规范地址：多数 AI 爬虫不执行脚本。`site/test_build_head.js` 会检查项目页和认证课都有静态入口。
- 服务端已写好标题和结构化数据的页面，浏览器脚本不要再改写，搜索引擎读的是渲染后的结果。
- 正式站部署成功后，`.github/workflows/indexnow.yml` 自动把最近两天更新的页面提交给必应等搜索引擎。改动全站标题或结构化数据后，手动运行一次 `node scripts/indexnow-ping.mjs`。

## 代码演练场

`site/build.js` 还会用 esbuild 打包代码演练场（Playground）：`site/playground/` 的源码打包到
`site/playground/dist/`，文件名带内容 hash；`site/playground-map.json` 列出每节课的代码文件、能否在浏览器中运行
（来自 `scripts/playground/compat.json`）以及打包文件名。课程页只在读者点击「在浏览器中运行」或「演练场」时才读取清单并加载打包文件，
Pyodide 从 cdn.jsdelivr.net 加载。这三类产物都由部署构建生成，不提交。没有安装 esbuild 时构建会跳过打包和清单，
课程页只显示本地运行命令。`node site/build-playground.js --budget-kb=250` 单独打包，主 chunk 超过 gzip 预算时失败。

修改课程 `code/`、`outputs/` 或演练场运行时后，CI 的 playground job 会在 Node.js 中用 Pyodide 逐课运行，
并与 `compat.json` 比对。提示文件过期时，在 Node.js 24 或更高版本上重跑改动的课程，写回结果并提交 `compat.json`：

```bash
npm ci --no-audit --no-fund
node scripts/playground/verify.mjs --check --only 'phases/03-deep-learning-core/06-optimizers'
node scripts/playground/verify.mjs --write --only 'phases/03-deep-learning-core/06-optimizers'
```

校验器会从 cdn.jsdelivr.net 下载课程导入的 Python 包，缓存在 `~/.cache/pyodide-packages`。

## 可复用产物

将产物放在对应课程的 `outputs/` 中：

- 提示词：`prompt-*.md`。
- 单文件技能：`skill-*.md`。
- 完整技能包：`<skill-name>/SKILL.md`，附带所需脚本和参考文件。

frontmatter 的 `name`、`description`、`phase`、`lesson` 应与用途及所在课程一致，
技能还可提供 `version` 与 `tags`。格式示例见 [课程模板](LESSON_TEMPLATE.md#产出文件格式)。
站点构建器与 `scripts/install_skills.py` 从各课目录发现产物。

课程导师技能以 `skills/` 为源；更新后同步 `.claude/skills/` 中的对应副本，
并运行 `node site/test_build_artifacts.js` 验证分发契约。

## 代码与写作

- 按课程声明的依赖运行实现与测试，提供真实输出。
- 代码清楚表达行为；必要注释说明不变量、边界和设计原因，教学推导放在正文。
- 根据课程目标选择语言，从最小可运行实现逐步引入框架。
- 用 Mermaid、SVG 或已注册的交互图表解释概念。新增或修改交互图表后，运行 `node scripts/audit_lesson_figures.js --only <name>`，结果须为 `TOTAL 0`：标签不重叠、不超出画布，文字不小于 9px，桌面宽度下不需要横向滚动。脚本需要 `CHROME_PATH`，并且 `NODE_PATH` 中要有 `puppeteer-core`；`--shots <dir>` 会保存失败图表的截图。
- 写作使用准确、直接的中文；事实引用原始规范、论文或官方文档。

## 提交 Pull Request

手册、速查表和编程练习分别遵循 [手册契约](manuals/AUTHORING.md)、[速查表契约](cheatsheets/AUTHORING.md) 和 [练习契约](practice/AUTHORING.md)。
它们使用独立清单与构建器，不计入 README 与 ROADMAP 的核心课数。
练习检查器应拒绝空实现和每个已登记的错误实现；题面、提示、解析与学习者可见反馈使用简体中文，函数签名与机器枚举保持不变。
手册子标题需要保留跨页引用的稳定锚点。翻译标题时，用现有显式锚点语法保存所属章节前缀和原始标题 slug，并运行手册审计。

1. 从最新 `main` 创建分支，完成一个明确目标的改动。
2. 按 [AGENTS.md](AGENTS.md#本地验证) 运行受影响的检查。完整 CI 命令见 [build.yml](.github/workflows/build.yml)。
3. 站点改动先构建，再按 [AGENTS.md 的预览方式](AGENTS.md#本地验证) 在浏览器中检查受影响页面和交互。
4. 使用中文约定式提交标题，例如 `docs:`、`sync(zh):`、`fix(site):`。新增课程按课组织原子提交，批量同步按可审查批次组织。
5. 向 `fancyboi999/ai-engineering-from-scratch-zh` 的 `main` 提交 PR，按模板记录改动、验证与边界。

```bash
gh pr create --repo fancyboi999/ai-engineering-from-scratch-zh --base main --head <branch>
```

参与讨论请遵循 [行为准则](CODE_OF_CONDUCT.md)。分发时按 [MIT 许可](LICENSE) 保留版权声明和许可声明。
