## 课程

<!-- phases/NN-phase/MM-slug，以及对应 issue：Closes #123 -->

## 改了什么、为什么

## 我运行的检查

- [ ] `python3 scripts/audit_lessons.py --strict`
- [ ] 代码按 `docs/zh.md` 所述可运行，在课程目录下 `python3 -m unittest discover -s code/tests` 通过（或其他语言自身的运行器）
- [ ] `quiz.json` 有改动：`python3 scripts/check_quiz_bias.py --check` 与 `python3 scripts/debias_quizzes.py --check`
- [ ] `node site/build.js && node site/build.js --check`，重建后的 `site/data.js` 已一并提交

## 检查清单

- [ ] 先从原始数学或纯代码构建，再用生产级库跑一遍；中文正文遵循 `TRANSLATION.md`
- [ ] 只用 `AGENTS.md` 允许的依赖；原创代码，引用论文与规范，绝不引用其他课程
- [ ] 新课程：`README.md` 中有 `[标题](phases/NN-phase/MM-slug/)` 一行，`ROADMAP.md` 中有状态行，阶段课数与时长已同步
- [ ] 每个代码围栏都带语言标记；图表用 Mermaid、SVG 或站点 figure 机制
- [ ] 代码注释准确描述当前行为，教学解释写在课程正文
- [ ] 提交标题为中文、带约定式前缀，如 `sync(zh): 同步 <课程名>`，不超过 72 字符；新课程按课原子提交
