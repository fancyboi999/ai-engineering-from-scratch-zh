# Google Cloud 认证课程

这是社区独立编写的 Google Cloud 认证备考课程。

**Generative AI Leader（`GAI-L`）**：11 课、12 题诊断测验、50 题全真模拟考试，另有[Cloud Digital Leader 衔接指南](CLOUD_DIGITAL_LEADER_BRIDGE.md)。

**Associate Cloud Engineer（`ACE`）**：7 课、12 题诊断测验、50 题全真模拟考试，另有无需凭据的 Cloud Run MCP 综合项目，为 AI agent 提供政策检索。

**Professional Cloud Architect（`PCA`）**：7 课、12 题诊断测验、56 题全真模拟考试，另有[两个原创练习案例](PCA_CASEBOOK.md)和架构决策材料。

**Professional Machine Learning Engineer（`PMLE`）**：8 课、12 题诊断测验、55 题全真模拟考试，另有带监控的离线机器学习发布综合项目，依据 2026 年 6 月 1 日英文指南。

**Professional Cloud DevOps Engineer（`DEVOPS`）**：7 课、12 题诊断测验、50 题全真模拟考试，另有离线生产发布演练。

本课程不隶属于 Google，未获 Google 的认可、赞助或授权。课程不颁发认证，也不保证通过考试。

## 已发布路线

