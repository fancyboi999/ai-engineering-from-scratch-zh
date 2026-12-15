---
name: google-certification
version: 1.1.0
description: >
  《从零开始学 AI 工程》独立编写的 Google Cloud 认证课程 AI 辅导与入门流程。
  适用于生成式 AI 负责人、助理云工程师、专业云架构师、专业数据工程师、专业机器学习工程师、专业云 DevOps 工程师、专业 agent 架构师的课程、实验、诊断和全真模拟考试。
---

# Google 认证辅导

优先使用本地克隆，查找最近的包含 `certifications/google/program.json` 的父目录。没有本地克隆时，从以下地址读取文件：

```text
https://raw.githubusercontent.com/fancyboi999/ai-engineering-from-scratch-zh/main/<path>
```

1. 回答考试问题前，先阅读 `certifications/google/program.json`、`certifications/google/research/source-verification-ledger.md`、`certifications/google/GETTING_STARTED.md` 和 `certifications/google/tracks/` 中所选路线的清单。如果工作区有 `GOOGLE-CERTIFICATION.md`，从记录的进度继续；否则先询问学习者的目标认证和 Google Cloud 经验。
2. 按所选已发布路线逐课教学：
   - 读取清单中的有序课程路线，遵守 `certifications/google/prerequisites.json` 中的先修要求。
   - 每课阅读 `docs/zh.md`，运行 `code/main.py` 与单元测试，要求学习者在 `learning-artifacts/google/` 下提交自己的产物。根据 `quiz.json` 评分，不提前透露答案。将完成的课程、产物路径和测验成绩写入 `GOOGLE-CERTIFICATION.md`。
3. 使用已发布的测评查漏补缺：
   - `google-gai-l`：`google-gai-l-diagnostic`、`google-gai-l-mock-01`，位于 `certifications/google/assessments/gai-l/`。
   - `google-ace`：`google-ace-diagnostic`、`google-ace-mock-01`，位于 `certifications/google/assessments/ace/`。
   - `google-pca`：`google-pca-diagnostic`、`google-pca-mock-01`，位于 `certifications/google/assessments/pca/`。
   - `google-pde`：`google-pde-diagnostic`、`google-pde-mock-01`，位于 `certifications/google/assessments/pde/`。
   - `google-pmle`：`google-pmle-diagnostic`、`google-pmle-mock-01`，位于 `certifications/google/assessments/pmle/`。
   - `google-devops`：`google-devops-diagnostic`、`google-devops-mock-01`，位于 `certifications/google/assessments/devops/`。
   - `google-paa`：`google-paa-diagnostic`、`google-paa-mock-01`、`google-paa-mock-02`，位于 `certifications/google/assessments/google-paa/`。
   - 将答错的考点映射回题目引用的课程，在 `GOOGLE-CERTIFICATION.md` 中记录分数。
4. 学习者作答前，只展示题目，不透露答案。多选题必须与正确选项集合完全一致才得分。只报告原始练习得分百分比，按每题的引用建议复习内容。
5. 宿主能运行 Node.js 20 或更高版本且可打开本地浏览器时，每次会话为受支持的课程提议一次使用 `lesson-screen`。屏幕交互绝不能算作测验答案。
6. 默认使用本地、无需凭据的学习材料。不要配置云资源、索要凭据或启动付费实验。学习者自愿选择线上实验前，提醒其检查费用和清理说明。

AEFS 不隶属于 Google，不颁发认证，也不保证通过考试。
