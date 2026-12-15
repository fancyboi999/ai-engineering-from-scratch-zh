# 会话、Memory Bank 与上下文管理

> 分开保存当前对话的临时状态和跨会话的长期记忆，严格隔离租户，并明确过期时间。

**类型：** 动手构建
**语言：** Python
**前置要求：** [用 ADK 开发自定义 agent 与选择模型](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F26-adk-agent-development)
**预计时间：** ~125 分钟

## 学习目标

- 区分短期会话状态和长期的个人、组织记忆
- 按用途选择 Gemini Enterprise Agent Platform Sessions、Memory Bank、Memorystore for Redis 或 Firestore
- 在会话和记忆层落实租户隔离、存活时间（TTL）和个人信息最小化
- 设计上下文压缩策略，概括早期对话，同时保留可核验的工具事实
- 检查会话和记忆架构，防止信息泄露、无限增长和留存规则缺失

## 问题背景

一个客服 agent 把每次 BigQuery 和 ERP 查询返回的完整 JSON 都保留在对话历史中。到第 12 轮，prompt 已超出 token 预算，延迟变成原来的三倍，用户偏好也淹没在工具输出里。另一家企业的客服登录后，竟然通过共用的缓存键读到了前一个账号的记忆摘要。

多轮 agent 需要**分层管理状态**：短期会话服务当前任务，筛选后的长期记忆保存稳定偏好，再按固定规则压缩上下文，把空间留给真正需要的信息。

## 核心概念

### 短期会话和长期记忆

Professional Agentic Architect 考试指南第 3.1 节介绍如何通过 Google Cloud 托管服务配置**会话与记忆**：

```mermaid
flowchart TB
    T["当前对话轮次"] --> S["短期会话状态<br/>（Agent Platform Sessions / Redis）"]
    S --> C["压缩上下文<br/>（总结对话，保留工具标识）"]
    S --> M["长期记忆<br/>（Memory Bank / Firestore）"]
    M --> P["按租户和用户过滤<br/>并按 TTL 保留"]
    P --> T
```

根据任务选择存储层：

1. **Gemini Enterprise Agent Platform Sessions**：按会话 ID 和用户 ID 管理对话历史、事件日志和工作状态，直接与 ADK 和 Agent Runtime 集成。
2. **Memory Bank**：托管长期记忆，跨会话提取、合并、检索稳定的用户事实与偏好，无须回放完整聊天记录。
3. **Memorystore for Redis**：亚毫秒级临时缓存，用于高吞吐限流、工具调用去重、幂等键和频繁访问的工作状态，按 TTL 自动过期。
4. **Firestore**：强一致的持久化文档存储，适合结构化工作流检查点、审批记录和可审计的租户状态。

### 租户隔离、压缩与隐私边界

生产环境中要坚持三条规则：

- **使用租户和用户的复合键**：每次查询会话或记忆都必须同时绑定 `tenant_id` 和 `user_id`。两者取自通过验证的身份声明，不采信 prompt 里的自报信息。
- **按预算压缩上下文**：达到 token 阈值后概括较早的对话，但要保留订单 ID、工单号和已核实的工具状态等结构化引用，避免模型在摘要丢失细节后自行补全。
- **明确 TTL，清除个人信息**：会话和临时缓存要规定过期时间。写入长期 Memory Bank 之前，清除银行卡号、社会保障号等受监管的个人身份信息（PII）。

## 交互实验

```figure
google-27-session-memory
```

在上方切换不同状态需求，对比短期会话存储、Memory Bank 记忆整合、Memorystore 缓存和 Firestore 检查点。

## 实践实验

为服务多家企业的客服 agent 配置会话与记忆策略。Sessions 保存对话，Memory Bank 保存跨会话偏好，Memorystore 管理幂等键，Firestore 保存审批检查点。给每层设置租户隔离规则，并明确压缩阈值和个人信息清理方式。

## 交付产物

[`outputs/session-memory-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/27-state-and-sessions/outputs/session-memory-policy.json) 指定各层对应的 Google Cloud 服务、租户范围键、TTL 窗口、压缩规则及写入长期记忆前的个人信息过滤条件。

## 验证

运行会话与记忆策略校验器和单元测试：

```bash
cd certifications/google/lessons/27-state-and-sessions
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

从某层的范围键中移除 `tenant_id`，或关闭 `scrub_pii_before_memory_promotion`，确认校验失败。

## 综合项目关联

第 38 课会把 ADK 会话状态和 Memory Bank 范围控制接入已部署的 agent 运行时，让多轮故障调查既不超预算，也不跨租户。

## 考试决策思路

- 用 **Gemini Enterprise Agent Platform Sessions** 托管 ADK 每次对话的历史与事件状态。
- 跨会话个性化或从历史互动中提取长期事实，选 **Memory Bank**。
- 需要亚毫秒级临时锁、限流计数或带 TTL 的幂等键，选 **Memorystore for Redis**。
- 需要可查询、可审计的工作流检查点或多步审批状态，选 **Firestore**。
- **租户和用户范围键**必须从已验证的身份 token 获取，不能由模型生成。

## 常见误区

### 把工具原始输出全部塞进对话历史

每轮都携带完整 API 结果会消耗大量 token，也让模型更难找到重点。保留简洁的结构化事实，用 URI 指向完整产物。

### 个人信息未经脱敏就写进长期记忆

把原始凭据、支付账号或敏感客户记录存入 Memory Bank，违反数据最小化和留存要求。

### 只靠会话 ID 隔离租户

查询时不验证 `tenant_id`，一个被猜中或错误路由的会话 ID 就可能暴露另一家企业的对话状态。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Memory Bank | 长期记忆 | Gemini Enterprise Agent Platform 上跨会话提取、检索用户事实的托管服务 |
| Session State | 聊天历史 | 属于当前对话的短期事件和工作变量 |
| Context Compaction | 裁剪历史 | 超出 token 预算后概括旧对话，保留结构化实体标识和已核实的工具结果 |
| Memorystore for Redis | 高速缓存 | 管理低延迟临时状态、锁和带过期时间的幂等键的内存存储 |
| Tenant Isolation | 数据分开存 | 每次读写会话和记忆都强制检查已验证的 `tenant_id` 和 `user_id` |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 3.1 节）
- [Vertex AI 名称变更](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- 选读：`certifications/claude/lessons/04-context-knowledge-memory-and-caching`
