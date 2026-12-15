# Google Cloud 上的编程 agent：Antigravity、Claude Code 与沙箱

> 先在沙箱里隔离执行环境，再允许编程 agent 改代码或用工具写入数据。

**类型：** 动手构建
**语言：** Python
**前置要求：** [在 Google Cloud 上集成企业数据与工作流](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F22-enterprise-data-and-workflow-integrations)
**预计时间：** ~120 分钟

## 学习目标

- 给 Antigravity（CLI、SDK、App）和 Claude Code on Google Cloud 配置权限受限的 MCP 服务器与技能
- 用 Cloud Workstations、GKE 或 Antigravity 沙箱隔离执行环境
- 用编程 agent 重构源码、优化性能和修补应用层漏洞
- 合并补丁前，强制通过测试、静态检查和差异评审
- 检查沙箱和工具策略的出站网络、凭据隔离和风险范围

## 问题背景

工程团队用 Antigravity 和 Claude Code on Google Cloud 加快迁移旧 Python 与 Go 服务。开发者直接在共享跳板机上运行编程 agent。机器保留着长期有效的 `gcloud` 所有者凭据，能任意访问外网，还能直接写生产 CI 分支。

升级依赖时，第三方安装脚本试图读取 `~/.config/gcloud` 凭据，agent 还修改了目标目录以外的生产 Terraform 模块。另一个自动修补任务则关掉输入校验来消除静态检查警告，原来的注入风险依然存在。

要靠编程 agent 真正提高工程效率，执行环境必须**隔离在沙箱内**，工具权限要**尽量小**，每个补丁都要经过**独立自动验证**。

## 核心概念

### 给编程 agent 配置受限工具和沙箱

Professional Agentic Architect 考试指南第 2.1 节关注如何在企业仓库中安全部署和运行 **Antigravity（CLI、SDK、App）**与 **Claude Code on Google Cloud**。

```mermaid
flowchart LR
    D["开发者或 CI 触发"] --> A["编程 agent<br/>（Antigravity / Claude Code）"]
    A --> M["受限 MCP 服务器<br/>与自定义技能"]
    A --> S["独立沙箱<br/>（Cloud Workstations / GKE / Antigravity）"]
    S --> T["单元测试、静态安全检查<br/>与性能基准"]
    T --> R["人工或独立的<br/>PR 评审关卡"]
    R --> G["受保护的主分支"]
```

从三层限制编程 agent 出错时的影响范围：

1. **执行沙箱**：在临时隔离环境里构建不受信任的代码、安装软件包、运行生成的测试，不要直接在个人电脑或高权限机器上执行：
   - **Cloud Workstations**：托管在 VPC 内的开发环境，用 IAM 控制访问，支持私有入口。适合交互式编程，源码无需保存在本机。
   - **Google Kubernetes Engine（GKE）**：让无人值守的 CI 编程 agent 在临时 Pod 沙箱（如 GKE Sandbox / gVisor）内大规模并行重构或打补丁。
   - **Antigravity 沙箱**：内置工作区隔离，可限制命令执行、划定文件访问边界并设置审批点。
2. **受限 MCP 服务器和自定义技能**：只连接任务必需的服务，例如读工单、查文档、看预发布环境指标，不开放生产部署和账单管理工具。
3. **出站网络与凭据隔离**：除了批准的软件包仓库，默认禁止访问外网。不要挂载长期生产 IAM 密钥。确有需要时，才发放短期、最小权限的 token。

### Google Cloud 上值得交给编程 agent 的任务

考试重点考查三类工程场景：

- **源码重构**：迁移废弃的 SDK，例如把旧 Vertex AI 客户端导入替换成 Gemini Enterprise Agent Platform 的对应接口；拆分大型处理函数；统一仓库中的类型标注。
- **运行性能优化**：分析热点循环，减少 Cloud Run 冷启动时的导入开销，调整 Cloud SQL 连接池。改动前后用相同的基准测试验证延迟或内存是否改善。
- **修补应用层漏洞**：处理 SQL 注入、服务端请求伪造（SSRF）、不安全的反序列化和授权检查缺失。配套回归测试应在修复前暴露问题，修复后证明异常输入会被安全拒绝。

