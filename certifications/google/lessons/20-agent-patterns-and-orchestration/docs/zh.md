# Google Cloud 上的 agent 模式与编排

> 用能隔离故障的最简编排方式。必须遵守的规则写进代码。

**类型：** 参考
**语言：** Python
**前置要求：** 公共基础：生成式 AI 与模型局限、Gemini 模型与选型、prompt 与上下文
**预计时间：** ~120 分钟

## 学习目标

- 为 Google Cloud 工作负载选择单 agent、串行、并行、循环或图工作流
- 区分编排中不可变的规则和模型可以灵活处理的决策
- 为子 agent 设计有明确结果状态与预算上限的委派契约
- 把编排模式映射到 Agent Development Kit（ADK）、Agent Registry、Agent Identity 和 Agent Runtime
- 根据执行轨迹查找重复调用、缺失的前提条件和未上报的局部故障

## 问题背景

平台团队在 Gemini Enterprise Agent Platform 上搭建云迁移助手。一个 agent 在同一轮 prompt 循环里读 40 页架构清单，查 BigQuery 导出的费用，检查 Cloud Run 清单，提出迁移顺序，再自己做安全评审。四轮之后，它忘了最初的合规约束，重复查询 BigQuery，还批准了一份漏掉 VPC Service Controls 必检项的方案。

团队把任务拆给五个自主 agent，授予相同的 IAM 角色，要求它们协作到迁移简报完成。延迟变成三倍，token 开销变成四倍。两个 agent 并行查同一批数据，结论却互相冲突。安全专家超时后，负责综合的 agent 干脆删去安全章节，把计划标为可执行。

多 agent 编排补不上缺失的契约。如果不规定节点边界、状态转换和失败的含义，多加 agent 只会放大协调成本，掩盖错误。

## 核心概念

### 挑选收益抵得过成本的最简模式

Professional Agentic Architect 考试看你能否按依赖图和风险选择编排方式，而不是遇到什么任务都先上多 agent。

```mermaid
flowchart TD
    Q["收到任务"] --> D{"顺序固定还是<br/>动态决定？"}
    D -->|"固定顺序"| S["串行工作流或<br/>图工作流"]
    D -->|"动态决定"| P{"子任务能否<br/>独立运行？"}
    P -->|"否"| A["单个有边界的<br/>ADK agent"]
    P -->|"是"| F["并行分发<br/>由代码归并"]
    F --> R["独立<br/>评审 agent"]
    S --> R
    R --> G{"检查通过？"}
    G -->|"是"| O["最终产物"]
    G -->|"存在缺口"| Q
```

Google Cloud 上大多数生产架构都可以用五种基本模式描述：

1. **单个有边界的 agent**：一个 Gemini 调用循环，只给少量专用工具。优先从这里开始。运行便宜，方便用 Cloud Trace 追踪，也便于用 ADK 评估集检验。
2. **串行工作流（`SequentialAgent`）**：第 N 步的输出通过验证后，第 N+1 步才能开始。例如提取清单、校验模式、评定风险、输出方案。顺序由代码保证，模型无权跳步。
3. **并行分发再归并（`ParallelAgent`）**：BigQuery 成本、GKE 容量和 IAM 权限等只读分析可并行运行。各自返回统一格式的 JSON，先用确定性的归并器合并，再综合撰写。
4. **协调者与专家**：事先不知道需要哪些专家时，路由器或编排器根据运行中暴露的缺口分派范围明确的子任务。每位专家只拿到必要状态和最小权限的 Agent Identity。
5. **生成者与独立评审者**：一个上下文起草产物或补丁，另一个隔离的上下文根据评分标准和证据包独立判断，不看生成者为草稿辩护的推理过程。

### 硬性约束交给代码，语义判断交给模型

用 ADK、Workflow Builder 或自写 Python 编排器时，都要划清**确定性控制流**与**概率推理**的界线：

- **代码管约束**：阶段前提、轮数和工具调用上限、并发上限、模式校验、审批状态、Agent Identity 权限边界。
- **模型管语义**：给描述模糊的工单分类，决定下一步查哪条缺失证据，或在允许的格式内起草整改摘要。

要让安全评审排在成本估算之后，或阻止人工审批前调用写工具，不能只靠系统 prompt。把这些规则编码到工作流图或执行策略里。

