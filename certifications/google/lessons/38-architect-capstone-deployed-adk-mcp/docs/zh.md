# 架构师综合项目：部署接入受管 MCP 的 ADK agent

> 把 ADK 编排、Cloud Run 上的受控 MCP 工具、Agent Runtime 部署、生成式 AI 评测、Cloud Trace、Model Armor、Agent Identity 和人工审批组合成端到端的 Google Cloud 架构。

**类型：** 动手构建
**语言：** Python
**前置要求：** [人工审批、Cloud Audit Logs 与 agent 治理](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F37-human-approval-auditability-and-governance)
**预计时间：** ~180 分钟

## 学习目标

- 把 Professional Agentic Architect 的五个考试领域整合成一套可用于生产的 Google Cloud 架构
- 连接 Agent Runtime 上的 ADK 编排器、Cloud Run 上的 MCP 服务器和 Agent Search 检索层
- 贯通安全边界：专用 Agent Identity、主体访问边界、VPC Service Controls、Model Armor、Cloud DLP 和 Secret Manager
- 用轨迹评测、Cloud Trace 关联、上下文缓存及灰度自动回滚验证质量和运行韧性
- 上线前用 Python 代码逐项审核完整的发布签核材料

## 问题背景

ADK 回调、MCP 严格结构、Memory Bank 范围、Agent Runtime 部署、Gen AI Evaluation Service、Model Armor、PAB 和人工审批，单独检查都容易通过，集成时却容易漏掉。线上问题往往出在**两个组件交接的位置**。例如 ADK 传了追踪头，Cloud Run 上的 MCP 服务器却丢掉了；Model Armor 检查了用户输入，遗漏了检索到的手册；写工具严格校验参数，却没有人工审批或紧急停用机制。

本综合项目把 Professional Agentic Architect 路线的各层设计合成一份**无需凭据即可验证的架构发布包**。目标是在 Google Cloud 上设计一个企业**故障响应与修复 agent**。

## 核心概念

### 端到端的 Google Cloud agent 架构

```mermaid
flowchart TB
    U["站点可靠性工程师<br/>（OAuth 2.0 与 tenant_id）"] --> MA1["Model Armor 与 Cloud DLP<br/>（入口检查）"]
    MA1 --> AR["ADK 编排器<br/>（Agent Runtime）"]
    AR --> MEM["Sessions 与 Memory Bank<br/>（限定租户与用户）"]
    AR --> RET["Agent Search 与存储 URI<br/>（查询时验权并记录来源）"]
    AR --> MCP["受控 MCP 服务器<br/>（Cloud Run、IAM 调用者、直连 VPC）"]
    AR --> A2A["远程专家<br/>（A2A 与 Agent Card）"]
    RET --> MA2["Model Armor<br/>（间接注入筛查）"]
    MA2 --> AR
    MCP --> HITL["人工审批与<br/>不可篡改审计日志"]
    AR --> OBS["Cloud Trace、Cloud Monitoring<br/>与生成式 AI 评测关卡"]
    AR --> SEC["Agent Identity、PAB、VPC-SC<br/>与紧急停用开关"]
```

综合项目要通过上线准备检查，五个考试领域必须同时达标：

1. **低代码与企业数据（领域 1）**：用 Agent Search 检索事实依据，查询时检查 ACL；多模态文件用 Cloud Storage URI 引用并保留出处；在 Agent Registry 注册。
2. **编程 agent 与可复用技能（领域 2）**：在权限受限的沙箱中执行 CI 检查，保持仓库规则简明，把操作手册流程以固定版本登记在 Skill Registry。
3. **自定义 agent、ADK、MCP 与 A2A（领域 3）**：给 ADK 工作流配置 `before_tool_callback`；用 Flash 分流、Pro 规划；按租户隔离 Sessions 与 Memory Bank；为 MCP 工具规定严格参数结构与幂等键；支持 A2A 的 `input-required` 状态。
4. **评测、可观测性与部署（领域 4）**：ADK 部署到 Agent Runtime，MCP 部署到 Cloud Run，要求认证、`min_instances >= 1`、Secret Manager 和灰度分流。Gen AI Evaluation Service 的安全约束要 100% 通过。接入 OpenTelemetry 并传递 Cloud Trace 标识，启用上下文缓存和自动回滚。
5. **安全与治理（领域 5）**：专用 Agent Identity、主体访问边界（PAB）、VPC Service Controls、用户输入和检索输出双向 Model Armor 筛查、Cloud DLP、CMEK、绑定参数的人工审批、锁定留存期的 Cloud Audit Logs，以及 60 秒内生效的紧急开关。

