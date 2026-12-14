## 翻译范围与文件

<!-- 涉及的阶段/课程/文档与改动文件。Closes #123 -->

## 改动类型

- [ ] 课程中文正文修订（`phases/<phase>/<lesson>/docs/zh.md`）
- [ ] `quiz.json` 中文题面/选项修订
- [ ] README、站点界面文案或其他文档中文修订
- [ ] 上游同步带来的中文跟进（注明上游提交）

## 我运行的检查

- [ ] `python3 scripts/audit_lessons.py --strict`（涉及课程时）
- [ ] `quiz.json` 有改动：`python3 scripts/check_quiz_bias.py --check`，正确答案内容未变
- [ ] `node site/build.js && node site/build.js --check`，重建后的 `site/data.js` 已一并提交

## 检查清单

- [ ] 已阅读 `TRANSLATION.md`，术语、章节标题与选项长度规则均已遵守
- [ ] 译文经母语者撰写或审校；不使用外部 LLM API 做翻译
- [ ] 代码块、命令、链接与数字与英文原文一致，未改动代码行为
- [ ] 批量同步按可审查的逻辑批次提交，不整文件覆盖中文保护层
- [ ] 提交标题为中文、带约定式前缀，如 `sync(zh): 修订 <范围> 译文`，不超过 72 字符