### 明确区分三种返回状态

每个专家或工作流节点都应返回以下三种类型之一：

```text
complete : 所有必填字段都有值，来源可核验
partial  : 返回有效部分，同时列出缺失来源或失败工具
blocked  : 必须补充授权、凭据或人工决定才能安全继续
```

把超时当作空列表，就会把“没有证据”误读成“没有安全问题”。归并器必须向上传递 `partial` 和 `blocked`，让下游评审人员和操作员看到每处缺口。

### 配合 Google Cloud 平台服务

Professional Agentic Architect 考纲第 3.3 节把编排模式与 Google Cloud 托管治理结合起来：

- **Agent Registry**：集中登记获批的 agent、MCP 服务器和 A2A agent 卡片，让协调者查找审核过的能力，而不用写死端点。
- **Agent Identity**：给每位专家独立的非人类身份。只读研究员即使收到部署指令，也不能调用变更工具。
- **Agent Runtime（原 Agent Engine）**：ADK agent 的托管执行环境，提供会话管理、弹性扩缩和 Cloud Trace 集成。
- **Agent 策略与 Model Armor**：在编排边界执行策略，筛查 prompt 注入。

## 交互实验

```figure
google-20-agent-patterns
```

调节任务耦合程度和并行独立性。看看为什么步骤依赖紧密时适合单 agent 或串行工作流，而子任务独立且归并规则明确时才值得并行分派。

## 实践实验

为 Google Cloud 迁移评估设计三位专家的编排契约，分别处理费用、运行时适配和 IAM 权限。明确阶段顺序、工具白名单、轮数预算、三种结果状态、归并规则以及隔离评审关卡。

## 交付产物

[`outputs/orchestration-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/20-agent-patterns-and-orchestration/outputs/orchestration-plan.json) 给出了完整的迁移评估流程，包括专家分工、依赖关系、每个 agent 的预算、部分结果的传递方式和独立评审隔离。

## 验证

在本地运行编排方案校验器和单元测试，无需云凭据：

```bash
cd certifications/google/lessons/20-agent-patterns-and-orchestration
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

在测试副本中删除评审者的隔离标志，或让依赖关系形成环，确认校验器拒绝该方案，并给出结构化问题说明。

## 综合项目关联

第 38 课部署 ADK + MCP 系统时会复用这份契约，把只读检索、审批后才能执行的写操作和独立质量评审分开。

## 考试决策思路

- 步骤依赖前序输出，一份上下文能容纳全部证据时，选择**单 agent** 或**串行工作流**。
- 各任务独立、输出格式统一、合并时能保留冲突，才选择**并行分发**。
- 强制阶段顺序、预算和写入审批都应采用**确定性图或代码检查**，不靠 prompt 提醒。
- 给只读专家和能写入的执行者分配独立的 **Agent Identity** 主体，不共享权限过宽的服务账号。

## 常见误区

### 把确定性任务拆得过细

专门让一个 LLM 子 agent 解析 JSON 或排序，只会增加延迟、开销和幻觉风险。用 Python 工具或工作流代码即可。

### 悄悄吞掉缺失结果

并行专家超时后，综合者继续生成报告，却没有把最终结果标记为 `partial`，会让运维人员看不到盲区。

### 生成和评审共享上下文

把生成者的完整推理记录发给评审者，容易让评审者认同草稿，忽略逐条核验证据。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| SequentialAgent | 串联 prompt | 按固定顺序执行子 agent、交接时校验结果的 ADK 工作流 |
| ParallelAgent | 多线程运行 LLM | 并行执行独立的子 agent，再按固定规则归并状态 |
| Graph workflow | 复杂 agent | 用代码控制转移、重试和停止条件的显式状态机 |
| Partial state | 快做完了 | 有效结果附带缺失项和失败的工具调用记录 |
| Agent Registry | 工具列表 | Google Cloud 维护的已审核 agent、MCP 服务器和 A2A 卡片目录 |
| Agent Runtime | agent 宿主 | Gemini Enterprise Agent Platform 的托管运行时，原名 Agent Engine |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 3.3 节）
- [Vertex AI 更名为 Gemini Enterprise Agent Platform 的说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)
- 选读：`certifications/claude/lessons/16-multi-agent-orchestration-and-delegation`
