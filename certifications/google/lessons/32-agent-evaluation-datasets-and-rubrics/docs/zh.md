# agent 评估数据集、执行轨迹与评分标准

> 用基准数据集、代码断言和校准过的评分标准，同时衡量最终答案质量与工具调用轨迹。

**类型：** 动手构建
**语言：** Python
**前置要求：** [在 Cloud Run 上部署自定义 agent 和 MCP 服务器](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F31-cloud-run-deployment)
**预计时间：** ~125 分钟

## 学习目标

- 结合 Gen AI Evaluation Service 与 Python 断言，设计 Google Cloud agent 评测套件
- 分别评测**最终输出质量**与 **agent 执行轨迹**，包括选用工具、参数有效性和步骤顺序
- 组合人工标注的基准案例、对抗性边界案例和合成变体，避免过拟合
- 用人工标注校准 LLM 评委的评分标准，明确上线前必须达到的通过率
- 检查套件的轨迹覆盖、对抗案例、评分校准和 CI 发布条件

## 问题背景

客服团队在笔记本里手工试了五个正常问题，就升级了 ADK agent 的 prompt 和模型。测试时一切正常，上线后却发现 agent 跳过 `verify_customer` 就给客户发放抵扣金，每轮还会重复调用两次昂贵的 BigQuery 工具，问题含糊时甚至编造政策例外。团队只给五个简单案例的最终文字打了分，没人看到工具调用轨迹已经出了错。

Professional Agentic Architect 考试指南第 4.1 节关注**如何评测 agent 系统**：既看**执行轨迹**（做了什么），也看**最终回答**（产出了什么），结合 **Gen AI Evaluation Service** 和确定性测试决定是否发布。

## 核心概念

### 轨迹评测与最终回答评测

agent 可能写出礼貌的答案，过程却很危险或浪费资源。生产评测要分两层：

```mermaid
flowchart LR
    D["基准与对抗<br/>评测数据集"] --> R["运行 agent<br/>（ADK / 预发布）"]
    R --> T["检查轨迹<br/>（顺序、参数、预算）"]
    R --> F["检查答案<br/>（依据、结构、评分标准）"]
    T --> G["发布检查<br/>（Gen AI Eval Service）"]
    F --> G
```

1. **确定性轨迹检查**：逐条核实工具调用中的硬性要求。`verify_customer` 是否先于 `issue_credit`？必填参数是否齐全？调用次数是否超出步骤预算？
2. **最终回答检查**：
   - 用**代码断言**验证 JSON 结构、必要引用和禁止出现的个人身份信息（PII）模式。
   - 用**模型按标准评分**。Gen AI Evaluation Service 的自动评委判断回答是否有据、是否有帮助、是否遵守政策。先用人工标注的验证集校准评委。
3. **数据集管理**：
   - 维护**基准数据集**，覆盖常规流程、边界条件和**对抗性输入或 prompt 注入**。
   - 留出一部分评测数据，迭代 prompt 时完全不看，防止针对测试集过度调优。
   - 给版本晋级设定明确的最低通过率，例如安全和轨迹硬约束必须 100% 通过，回答质量达标率至少 90%。

## 交互实验

```figure
google-32-eval-rubric
```

比较轨迹断言、自动评分标准和人工校准分别能发现哪些类型的失误。

## 实践实验

为发放客户抵扣金的 ADK agent 编写评测规格。用断言检查轨迹，用校准过的 Gen AI Evaluation Service 评分标准判断质量。加入对抗案例、独立留出集和硬性发布门槛。

## 交付产物

[`outputs/eval-suite-spec.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/32-agent-evaluation-datasets-and-rubrics/outputs/eval-suite-spec.json) 定义了数据划分、对抗测试覆盖、轨迹约束、校准后的评分指标和晋级阈值。

## 验证

运行评测套件校验器与单元测试：

```bash
cd certifications/google/lessons/32-agent-evaluation-datasets-and-rubrics
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

删除轨迹断言或把安全通过率下调到 `1.0` 以下，确认校验器不允许发布。

## 综合项目关联

第 38 课沿用本课的评测结构，在部署晋级前验证处理故障的 ADK + MCP agent。

## 考试决策思路

- 把**工具轨迹**（选择、顺序和参数）与**最终文字质量**分开打分，防止流畅的答案掩盖危险的捷径。
- 安全、结构和必经步骤用**代码断言**硬性检查，文字质量的细微差异用 **Gen AI Evaluation Service 评分标准**判断。
- 用人工标签**校准 LLM 评委**，把**留出测试集**与调试 prompt 用的样本严格分开。
- 即使质量达标率只要求 90%，**安全与授权约束也必须 100% 通过**。

## 常见误区

### 只评最终文字

改动 prompt 后，agent 可能漏掉强制验证工具，回答依然流畅。检查轨迹才能发现漏调用。

### 在唯一的评测集上直接调 prompt

围绕少量固定样本反复修改 prompt，不留独立测试集，分数可能虚高，用户换个问法就会失败。

### 只靠未经校准的 LLM 评委决定发布

自动评委可能偏好冗长的答案或自己生成的风格。需要与人工评分比对，确认偏差是否可接受。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Trajectory Evaluation | 检查调用路径 | 衡量 agent 得出答案时工具是否选对、参数是否有效、执行顺序是否正确 |
| Gen AI Evaluation Service | Google 的评测平台 | Gemini Enterprise Agent Platform 上支持按标准打分、逐条评分和成对比较的托管评测服务 |
| Golden Dataset | 基准集 | 精选并按版本管理的代表性输入与边界案例，附预期轨迹和参考标准 |
| Rubric Calibration | 对齐评委 | 在采信自动评分前，衡量 LLM 评委与人工评委的一致程度 |
| Held-Out Split | 没见过的测试集 | 只用于最终发布检查，不参与 prompt 迭代的评测子集 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 4.1 节）
- [Gen AI Evaluation Service 概览](https://cloud.google.com/vertex-ai/generative-ai/docs/models/evaluation-overview)
- 选读：`certifications/claude/lessons/14-evals-testing-debugging-and-observability`
