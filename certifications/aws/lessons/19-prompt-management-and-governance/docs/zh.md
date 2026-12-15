# 为 prompt 建立版本、测试与治理机制

> 改动一条 prompt 可能影响产品的所有回答。像管理代码一样，为它管理版本、安排评审并执行测试。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[11](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F11-genai-solution-design)
**预计时间：** 约 60 分钟

## 学习目标

- 在 Bedrock Prompt Management 中构建包含角色、结构和输出格式的参数化模板
- 通过审批流程发布不可变的 prompt 版本
- 用 CloudTrail 和 CloudWatch Logs 追踪 prompt 使用与访问记录
- 在发布前对 prompt 变更做回归测试
- 用 Bedrock Prompt Flows 把多条 prompt 串联起来并配置条件分支

## 核心概念

任务 1.6 涵盖 prompt 工程策略和治理。专业级场景不只要求写出好 prompt，还会问多个团队如何共享、谁批准修改、如何确认行为没被破坏，以及审计时如何追溯具体回答由哪个版本生成。

## 指令框架

生产用 prompt 应划分清楚。角色与范围说明助手是谁、不能做什么。上下文块用明确分隔符围住检索段落或工具返回值。任务指令说明要产出什么。输出规范固定格式，常用带明确字段名的 JSON 或固定的 Markdown 结构，以便下游解析。少量示例用来演示边界情况。多步任务可以提示模型分步推理。若不希望用户看到中间过程，最终展示只保留约定的回答字段。

负责任的 AI 规则要落实到 Amazon Bedrock Guardrails，不能只写在 prompt 里。注入内容可能覆盖文字指令，防护机制则独立于 prompt 检查输入和输出。两者要配合：prompt 引导行为，防护机制执行限制。

## Prompt Management

Amazon Bedrock Prompt Management 可以存储带 `{{variable}}` 形式变量的 prompt、模型与推理配置，以及用于对比的可选变体。编辑工作草稿后创建编号版本，每个版本都是不可变的快照。应用通过 ARN 调用指定版本，因此编辑草稿不会改变生产行为。这就支持了一套审批流程：作者修改草稿，测试流水线对它运行回归集，评审者批准，之后才创建版本并更新应用配置，让应用指向该版本。

用 Git 或 Amazon S3 保存模板的团队也能采用相同模式：模板放在有评审机制的仓库中，由构建步骤发布版本，再按环境用配置锁定版本。无论使用什么存储，每条调用日志都要记录模板 ID 与版本，才能从回答追溯到具体 prompt。

### 审计

AWS CloudTrail 记录创建与更新 prompt 和版本等管理 API 调用，说明谁改了什么。CloudWatch Logs 通过应用或 Bedrock 模型调用日志记录每次请求使用的版本。结合两类记录，就能回答“谁改了 prompt”和“这次改动影响了哪些回答”。

## 质量保证

每个模板都需要一套回归集，列出输入和预期的输出性质，例如“返回包含 `decision` 和 `reason` 的合法 JSON”“拒绝回答投资请求”“至少引用一个来源”。可以用 Lambda 函数自动检查这些性质，用 Step Functions 跨变体和模型运行边界测试集，再用 CloudWatch 指标跟踪每个版本的通过率，及时发现发布后的退化。根据反馈迭代：用户指出坏回答时，先把输入加进回归集，再修 prompt。

## 复杂 prompt 系统

Bedrock Prompt Flows 用流程串联 prompt、知识库、Lambda 函数和条件节点。分类 prompt 可让请求分流到不同的专业 prompt；Lambda 节点可预处理输入或后处理输出。整个流程有版本，通过别名调用。步骤事先明确时用流程，必须由模型选择步骤时用 agent。

交互系统将对话状态放在 prompt 之外，常见做法是以会话为键存入 DynamoDB，意图不清时进入澄清步骤，例如 Step Functions 分支。

## 常见坑

- 让生产环境指向草稿，导致每次编辑都立即生效。
- 只靠 prompt 的措辞拦截禁止内容。
- 修改模板后没重新执行回归测试集。

## 交互实验

```figure
aws-19-prompt-management-and-governance
```

“prompt 发布检查”交互图可以切换场景。依次选择“变更”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考模板里使用一个未声明的新变量，然后运行检查程序。接着把生产别名指向 `DRAFT`，确认它被拦截。最后，针对一种你关心的拒答行为写两条回归用例。

## 交付产物

从 [`outputs/prompt-registry.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/19-prompt-management-and-governance/outputs/prompt-registry.json) 开始。其中记录了模板、已声明变量、版本、审批、防护配置关联、审计设置和回归用例。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/19-prompt-management-and-governance
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会核对变量、审批记录、版本锁定、审计设置与回归覆盖范围。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中 agent 使用的系统 prompt 是已注册且带版本的模板。每条提交的追踪记录都要包含该版本。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock Prompt Management](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-management.html)
- [Amazon Bedrock Flows](https://docs.aws.amazon.com/bedrock/latest/userguide/flows.html)
- [用 CloudTrail 监控 Amazon Bedrock API 调用](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
