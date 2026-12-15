# 开始备考 Google Cloud 认证

AEFS 为 Google Cloud 的各项认证提供独立学习路线：

| 你的目标 | AEFS 路线 | Google Cloud 官方页面 |
|---|---|---|
| 选择生成式 AI 产品、治理风险并推动落地 | **已上线：** [Generative AI Leader（`gai-l`）](tracks/gai-l.json)，11 课、12 题诊断测验、50 题全真模拟考试，另有[Cloud Digital Leader 衔接指南](CLOUD_DIGITAL_LEADER_BRIDGE.md) | [Generative AI Leader](https://cloud.google.com/learn/certification/generative-ai-leader) |
| 搭建、部署、运维和保护云工作负载 | **已上线：** [Associate Cloud Engineer（`ace`）](tracks/ace.json)，7 课、12 题诊断测验、50 题全真模拟考试，另有无需凭据的 Cloud Run MCP 综合项目，为 AI agent 提供政策检索 | [Associate Cloud Engineer](https://cloud.google.com/learn/certification/cloud-engineer) |
| 按业务、安全和可靠性要求设计及运维云解决方案 | **已上线：** [Professional Cloud Architect（`pca`）](tracks/pca.json)，7 课、12 题诊断测验、56 题全真模拟考试，另有[两个原创练习案例](PCA_CASEBOOK.md)和架构决策材料 | [Professional Cloud Architect](https://cloud.google.com/learn/certification/cloud-architect) |
| 设计、构建和运维有治理机制的数据系统 | **已上线：** [Professional Data Engineer（`pde`）](tracks/pde.json)，10 课、12 题诊断测验、50 题全真模拟考试，另有离线数据平台发布演练 | [Professional Data Engineer](https://cloud.google.com/learn/certification/data-engineer) |
| 训练、部署并运维预测式和生成式模型 | **已上线：** [Professional Machine Learning Engineer（`pmle`）](tracks/pmle.json)，8 课、12 题诊断测验、55 题全真模拟考试，另有带监控的离线机器学习发布综合项目，依据 2026 年 6 月 1 日英文指南 | [Professional Machine Learning Engineer](https://cloud.google.com/learn/certification/machine-learning-engineer) |
| 治理交付流水线，保障生产系统可靠运行 | **已上线：** [Professional Cloud DevOps Engineer（`devops`）](tracks/devops.json)，7 课、12 题诊断测验、50 题全真模拟考试，另有离线生产发布演练 | [Professional Cloud DevOps Engineer](https://cloud.google.com/learn/certification/cloud-devops-engineer) |
| 在 Google Cloud 上设计、构建、评估、部署和治理 agent | **已上线：** [Agentic Architect（`google-paa`）](tracks/google-paa.json)，25 课、15 题诊断测验、两套各 55 题全真模拟考试，另有部署 ADK 与 MCP 的综合项目 | [Agentic Architect](https://cloud.google.com/learn/certification/agentic-architect) |

可以使用 [Google 认证辅导技能](../../skills/google-certification/SKILL.md)选择路线、互动学习，并在 `GOOGLE-CERTIFICATION.md` 中记录进度。请兼容的 agent 使用 `google-certification`，或在 Claude Code 中运行 `/google-certification`。

运行实验或测试前，先在本地检出仓库，或下载本课的 `code/` 和 `outputs/` 目录，放在同一课程目录下。以 PCA 实验为例，在该目录中运行 `python3 code/main.py` 和 `python3 -m unittest discover -s code/tests -v`。若缺少文件，可以继续阅读，但应注明实验尚未运行。

考试指南链接及 Vertex AI 到 Gemini Enterprise Agent Platform 的名称变更见[来源核验记录](research/source-verification-ledger.md)。

**ACE：** 先做[诊断测验](assessments/ace/diagnostic.json)，也可以打开[网页路线](https://aieng-zh.cn/certification?id=google-ace)互动答题。选 14 天或 28 天计划，依次完成第 40～46 课，再做 120 分钟的[全真模拟考试](assessments/ace/mock-01.json)。实验默认离线运行，综合项目中的云端操作手册可选。

**PMLE：** 先做[诊断测验](assessments/pmle/diagnostic.json)，也可以打开[网页路线](https://aieng-zh.cn/certification?id=google-pmle)互动答题。按 14 天或 28 天计划学完第 80～87 课，再做 120 分钟的[全真模拟考试](assessments/pmle/mock-01.json)。综合项目演练晋级、回滚和事件升级，不部署云资源。

**DEVOPS：** 先做[诊断测验](assessments/devops/diagnostic.json)，也可以打开[网页路线](https://aieng-zh.cn/certification?id=google-devops)互动答题。选择 14 天或 28 天计划，完成第 100～105 课，在第 119 课演练发布后，参加[限时模拟考试](assessments/devops/mock-01.json)。

**PDE：** 先做[诊断测验](assessments/pde/diagnostic.json)，也可以打开[网页路线](https://aieng-zh.cn/certification?id=google-pde)互动答题。按 14 天或 28 天计划学习，在第 139 课演练发布，之后完成 120 分钟的[全真模拟考试](assessments/pde/mock-01.json)。所有 PDE 实验都使用本地样例，不需要云凭据。

AEFS 不隶属于 Google，最新考试信息请以 Google 官方页面为准。
