# 仓库指令、技能、钩子与 Agents CLI

> 把可复用的工程经验写进带版本的规则、技能和钩子，不必每次会话都重写 prompt。

**类型：** 动手构建
**语言：** Python
**前置要求：** [Google Cloud 上的编程 agent：Antigravity、Claude Code 与沙箱](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F23-coding-agents-on-google-cloud)
**预计时间：** ~115 分钟

## 学习目标

- 在 Antigravity 中组织仓库规则、技能、插件、扩展钩子和子 agent
- 区分常驻规则、按需加载的技能和工具调用前后强制运行的钩子
- 用 Agent Platform 的 Agents CLI 配置插件、切换 agent 和人工模式、管理已部署的 agent
- 通过 Skill Registry 审核团队技能、管理版本并限制工具权限
- 检查工作区定制包的规则优先级、钩子执行和技能契约

## 问题背景

平台团队的 60 名工程师用 Antigravity 维护 12 个微服务。每人都往对话里粘贴一份不同的 900 行 prompt，提醒 agent 遵守 Terraform 命名规范、BigQuery 分区要求和 Cloud Run 部署参数。指令散落在个人笔记里，一半人还在用旧的 Vertex AI 名称。新同事的 agent 把密钥提交到了测试数据里，也没人能保证每次排查故障都加载团队手册。

团队转而把所有指南写进同一个全局常驻规则文件，结果上下文窗口装不下，藏在第 700 行的关键安全要求被忽略了。

企业定制要分清四件事：**精简的常驻规则**、**按需加载的技能**、**强制执行的钩子**，以及**通过 Skill Registry 统一分发**。

## 核心概念

### Antigravity 的四种定制机制

Professional Agentic Architect 考试指南第 2.2 节关注怎样用 **Antigravity** 和 **Agent Platform 中的 Agents CLI** 让编程 agent 适应企业工作流：

```mermaid
flowchart TD
    R["仓库规则<br/>（简短、始终生效）"] --> C["编程 agent 会话<br/>（Antigravity）"]
    K["可复用的技能与插件<br/>（从 Skill Registry 按需加载）"] --> C
    S["职责受限的子 agent<br/>（独立上下文和工具权限）"] --> C
    C --> H["扩展钩子<br/>（工具调用前后的强制检查）"]
    H --> CLI["Agents CLI<br/>（agent 与人工模式）"]
```

不同任务需要不同的定制方式：

1. **规则**：在仓库或子目录范围内始终生效的简短约束，如构建命令、禁用模式、命名规范和安全边界。规则要短，给当前任务的证据留足空间。
2. **技能和插件**：把完整操作手册写成 `SKILL.md`，配上脚本或模板，只有任务匹配才**按需加载**，比如迁移服务到 Agent Runtime 或审计 BigQuery 成本。插件把有关联的技能、钩子和 MCP 配置打包，方便全组织统一安装。
3. **扩展钩子**：在 `pre-tool`、`post-tool`、`pre-commit`、`stop` 等节点自动执行的脚本，强制落实 prompt 无法保证的规则，例如禁止修改保护目录、扫描差异中的密钥或每次编辑后校验数据结构。
4. **子 agent**：使用独立上下文，负责范围明确的评审、并行文件审计或专项诊断，不把过程细节挤进主会话。

### 用 Agents CLI 和 Skill Registry 扩展 Antigravity

考试指南第 2.2 和 3.1 节强调两种大规模管理技能与 agent 的 Google Cloud 工具：

- **Agent Platform 中的 Agents CLI**：从命令行初始化项目、配置插件、测试、扩缩容、治理和优化已部署的 agent。**人工模式**提供交互解释、确认提示和易读摘要。**agent 模式**输出机器可读的结构化数据，支持非交互参数和确定的退出码，便于 Antigravity 等编程 agent 在自动流程中调用。
- **Skill Registry**：企业集中发布、审核、管理版本和分发技能的目录，覆盖员工工作站和 CI 编程 agent。锁定版本，避免不同团队的技能行为悄悄改变。

### 规则优先级与行为漂移

当全局偏好、仓库规则、已加载的技能和用户当前请求冲突时，约定从高到低的优先级：

1. 强制安全钩子和沙箱策略，prompt 不能覆盖
2. 授权范围内的当前任务明确指令
3. 距离目标文件最近的目录或仓库规则
4. 从 Skill Registry 加载的任务技能
5. 用户的全局默认偏好

## 交互实验

```figure
google-24-skills-precedence
```

逐层查看上方优先级演示，判断全局偏好、指定版本的技能、仓库规则和工具调用前的强制钩子冲突时，以哪层为准。

## 实践实验

为企业仓库编写 Antigravity、Agents CLI 和 Skill Registry 的定制清单。分开常驻规则与按需技能，绑定工具调用前的密钥扫描钩子，并为 CI 配置 Agents CLI 的 agent 模式。

## 交付产物

[`outputs/customization-bundle.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/24-repository-instructions-and-reusable-skills/outputs/customization-bundle.json) 给出了锁定版本的技能条目、规则篇幅预算、工具调用前的安全钩子，以及 `agent` 和 `human` 两种 CLI 模式的配置。

## 验证

在本地运行定制包校验器与单元测试：

```bash
cd certifications/google/lessons/24-repository-instructions-and-reusable-skills
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

去掉 `pre-tool` 钩子或取消技能版本锁定，确认校验器能找出治理缺口。

## 综合项目关联

第 38 课将为 ADK + MCP 项目配套精简仓库规则与 Agents CLI 部署流程，让工程师和编程 agent 都遵守同样的构建和评测要求。

## 考试决策思路

- 简短的常驻约束放进**规则**。多步专业流程放进**按需技能**，避免挤占上下文。
- 密钥扫描、保护路径、运行静态检查和测试等硬性要求用**扩展钩子**执行，不靠文字提醒。
- Antigravity 或 CI 编排部署时用 **Agents CLI 的 agent 模式**，非交互运行并输出 JSON；工程师交互操作时用**人工模式**。
- 用 **Skill Registry** 分发固定版本的团队技能，不要在仓库之间复制 prompt 文件。

## 常见误区

### 把所有手册写进常驻规则

每轮都加载十份无关手册会浪费 token，真正适用的几条规则反而难以落实。

### 用文字规则替代安全钩子

“禁止修改生产 IAM 文件”只是提醒。检查目标路径的 `pre-tool` 钩子才能真正拦住写入。

### 在自动流水线中使用交互式人工模式

无人值守的 Antigravity 或 CI 需要稳定的 JSON 和退出码，面向人的输出格式和交互确认会打断流程。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Skill | 保存好的 prompt | 匹配任务时才加载的操作包，包含 `SKILL.md` 及脚本或模板 |
| Extension hook | 回调 | 在 `pre-tool`、`post-tool` 等节点强制执行策略或验证的脚本 |
| Plugin | 扩展包 | 把技能、钩子、规则和 MCP 配置组合在一起，按版本重复部署 |
| Agents CLI | 谷歌云 agent 工具 | Agent Platform 的生命周期管理命令行，支持人工交互和结构化 agent 模式 |
| Skill Registry | 技能商店 | 用于版本管理、治理和共享已审核技能的托管企业目录 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 2.2、3.1 节）
- 选读：`certifications/claude/lessons/19-claude-code-memory-rules-skills-and-ci`
