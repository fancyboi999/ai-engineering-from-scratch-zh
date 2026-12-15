# 用 ADK 开发自定义 agent 与选择模型

> 为每项任务选合适的模型档位，明确 ADK 的执行流程，用回调管住工具调用。

**类型：** 动手构建
**语言：** Python
**前置要求：** [MCP 工具契约、模式与渐进式发现](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F25-mcp-tool-contracts)
**预计时间：** ~130 分钟

## 学习目标

- 按成本、延迟和安全需求，在大模型与小模型、专有 Gemini 与 Model Garden 开源模型、SaaS 和自托管之间取舍
- 用 Agent Development Kit（ADK）的 `LlmAgent`、工作流 agent、工具和回调开发自定义 agent
- 在 `before_model_callback`、`before_tool_callback` 中执行硬性检查
- 不依赖真实 API 凭据，也能测试模型配置、工具定义和结构化输出契约
- 检查 ADK 设计中的模型分工、回调覆盖、工具权限与回退行为

## 问题背景

一家物流企业用 Python 写了个货运异常处理 agent。它连地址规范化、JSON 分类这样简单的任务都交给最大的推理模型，每次调用要四秒，月度 token 费用严重超支。改道费用增加超过 500 美元时，也没有 `before_tool_callback` 拦住操作。

合规团队又要求欧洲海关分类必须用私有 VPC 区域内自托管的开放权重模型，不向第三方 SaaS 发送任何数据。可面向客户的解释仍然需要 Gemini 的多模态推理能力。

用代码构建 agent，要**按子任务选择模型架构**，再为 **ADK 执行生命周期**配上确定性回调。

## 核心概念

### 模型架构选型：大小、托管方式与开放程度

Professional Agentic Architect 考试指南第 3.1 节明确考查三个维度的取舍：

1. **LLM 与小语言模型（SLM）**：
   - **SLM** 或快速的 Gemini Flash 适合高频且边界明确的任务，如路由、意图分类、实体抽取和格式整理。这时重点看延迟和每百万 token 的成本。
   - **前沿 LLM** 留给多步规划、复杂代码生成和有歧义的推理任务，因为出错的代价高于省下来的 token 费用。
2. **专有模型与 Model Garden 中的开放模型**：
   - Gemini Enterprise Agent Platform 上的**专有 Gemini 模型**支持托管安全调优、原生多模态输入和长上下文，无需自己维护推理服务。
   - **Model Garden** 中的**开放权重或开源模型**（如 Gemma、Llama 系列）适合要微调权重、严格锁定版本或自行管理推理服务的场景。
3. **SaaS 与自托管**：
   - **托管的 SaaS 或模型即服务（MaaS）端点**减少运维工作，可随突发流量自动扩容。
   - **自托管推理**可选 GKE 或 Gemini Enterprise Agent Platform Endpoints，适合有严格数据驻留要求、基础使用率稳定且高，或需定制量化和推理栈的场景。

### 设计 ADK agent 的生命周期

**Agent Development Kit（ADK）** 是 Google 用于构建模块化、可测试 agent 的开源框架。它把模型推理、确定的控制流程、工具和生命周期回调分开：

```mermaid
flowchart LR
    U["用户或调用者发起请求"] --> BM["before_model_callback<br/>（个人信息与策略检查）"]
    BM --> M["LlmAgent<br/>（Gemini / Model Garden）"]
    M --> BT["before_tool_callback<br/>（权限和预算检查）"]
    BT --> T["工具或 MCP 服务器"]
    T --> AT["after_tool_callback<br/>（结构检查和脱敏）"]
    AT --> M
    M --> O["结构化响应"]
```

考试常考的 ADK 组件包括：

- **`LlmAgent`**：推理核心。配置模型、精简指令、限定范围的工具（Python 函数、MCP 工具集或子 agent），也可用 `output_schema` 规定输出结构。
- **工作流 agent（`SequentialAgent`、`ParallelAgent`、`LoopAgent`）**：用确定的逻辑编排多个 `LlmAgent` 节点，控制流程本身不消耗模型 token。
- **生命周期回调（`before_model_callback`、`after_model_callback`、`before_tool_callback`、`after_tool_callback`）**：Python 钩子可以检查参数、执行费用或审批限制、脱敏敏感字段，并在发生副作用前终止危险调用。
- **集成 Agents CLI**：把 ADK agent 和插件一起打包，在部署到 Agent Runtime 或 Cloud Run 之前先用 `adk` 做本地评测。

## 交互实验

```figure
google-26-adk-lifecycle
```

逐步查看上面的执行轨迹，找到回调检查 prompt、工具参数和返回结果的具体位置。

## 实践实验

设计一个处理货运异常的 ADK agent。用 SLM 或 Flash 快速分类，复杂补救方案交给前沿 Gemini 模型规划，用 `before_tool_callback` 限制费用。为受监管的海关任务保留自托管开放模型选项。

## 交付产物

[`outputs/adk-agent-blueprint.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/26-adk-agent-development/outputs/adk-agent-blueprint.json) 给出了多档模型路由、生命周期回调、`LoopAgent` 迭代上限和无需凭据的本地测试数据。

## 验证

在本地运行 ADK 设计校验器和单元测试：

```bash
cd certifications/google/lessons/26-adk-agent-development
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

移除 `before_tool_callback`，或把 `max_iterations` 设为无上限，确认校验器拒绝该配置。

## 综合项目关联

第 38 课将把模型分档、生命周期回调和 MCP 工具集成到完整的 ADK agent 中。

## 考试决策思路

- 高频分类和抽取用 **SLM 或快速 Flash 模型**；复杂推理再用**前沿 LLM**。
- 当权重控制、定制微调或 VPC 内数据驻留比托管便利更重要时，选 **Model Garden 中可自托管的开放模型**。
- 把授权、费用限制和个人身份信息（PII）脱敏放进 **ADK 回调**中，例如 `before_model_callback` 和 `before_tool_callback`，不要只写在系统指令里。
- 用 **`LoopAgent`** 控制反复改进过程，明确设置 `max_iterations` 和可由代码判断的退出条件。

## 常见误区

### 所有子任务都用同一款前沿模型

用最大的推理模型处理简单分流或格式转换，会成倍增加成本和延迟，准确率却未必提升。

### 写工具没有配置 `before_tool_callback`

如果 prompt 注入让 LLM 给改道工具传入过高的金额，就要靠执行前的确定性检查拦截。

### 不限制 `LoopAgent` 的执行次数

生成者和评审者来回修改时，缺少 `max_iterations` 和明确的收敛标记，模糊输入就可能让它们一直消耗 token。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| ADK | Google 的 agent SDK | 构建模块化、可测试的单 agent 或多 agent 系统的开源开发套件 |
| `before_tool_callback` | 工具钩子 | 工具执行前校验参数、授权范围和预算的 ADK 回调 |
| Model Garden | 模型目录 | Gemini Enterprise Agent Platform 上汇集 Gemini、合作伙伴和开源模型的目录 |
| SLM | 小模型 | 为明确的分类或抽取任务优化延迟与成本的紧凑语言模型 |
| `LoopAgent` | 重试循环 | 反复运行子 agent，直到触发升级条件或达到 `max_iterations` 的 ADK 工作流组件 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 3.1 节）
- [Google Skills ADK agent 学习路径](https://www.skills.google/paths/3545)
- 选读：`certifications/claude/lessons/12-claude-agent-sdk-and-hooks`