## 交互实验

```figure
google-38-capstone-adk-mcp
```

逐步查看上方的五道上线关卡，观察架构、运行时、评测、安全和治理如何共同决定能否签核。

## 实践实验

审核并完善**企业故障响应与修复 agent** 的架构签核包。逐项核实 ADK 回调、MCP 幂等性、Model Armor、PAB、Cloud Trace 和紧急开关的时限等跨领域要求，直到代码校验不再报告问题。

## 交付产物

[`outputs/capstone-release-bundle.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/38-architect-capstone-deployed-adk-mcp/outputs/capstone-release-bundle.json) 给出了覆盖 Professional Agentic Architect 五个领域的完整签核清单。示例中安全通过率为 100%，轨迹通过率为 96%，紧急开关用时 30 秒。

## 验证

运行端到端的上线准备检查和单元测试：

```bash
cd certifications/google/lessons/38-architect-capstone-deployed-adk-mcp
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

任选一处破坏约束，例如移除 `pab_enforced`、关闭检索结果的 Model Armor 筛查、让写工具缺少 `idempotency_key`，或把 `safety_invariant_pass_rate` 降到 `1.0` 以下，确认检查程序会阻止上线。这里核验的是清单声明，不会连接真实云服务。

## 综合项目关联

本课是 **Professional Agentic Architect** 路线的综合项目。完成后，你能在参加诊断测验和全套模拟考试之前，把五个领域整合成一套有明确防护和验证依据的 Google Cloud 架构。

## 考试决策思路

- **检查交接点，不只看单个服务**：确认追踪头从 Agent Runtime 传到 Cloud Run 的 MCP 服务器，Model Armor 检查入口和检索结果，用户权限与 Agent Identity 权限取交集。
- **按平台专长分工**：Agent Runtime 管 ADK 编排、Sessions 和 Memory Bank；Cloud Run 托管需要认证的独立 MCP 服务器；确需 GPU 或定制沙箱再选 GKE。
- **每次上线都要过关**：安全和轨迹的硬性约束必须全部通过。使用校准过的 Gen AI Evaluation 评分标准、灰度分流和自动回滚。综合项目还要求整体工具轨迹通过率至少为 95%。
- **保留人工控制和紧急开关**：不可逆写入必须取得绑定请求参数的人工批准，Cloud Audit Logs 锁定留存期，紧急停用不得超过一分钟。

## 常见误区

### 只保护 agent，却把 MCP 服务器公开

即使 Agent Runtime 配置了 PAB 和 Model Armor，下游 Cloud Run 的 MCP 服务器若仍启用 `--allow-unauthenticated`，外部请求就可能直接访问这些工具。

### 单元测试全绿，却跳过轨迹和安全评测

单元测试通过不能证明修改 prompt 后，agent 在调用写入类修复工具之前仍会先运行 `verify_incident_scope`。

### 没有贯通全系统的紧急开关

跨项目的多 agent 系统异常时，运维人员需要通过集中的 Agent Registry 停用机制或 IAM 拒绝策略，在数秒内阻止写入。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Release Bundle | 上线清单 | 用一份机器可验证的架构契约统一运行时、数据、评测、安全和治理要求 |
| Seam Failure | 集成缺陷 | 两个各自合规的服务交接时出现的安全或可靠性缺口，例如 ADK 向 MCP 转交请求 |
| Cross-Domain Gate | 整体签核 | 上线前用代码确认五个考试领域同时满足要求 |
| Trajectory + Safety Gate | 发布评测门槛 | 预发布环境的安全约束必须全部通过，工具调用轨迹通过率至少达到 95% |
| Sub-Minute Kill Switch | 紧急切断 | 通过集中式 Agent Registry 或 IAM 拒绝机制，在 60 秒内停止 agent 的写操作 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（全部五个考试领域）
- [Google Cloud Professional Agentic Architect 认证页](https://cloud.google.com/learn/certification/agentic-architect)
- 选读：`certifications/claude/lessons/32-architect-professional-system-capstone`
