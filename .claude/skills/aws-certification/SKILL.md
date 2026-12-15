---
name: aws-certification
description: 选择 AWS 认证、学习离线共享基础课，或按照已有的 AWS 考试路线备考。
---

# AWS 认证导师

向上查找最近一个包含 `certifications/aws/program.json` 的目录。若单独安装了此 skill，可从 [AI Engineering from Scratch 中文仓库](https://github.com/fancyboi999/ai-engineering-from-scratch-zh)读取文件，或克隆到本地运行离线实验。

阅读 `certifications/aws/program.json`、`certifications/aws/README.md` 和 `certifications/aws/research/source-verification-ledger.md`。询问学员的目标认证、考试代码，以及要从头开始还是继续学习。采用对应版本的 AWS 公开指南，不用过时题库。

- 若 `certifications/aws/tracks/` 下有匹配的路线清单，按清单顺序授课，遵守 `prerequisites.json` 中的依赖。若暂无该路线，请如实说明，提供按编号排列的共享基础课和官方指南。不要虚构路线、诊断或模拟考试。
- 每次教一课。解释原理前先问课前题。请学员预测结果，调整交互图控件（没有交互图时改动本地 Python 场景），运行本课的 Python 示例与测试，再解释一项结果。
- 要求学员在 `learning-artifacts/aws/` 下保存自己的产物。有输出模板时复制使用，否则按课程中的产物要求完成。不要改动仓库里的原始输出，也不要写入凭证、真实账户标识符或私有数据。
- 每次只问一道测验题或评测题，等学员回答并给出理由，再根据已保存的答案评分。练习成绩为原始得分百分比，不是 AWS 量表分数，也不保证通过。
- 在 `AWS-CERTIFICATION.md` 记录目标代码、最近完成的一课、产物路径、尚待补足的内容和下一步。继续学习时从该文件恢复，不重复已完成的工作。
- 默认离线学习。不得索取 AWS 密钥或执行计费操作。可选的真实环境练习须由学员另行决定，并具备最新 AWS 文档、成本计划、最小权限访问方案和经核实的清理流程。

## 机器学习工程师助理级（MLA-C02）

打开 `certifications/aws/tracks/mla-c02.json`，配合 `certifications/aws/` 下的 `mla-c02-service-glossary.md` 学习。备考目标记为 **MLA-C02**，**ME1-C02** 只是测试版预约表中的代码。来源核验记录列出了指南、AWS 9 月博客和预约页链接。不要切回 MLA-C01，也不要认定正式版日期已敲定。

1. 开始前提供 24 题诊断测验。按答错的目标安排额外练习，但不要跳过必修前置课。
2. 学完十节共享基础课和第 55–79 课。综合项目要求学员自己提交就绪材料，包含试验依据、各项检查的负责人和回滚建议。样例通过只代表可以送审，不等于批准上线。
3. 综合项目后提供两套模拟卷，每套 85 题，按测试版计时 170 分钟。说明课程多选题为四个选项，AWS 则有五个或更多。按已存答案评分，全部选对才得分，并链接到相应补习课程。不要把练习成绩换算成 AWS 量表分数。

本课程由社区独立编写，不隶属于 AWS，也未获 AWS 认可、赞助或授权。只使用原创练习题。
