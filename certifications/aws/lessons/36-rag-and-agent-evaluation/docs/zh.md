# 评估 RAG 流水线与 agent 执行轨迹

> 分层评分：检索是否命中、回答是否可靠、工具选择是否正确，以及用户目标是否达成。

**类型：** 构建
**语言：** Python
**前置要求：** [17](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)、[20](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F20-strands-agents-and-agent-squad)、[35](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F35-genai-evaluation-systems)
**预计时间：** 约 60 分钟

## 学习目标

- 在 RAG 评测中区分检索与生成指标
- 评估 agent 的工具选择、工具参数和执行轨迹
- 在会话、追踪和工具层级使用 AgentCore Evaluations
- 根据分层得分判断哪一层导致了故障
- 每次修改 agent 或检索配置都要运行回归测试套件

## 核心概念

任务 5.1 还将评测扩展到检索系统和 agent。单一的端到端分数只能说明答错了，不能说明原因。RAG 回答错误，可能是检索没有找到段落，也可能是生成时忽略了它。agent 失败，可能是选错工具、工具选对但参数错了，或没有用好工具结果。分别评估各层，才能从分数看出应该修哪里。

## RAG 分层

**检索。** 衡量是否找回了正确段落。像[第 17 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F17-chunking-embeddings-and-hybrid-search)那样对照标注的相关块计算命中率和前 k 召回率，也可以在 Bedrock RAG 评测作业中用模型评委衡量上下文相关性和覆盖度。

**生成。** 给定检索结果，衡量忠实度（不提出超出上下文的主张）、相对参考答案的正确性、完整性，以及引用精确率和覆盖率。

把两层的结果放在一起看：

| 检索 | 生成 | 可能需要调整的地方 |
|---|---|---|
| 低 | 低 | 分块、嵌入、过滤条件或查询改写 |
| 高 | 忠实度低 | prompt、依据检查或模型 |
| 高 | 高 | 查看用户体验或延迟 |

## agent 评测层级

Amazon Bedrock AgentCore Evaluations 将 agent 交互分为会话（整段对话）、追踪（一次用户交互中的所有步骤）和追踪片段（一次工具调用或检索等单项操作）。每个层级都有内置评估器，也支持自定义 LLM 评委和代码评估器：

- **会话：** 用自然语言断言描述对话应达成的目标，据此评估目标成功率。
- **追踪：** 衡量有用性、正确性、忠实度、指令遵循、有害性、拒答等回答质量。
- **工具：** 衡量工具选择准确率与参数准确率，并将调用轨迹与预期工具序列比较，可选完全一致、相对顺序一致或顺序不限。

先修复工具选择，因为只有选对工具，参数准确率才有意义。选择三四个符合 agent 用途的评估器，不要一股脑全部打开。

## 轨迹检查

预期轨迹列出正确执行时应该调用的工具。完全按顺序匹配适合“先验证身份，再读取理赔记录”等严格工作流。只要求相对顺序时，允许在必需步骤之间穿插其他操作。相互独立的查询可以不限顺序。还要统计步骤数：明明调用 3 次工具就够了，实际却调用了 12 次才答对，这就是成本和延迟问题。

## 回归测试套件

保存场景及其断言、预期答案和预期轨迹。每次改动 prompt、工具、模型或检索配置，都在流水线中运行这些场景，也定期对生产样本运行。任何层级的退化超过容差，就阻断发布。持续对生产追踪进行抽样在线评测，让两次发布之间的漂移也能被看到。

## 常见坑

- 只评最终答案，结果把检索和工具故障误认为模型故障。
- 连工具都选错了，还在给参数准确率打分。
- 本可按任意顺序执行的步骤，却要求轨迹顺序完全一致。

## 交互实验

```figure
aws-36-rag-and-agent-evaluation
```

“分层诊断”交互图可以切换场景。依次选择“得分表现”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考测试套件中交换场景 `t1` 的前两个工具，分别按完全顺序和相对顺序运行检查。再自行加入一个适合不限顺序匹配的场景。最后让某个场景的检索召回率很高、忠实度很低，查看诊断结果。

## 交付产物

从 [`outputs/agent-eval-suite.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/36-rag-and-agent-evaluation/outputs/agent-eval-suite.json) 开始。其中记录了各个场景的预期轨迹、实际运行和分层得分。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/36-rag-and-agent-evaluation
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会匹配轨迹，检查各层阈值，并逐场景打印诊断结果。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的评测套件遵循这种格式。每个工具至少对应一个场景，还要有一个拒答场景。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [用 AgentCore Evaluations 构建可靠的 agent](https://aws.amazon.com/blogs/machine-learning/build-reliable-ai-agents-with-amazon-bedrock-agentcore-evaluations/)
- [RAG 评测指标](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base-evaluation-metrics.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
