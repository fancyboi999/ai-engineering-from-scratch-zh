# 人工审批、Cloud Audit Logs 与 agent 治理

> 高影响操作先由人审批，用不可篡改的 Cloud Audit Logs 留证，再借助 Agent Registry 和紧急停用开关管理整个生命周期。

**类型：** 动手构建
**语言：** Python
**前置要求：** [Model Armor、prompt 注入防护与数据边界](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F36-secrets-prompt-injection-and-data-boundaries)
**预计时间：** ~120 分钟

## 学习目标

- 按风险范围给操作分级，对不可逆或高价值的写操作强制执行**人工参与审批（HITL）**
- 保留不可篡改的 **Cloud Audit Logs** 管理活动与数据访问日志，关联用户、agent 身份、工具参数和审批人
- 在 **Agent Registry** 管理 agent 与 MCP 服务器的评审、版本、归属、弃用和紧急停用
- 制定合规留存规则，并用紧急开关在数秒内停止异常操作
- 检查企业治理策略的审批门槛、审计完整性、注册归属和停用准备

## 问题背景

运维团队在财务、人力和基础设施部门部署了十二个自主 agent。一个 agent 误删预发布数据库副本后，没人知道它归谁负责、哪个用户发起了调用、有没有人批准删除，也不知道如何跨项目停用它，似乎只能手动删除整个 Cloud Run 服务。

Professional Agentic Architect 考试指南第 5.2 节聚焦**治理、合规、人工审批、可审计性与紧急停用机制**。

## 核心概念

### 分级授权、不可篡改的审计记录和紧急开关

```mermaid
flowchart LR
    A["agent 提议执行操作"] --> C{"风险级别？"}
    C -->|只读| EX["执行并记录数据访问日志"]
    C -->|低风险可逆操作| CB["按策略检查<br/>执行并写审计日志"]
    C -->|高影响或不可逆操作| HITL["人工审批<br/>（审批人和到期时间）"]
    HITL -->|已批准| EX2["执行并保存不可篡改的<br/>Cloud Audit Logs"]
    HITL -->|拒绝或过期| RJ["阻止并记录拒绝原因"]
```

企业治理需要四项支撑：

1. **按风险分级的人工审批（HITL）**：授权范围内的只读查询可以自主完成。可逆的低影响操作受费用与频率限制。删除、对外转账、修改 IAM 等不可逆或高影响操作必须明确取得人工批准。批准记录要绑定本次操作完整参数的哈希值，且只在短时间内有效。
2. **不可篡改的 Cloud Audit Logs 和决策记录**：确保记录**管理活动（Admin Activity）**和**数据访问（Data Access）**，导出到受留存策略保护的目标，例如启用 Bucket Lock 的 Cloud Storage，或配有留存控制的 BigQuery。关联记录 `trace_id`、`caller_id`、`agent_identity`、`tool_name`、`payload_hash` 和 `approver_id`。
3. **通过 Agent Registry 治理生命周期**：为每个生产 agent 和 MCP 服务器在 **Agent Registry** 中指定负责团队、评审日期、版本标签和风险级别。
4. **紧急停用开关**：准备集中控制的功能开关、IAM 拒绝策略或 Agent Registry 停用机制。目标是在数秒内切断写操作，不必重新部署全部代码。

## 交互实验

```figure
google-37-governance-audit
```

逐步查看治理流程，检查风险定级、人工批准与请求参数的绑定、不可篡改的日志记录和紧急停用操作。

## 实践实验

为运维 agent 建立治理与审计策略，覆盖分级审批、参数哈希绑定、Cloud Audit Logs 导出与留存锁、Agent Registry 负责人信息和经过验证的紧急开关。

## 交付产物

[`outputs/governance-audit-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/37-human-approval-auditability-and-governance/outputs/governance-audit-policy.json) 声明操作风险分级、HITL 审批要求、不可篡改日志的留存设置、注册归属字段和紧急停用的时限承诺。

## 验证

运行治理与审计校验器和单元测试：

```bash
cd certifications/google/lessons/37-human-approval-auditability-and-governance
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

从审批配置移除 `payload_hash_bound` 或关闭 `audit_logs.retention_lock_enabled`，确认校验器阻止合规签核。

## 综合项目关联

第 38 课把人工审批检查、不可篡改的审计记录和紧急停用准备纳入最终生产上线签核材料。

## 考试决策思路

- 删除、转账、修改 IAM 等不可逆或高影响操作，要求**人工审批**，且绑定**精确的参数哈希和有效期**。
- 保留 **Cloud Audit Logs 的管理活动与数据访问日志**，导出到**锁定留存期的目标**，让合规审计可核查。
- 在 **Agent Registry** 记录每个 agent 和 MCP 服务器的负责人、版本、风险等级和评审日期。
- 设置**集中式紧急开关**，通过功能标志、注册中心停用或 IAM 拒绝策略快速停止写入，无须重新部署代码。

## 常见误区

### 只审批宽泛的意图，不绑定具体参数

如果只批准“退款”，没把金额与收款人的哈希值绑定到记录，修改后的调用或重复提交的请求就可能滥用原有授权。

### 只看管理活动日志

管理活动日志不能完整记录数据读取。应为敏感服务启用**数据访问审计日志**，才能追溯 agent 读过什么。

### 必须重新部署才能停用

应通过 Agent Registry 或 IAM 拒绝控制实现分钟内的紧急停用。等待 15 分钟的构建发布流程会扩大损失。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| HITL Approval Gate | 人工签核 | 执行前强制暂停，由已验证身份的审批人确认本次请求的精确参数哈希 |
| Cloud Audit Logs | 合规日志 | Google Cloud 记录管理活动、数据访问、系统事件和策略拒绝事件的不可篡改日志 |
| Retention Lock | 一次写入多次读取 | Cloud Storage Bucket Lock 在留存期内防止已导出的审计日志被修改或删除 |
| Kill Switch | 紧急停止 | 集中式运行时或 IAM 控制，用来迅速停用 agent 的写操作能力 |
| Agent Registry Governance | 目录归属 | 跟踪每个企业 agent 和 MCP 服务器的负责团队、风险级别、版本与审批状态 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 5.2 节）
- [Cloud Audit Logs 概览](https://cloud.google.com/logging/docs/audit)
- 选读：`certifications/claude/lessons/27-enterprise-governance-compliance-and-hitl`
