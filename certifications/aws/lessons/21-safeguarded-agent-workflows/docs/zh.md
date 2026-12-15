# 用停止条件、限额与人工复核约束 agent 循环

> 能够行动的 agent 还必须知道何时停止、能接触什么，以及什么时候该由人做决定。

**类型：** 构建
**语言：** Python
**前置要求：** [03](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F03-iam-and-temporary-credentials)、[20](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F20-strands-agents-and-agent-squad)
**预计时间：** 约 60 分钟

## 学习目标

- 用 Step Functions 编排 ReAct 循环，安排推理与行动步骤
- 为 agent 工作流设定停止条件、迭代次数上限和超时
- 用 IAM 权限边界和工具白名单限制 agent 行动
- 用任务 token 暂停高风险操作并等待人工批准
- 验证工具输入，处理工具错误而不让整个循环崩溃

## 核心概念

技能 2.1.2、2.1.3、2.1.5 和 2.1.6 讲解结构化问题求解、带防护的工作流、人工复核与可靠的工具集成。在 agent 循环里，推理（需要查明理赔状态）和行动（调用工具）交替发生。模型观察结果后，再做下一次决定。这种 ReAct 模式的优势在于模型可以自主选择步骤，风险也来自同一份自由。没有限制的循环可能永不结束、消耗无限的 token、调用不该用的工具，甚至因为一次误判而执行不可逆操作。

## 编排循环

Step Functions 可以显式承载这个循环：一个状态将会话和工具定义发给模型；Choice 状态判断模型是请求调用工具，还是给出了最终答案；Task 状态调用工具的 Lambda 函数；追加结果后再次循环。因为每一步都是状态转换，你可以查看执行历史，逐步配置重试和超时。Strands 等框架在代码中运行相同循环，此时可用钩子和配置实施限制。

## 停止条件

任何一种机制都可能失效，因此要设置多条互相独立的停止条件：

- **迭代上限。** 限定模型最多调用几轮，例如 8 轮。
- **超时。** 限制整个工作流的实际耗时（状态机或 Task 上的 `TimeoutSeconds`），也给每个 Lambda 工具设定时限。
- **token 或费用预算。** 累计 token 数超出本次请求预算时停止。
- **重复检测。** 连续两次用相同参数调用同一工具时停止。这常说明循环卡住了。
- **熔断。** 对持续失败的工具停止调用，参见[第 13 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F13-cross-region-resilience)。

每种停止都应有明确结果：给出部分答案并说明还缺什么，或转交人工处理。

## 操作遵循最小权限

agent 的执行角色只应获准使用必要的工具。给这个角色设置 IAM 权限边界，即使以后有人附加了更宽的策略，最大权限也受限制。配置中的工具白名单防止 agent 调用职责以外的工具。读写工具分开，把写入工具视作高风险操作。

## 人工参与决策

遇到不可逆、高成本或受监管的操作，例如超过限额的退款、修改客户保障范围，先暂停等待批准。Step Functions 提供 `.waitForTaskToken` 集成：工作流把任务 token 发到评审队列或应用，然后等待。评审者通过 API Gateway 端点批准或拒绝，端点相应调用 `SendTaskSuccess` 或 `SendTaskFailure`。为等待环节设置超时，未获答复的请求可安全过期。记录谁在何时批准，以及当时看到了什么。

人工反馈还能完善系统。收集复核者做出的修正，将其转成评测案例。

## 可靠的工具

用准确的结构与描述定义工具。在工具的 Lambda 函数里再次验证参数，因为模型可能发来畸形值或对抗性输入。把错误作为模型能读懂的结构化结果返回，例如“未找到理赔记录”，不要让未捕获异常导致循环崩溃。用请求键让写操作具备幂等性，避免重试时重复退款。

## 常见坑

- 只设迭代次数上限，不设超时，一个缓慢的工具就能挂住工作流。
- 人工审批步骤没有到期时间。
- 写入工具没有幂等键，重试会重复执行操作。

## 交互实验

```figure
aws-21-safeguarded-agent-workflows
```

“受保护的 agent 步骤”交互图可以切换场景。依次选择“agent 操作”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

先重放参考追踪记录，再加一个步骤：未获批准就调用退款工具，金额超过审批阈值。预测检查结果。然后添加完全相同的重复工具调用，确认重复检测会触发停止。

## 交付产物

从 [`outputs/agent-guardrails.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/21-safeguarded-agent-workflows/outputs/agent-guardrails.json) 开始。其中包含循环限制、工具白名单、审批规则和一条示例追踪记录。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/21-safeguarded-agent-workflows
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证各项限制，重放追踪记录并逐项对照。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 必须设置迭代上限、超时和写入工具的审批规则。将这个文件用作它的策略。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [用任务 token 等待回调](https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html)
- [IAM 权限边界](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
