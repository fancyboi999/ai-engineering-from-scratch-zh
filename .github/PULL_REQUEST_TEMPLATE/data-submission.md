## 本 PR 新增或修改了什么

<!-- 每个 PR 只放一个条目：工具全景条目、术语、面试题、练习题、对比页或速查表。Closes #123 -->

## 证据

- 官方来源：
- 核查日期（YYYY-MM-DD）：
- 仅工具全景：star 数或公开文档 URL，以及最近发布日期：

## 我运行的检查

- [ ] 工具全景：`node site/build-landscape.js --check` 与 `node --test site/test_landscape.js`
- [ ] 术语表：`node site/build.js` 能无报错解析 `glossary/terms.md`，且重建后的 `site/data.js` 已一并提交
- [ ] 面试题：`node scripts/interviews/validate.js` 与 `node site/build-interviews.js --check`
- [ ] 练习题：`python3 scripts/practice/validate.py <id> --write`，再跑 `python3 scripts/practice/validate.py`
- [ ] 对比页：`node --test site/test_compare.js` 与 `node site/build-compare.js --check`
- [ ] 速查表：`node site/build-cheatsheets.js --check` 与 `node site/build-cheatsheets.js --check-quality`

## 检查清单

- [ ] 已阅读对应板块的规则：`landscape/README.md`、`interviews/AUTHORING.md`、`practice/AUTHORING.md`、`cheatsheets/AUTHORING.md`，或 `glossary/terms.md` 的词条格式
- [ ] 链接不带联盟、推荐或跟踪参数
- [ ] diff 中没有不应提交的生成文件（`site/data.js` 是中文仓跟踪产物，数据变动时须重建并提交；`site/landscape-data.js`、生成的面试 README 等不提交）
- [ ] 提交标题为中文、带约定式前缀，如 `feat(landscape): 添加 <工具名>`，不超过 72 字符