| 代码 | 认证 | 测评 | 官方指南 | 课数 |
|---|---|---|---|---|
| GAI-L | [Google Cloud Generative AI Leader](tracks/gai-l.json) | 12 题诊断测验、50 题全真模拟考试（每套 90 分钟） | [考试指南 PDF](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf) | 11 课 |
| ACE | [Google Cloud Associate Cloud Engineer](tracks/ace.json) | 12 题诊断测验、50 题全真模拟考试（每套 120 分钟） | [考试指南 PDF](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf) | 7 课 |
| PCA | [Google Cloud Professional Cloud Architect](tracks/pca.json) | 12 题诊断测验、56 题全真模拟考试（每套 120 分钟） | [考试指南 PDF](https://services.google.com/fh/files/misc/professional_cloud_architect_exam_guide_english.pdf) | 7 课 |
| PMLE | [Google Cloud Professional Machine Learning Engineer](tracks/pmle.json) | 12 题诊断测验、55 题全真模拟考试（每套 120 分钟） | [考试指南 PDF](https://services.google.com/fh/files/misc/professional_machine_learning_engineer_exam_guide_english_new.pdf) | 8 课 |
| DEVOPS | [Google Cloud Professional Cloud DevOps Engineer](tracks/devops.json) | 12 题诊断测验、50 题全真模拟考试（每套 120 分钟） | [考试指南 PDF](https://services.google.com/fh/files/misc/112326_professional_cloud_devops_engineer_exam_guide_english.pdf) | 7 课 |

## 课程索引

### 公共基础（`00`～`05`）
- [00 · 分清生成式 AI 的能力与基础模型的局限](lessons/00-generative-ai-and-model-limits/)
- [01 · 根据工作负载选择合适的 Google 基础模型](lessons/01-gemini-models-and-model-selection/)
- [02 · 通过 prompt 设计、上下文和采样控制模型行为](lessons/02-prompts-and-context/)
- [03 · 用外部依据和 RAG 让回答有据可查](lessons/03-grounding-and-retrieval/)
- [04 · 评估模型输出并设计人工在环控制](lessons/04-output-evaluation-and-human-review/)
- [05 · 用负责任的 AI、隐私控制和 SAIF 治理 AI 系统](lessons/05-responsible-ai-and-data-governance/)

### Generative AI Leader

- [30 · 选择合适的 Google Cloud 生成式 AI 产品层级](lessons/30-google-cloud-product-selection/)
- [31 · 优先落地高价值的生成式 AI 用例和工作流](lessons/31-use-case-and-workflow-prioritization/)
- [32 · 推动生成式 AI 落地与变革管理](lessons/32-adoption-and-change-management/)
- [33 · 衡量生成式 AI 的业务价值、成本来源与投资回报](lessons/33-business-value-and-success-metrics/)
- [34 · 综合项目：为管理层设计生成式 AI 推广策略](lessons/34-leader-rollout-strategy-capstone/)

### Associate Cloud Engineer

- [40 · 设置项目、结算与配额](lessons/40-projects-billing-and-quotas/)
- [41 · 选择并部署 Google Cloud 计算资源](lessons/41-compute-and-deployment/)
- [42 · 规划并部署存储与数据服务](lessons/42-storage-and-data-solutions/)
- [43 · 配置网络并审核基础设施即代码](lessons/43-networking-and-infrastructure-as-code/)
- [44 · 运维 Google Cloud 服务并排查故障](lessons/44-operating-cloud-solutions/)
- [45 · 管理 IAM 与无密钥工作负载身份](lessons/45-iam-and-workload-identity/)
- [46 · 在 Cloud Run 上发布需要身份验证的 MCP 服务](lessons/46-cloud-run-mcp-service-capstone/)

### Professional Cloud Architect

- [60 · 把云端需求转化为架构决策](lessons/60-architecture-requirements-and-tradeoffs/)
- [61 · 配置混合基础设施与 AI 工作负载](lessons/61-hybrid-infrastructure-and-ai-workloads/)
- [62 · 设计云端信任边界并证明合规](lessons/62-cloud-trust-boundaries-and-compliance/)
- [63 · 优化云端流程和单位经济效益](lessons/63-process-optimization-and-cost/)
- [64 · 用证据把关，完成云迁移](lessons/64-migration-and-implementation-gates/)
- [65 · 用 SLO 和恢复演练运维云服务](lessons/65-reliability-and-operations/)
- [66 · 用一套完整材料论证云架构方案](lessons/66-cloud-architecture-packet-capstone/)

### Professional Machine Learning Engineer

- [80 · 规划生产级机器学习项目](lessons/80-ml-lifecycle-and-exam-orientation/)
- [81 · 选择低代码模型和 AI API](lessons/81-low-code-model-and-api-selection/)
- [82 · 准备机器学习数据并追踪实验](lessons/82-data-features-and-experiments/)
- [83 · 扩展训练规模并调优模型](lessons/83-training-systems-and-tuning/)
- [84 · 提供模型服务、扩缩容与回滚](lessons/84-inference-scaling-and-rollout/)
- [85 · 编排机器学习流水线和再训练](lessons/85-ml-pipelines-and-retraining/)
- [86 · 监控并保护 AI 解决方案](lessons/86-model-monitoring-and-responsible-ai/)
- [87 · 综合项目：发布受监控的机器学习模型](lessons/87-ml-release-capstone/)

### Professional Cloud DevOps Engineer

- [100 · 治理 DevOps 环境](lessons/100-govern-devops-environments/)
- [101 · 构建并保护交付流水线](lessons/101-build-and-secure-delivery/)
- [102 · 发布应用、基础设施和模型](lessons/102-release-apps-infrastructure-and-models/)
- [103 · 管理服务可靠性与事故响应](lessons/103-manage-service-reliability/)
- [104 · 观测工作负载与排查故障](lessons/104-observe-and-troubleshoot-workloads/)
- [105 · 优化性能与成本](lessons/105-optimize-performance-and-cost/)
- [119 · 演练一次 DevOps 生产发布](lessons/119-devops-release-capstone/)

## 入门与编写

- 从[入门指南](GETTING_STARTED.md)或 [Google 认证辅导技能](../../skills/google-certification/SKILL.md)开始。
- 在 [Cloud Digital Leader 衔接指南](CLOUD_DIGITAL_LEADER_BRIDGE.md)中比较重叠考点。
- [来源核验记录](research/source-verification-ledger.md)列出考试指南网址，以及 Vertex AI 到 Gemini Enterprise Agent Platform 的名称变更。
- 本课程在 GitHub 和网站上发布，不纳入 EPUB/PDF 电子书构建流程或机器翻译流水线。