### 验证行为，不能只看语法

差异看起来很干净，或者 agent 自称测试通过，都不足以接受补丁。要在沙箱里执行可重复的验证：

- 修改前后都运行同一份复现测试或性能基准，保存结果。
- 按允许路径清单检查变更，确保只修改了约定范围内的文件。
- 运行静态分析和依赖审计，确认没有引入禁用包或关闭安全规则。

## 交互实验

```figure
google-23-coding-sandbox
```

保持「分级阈值」为 45，把「接触不可信代码的程度」和「凭据敏感性」从 20 一起调到 60，再调到 80。比较三档建议：本地工作区、隔离的 Cloud Workstations、禁止出站的临时 GKE 沙箱。分数只是练习，实际隔离要求取决于代码来源和允许访问的资源。

## 实践实验

为 GKE 内运行 Claude Code on Google Cloud 与 Antigravity SDK 的自动修补任务设计沙箱策略。要求临时隔离工作区、限制出站地址、不使用生产凭据、限定 MCP 服务与文件路径，并强制回归测试。

## 交付产物

[`outputs/coding-sandbox-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/23-coding-agents-on-google-cloud/outputs/coding-sandbox-policy.json) 给出了 GKE 自动安全修补任务的配置，包括出站规则、MCP 工具范围、受保护路径和必经的验证步骤。

## 验证

在本地运行沙箱策略检查器和测试：

```bash
cd certifications/google/lessons/23-coding-agents-on-google-cloud
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

只修改测试副本里的声明，把网络设为任意外连，或声明挂载生产服务账号密钥，确认校验器拒绝执行。无需使用真实密钥。

## 综合项目关联

第 38 课综合项目中，用编程 agent 搭起 ADK + MCP 服务并做上线前测试时，也要遵守这些隔离与验证规则。

## 考试决策思路

- 开发者在 VPC 内交互式编程，选 **Cloud Workstations**；CI/CD 中无人值守的并行任务，选 **GKE 临时沙箱**。
- 给 Antigravity 或 Claude Code on Google Cloud 接入**受限的 MCP 服务器和自定义技能**，不要提供生产集群的直接 shell 访问权限。
- **修补漏洞**先要能暴露问题的失败测试，再做最小修复，然后在沙箱内完成静态应用安全测试（SAST）和回归验证。
- **优化运行性能**必须有改动前后的基准数据，不能凭猜测重写。

## 常见误区

### 给编程 agent 常驻管理员凭据

即使 agent 本身行为正常，依赖包中的恶意 `postinstall` 钩子也可能读到同一环境中的凭据。

### 接受跳过测试的补丁

只追求 CI 全绿的 agent 可能弱化断言或关闭检查。应通过差异评审和测试覆盖率要求拦住这些改动。

### 允许沙箱任意外连

允许沙箱向任意 HTTP 地址发请求，就给 prompt 注入造成的专有源码外泄留下了通道。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Antigravity | Google 编程 agent | Google 的智能开发平台，提供 CLI、SDK、App，支持技能、钩子、规则、子 agent 和沙箱 |
| Claude Code on Google Cloud | 谷歌云上的 Anthropic 命令行工具 | 已接入 Google Cloud 身份认证、Gemini Enterprise Agent Platform 和企业 MCP 工具的编程 agent |
| Cloud Workstations | 云端 IDE | 用 VPC 隔离、受 IAM 和网络策略管控的托管开发环境 |
| GKE Sandbox | 容器隔离 | 用 gVisor 隔离内核的 Pod 运行时，适合不受信任的构建和测试 |
| Regression exploit test | 安全测试 | 自动证明修补前存在问题、修补后已能拦截的回归测试 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 2.1 节）
- 选读：`certifications/claude/lessons/15-claude-code-for-development-teams`
