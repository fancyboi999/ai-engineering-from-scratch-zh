# 综合项目：为管理层设计生成式 AI 推广策略

> 把产品层级选择、回答依据、评估关卡、SAIF 治理、变革管理和投资回报要求整合成一份可提交董事会的 Google Cloud 推广蓝图。

**类型：** 动手构建
**语言：** Python
**前置要求：** [推动生成式 AI 落地与变革管理](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F32-adoption-and-change-management)、[衡量生成式 AI 的业务价值、成本来源与投资回报](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F33-business-value-and-success-metrics)
**预计时间：** ~45 分钟

## 学习目标
- 把 Generative AI Leader 考试的四个领域整合为一套连贯、分阶段的企业推广策略
- 让高管发起人、IT 安全、法务与合规、数据负责人和一线部门骨干共同明确上线条件
- 分多个季度安排快速见效项目、受治理的 RAG 助手和定制 Agent Platform 工作负载
- 把 SAIF 安全、隐私控制与人工在环审核同可量化的技术和业务 KPI 配套
- 用自动就绪检查器验证提交董事会的完整推广蓝图

## 覆盖四个领域的管理层推广蓝图

企业扩大生成式 AI 预算前，需要依次回答四个问题：

1. **基础与匹配度（领域 1）：** 生成式 AI 是合适的方法吗？是否已经明确应对基础模型的局限？
2. **Google Cloud 产品层级（领域 2）：** 各批次是否选择了刚好满足要求的 Google Cloud 产品层级？备选包括集成 Gemini 的 Workspace、NotebookLM、Gemini Enterprise、预训练 API 和 Gemini Enterprise Agent Platform。
3. **输出质量与运维（领域 3）：** 接入生产流量前，是否已经定义 prompt、依据来源、评估套件、漂移监控和人工审核等级？
4. **业务策略与治理（领域 4）：** SAIF 安全、IAM 最小权限、隐私控制、分角色培训、可接受使用政策和净投资回报检查点是否各有明确的负责人？

```mermaid
flowchart TD
    W1["第一批：快速提效<br/>Workspace with Gemini 与可接受使用政策"] --> Gate1{"关卡 1：<br/>采纳和政策检查"}
    Gate1 -->|通过| W2["第二批：有依据的知识问答<br/>Gemini Enterprise 与 Agent Search RAG"]
    W2 --> Gate2{"关卡 2：<br/>依据充分程度、ACL 和投资回报检查"}
    Gate2 -->|通过| W3["第三批：定制工作流<br/>Gemini Enterprise Agent Platform、人工审核和 SAIF"]
```

## 利益相关方职责矩阵

| 参与方 | 负责的主要决策 | 需要签字的关卡 |
|---|---|---|
| **高管发起人** | 预算、项目组合优先级、跨组织支持 | 各批次拨款和季度投资回报评审 |
| **安全与法务（SAIF）** | IAM 最小权限、Security Command Center、隐私和合规 | 上线前的威胁与数据边界审核 |
| **数据与平台负责人** | 来源时效性、ACL 一致性、模型版本锁定、漂移监控 | 评估基线与回滚准备 |
| **部门推广骨干** | 分角色培训、prompt 库、一线反馈闭环 | 试点采纳率和可用性验收 |

## 拆解一份分三批推进的蓝图

随课参考产物（`outputs/executive-rollout-blueprint.json`）中，Aurelia Financial Services 将 Google Cloud 生成式 AI 项目分三批推进，每批都有放行条件，不是同时上线：

- **第一批（Workspace 办公提效）：** 启用集成 Gemini 的 Google Workspace，同时公布可接受使用政策，开展分角色培训。每封邮件和每份文档都由人起草、发送，风险较低。只有周活跃使用率达到 70%，且没有违反影子 AI 政策的记录，才为第二批拨款。
- **第二批（企业政策 RAG）：** 部署 Gemini Enterprise，按 ACL 检索 Drive 和 Confluence。数据与平台负责人在建立索引前清理过期政策 PDF，验证依据充分率达到 92%，访问控制与源系统保持 100% 一致。
- **第三批（在 Agent Platform 上定制理赔分诊）：** 在 Gemini Enterprise Agent Platform 上引入后果重大的多模态工作流，锁定 Gemini 快照，启用自动漂移告警、Security Command Center 中的 SAIF 监控、FinOps token 上限，并要求核保人签字批准。

## 董事会评审就绪清单

向管理层指导委员会提交生成式 AI 策略前，核对以下五项：

1. **方法与产品层级合适：** 确定性规则和表格机器学习留给常规代码或 BigQuery ML；先考虑成品 SaaS，再考虑定制平台。
2. **签字人明确：** 高管发起人、安全与法务、数据与平台负责人和部门推广骨干各自有明确职责。
3. **SAIF 与负责任的 AI 控制：** 生产数据进入系统前，最小权限 IAM、Security Command Center、隐私控制（匿名化或假名化）和 AI 使用披露机制均已生效。
4. **已测量技术与业务 KPI：** 每批都将依据充分程度和时延与实际采纳率、工作周期及正的月净收益联系起来。
5. **推广可逆：** 对 prompt、模型和评估集进行版本管理，上线后发生漂移时可以快速回滚。

## 交互实验

调整 SAIF 和人工审核成熟度、价值与 KPI 证据，以及董事会的审批阈值，观察企业推广蓝图是可以直接送审、只能有条件地启动第一批，还是需要整改。

```figure
google-34-leader-capstone
```

## 实践实验

阅读 `code/main.py` 和 `outputs/executive-rollout-blueprint.json`。综合项目检查器覆盖四个考试领域，逐项验证批次顺序、产品层级选型、回答依据与人工审批规则、SAIF 安全措施、相关方签字，以及净投资回报是否为正。

```bash
python3 certifications/google/lessons/34-leader-rollout-strategy-capstone/code/main.py
```

## 交付产物

- `outputs/executive-rollout-blueprint.json`：一份供管理层使用的三批次生成式 AI 推广蓝图，覆盖集成 Gemini 的 Workspace、Gemini Enterprise RAG 和 Gemini Enterprise Agent Platform，并包含 SAIF 和投资回报关卡。

## 验证

运行综合项目测试套件，验证跨领域就绪检查、批次顺序、利益相关方覆盖、SAIF 关卡和投资回报：

```bash
python3 -m unittest discover -s certifications/google/lessons/34-leader-rollout-strategy-capstone/code/tests -v
```

## 综合项目关联

本课就是 Generative AI Leader 综合项目。蓝图通过所有自动检查并完成 50 题全真模拟考试（`google-gai-l-mock-01`）后，你就练习过 Google Cloud Generative AI Leader 官方考试指南中的全部目标。

## 官方资料

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf) (checked 2026-12-11)
- [Google Cloud Generative AI Leader 认证页面](https://cloud.google.com/learn/certification/generative-ai-leader) (checked 2026-12-11)
