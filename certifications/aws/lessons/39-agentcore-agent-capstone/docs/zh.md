# 综合项目：在 AgentCore 上交付带安全防护和 MCP 工具的 Strands agent

> 把整条路线串起来：一个 agent，一个受治理的检索工具，输入和输出两端的防护，以及能证明系统有效的评测证据。

**类型：** 构建
**语言：** Python
**前置要求：** [05](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F05-teardown-and-evidence)、[23](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F23-agentcore-runtime-gateway-memory)、[27](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F27-bedrock-guardrails)、[36](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F36-rag-and-agent-evaluation)
**预计时间：** 约 120 分钟

## 学习目标

- 组装使用带版本的 prompt 和 MCP 检索工具的 Strands agent
- 规划在 AgentCore Runtime 上部署，配合 Gateway、Memory、Identity 和 Observability
- 对每轮用户输入和每次回答应用 Bedrock 防护
- 通过覆盖质量、执行轨迹、攻击场景和拒答的评测套件
- 将费用、延迟、资源清理和治理记录整理成证据包

## 核心概念

这个综合项目把全路线的内容汇成一个交付物：用单个 Strands agent 构建理赔助手。它通过 MCP 检索工具回答保单问题，通过第二个工具查询理赔状态，拒绝超出范围的请求，并运行在 AgentCore 上。这正是考试会描述的系统类型，项目里程碑也与 AWS 的 Agentic AI Demonstrated 微认证考查的实操技能对应。

默认采用离线路径。每份产物都用本地样例验证，无须 AWS 账户。真实部署是可选项，必须先有预算。只有按[第 04 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F04-cost-guardrails)设好成本上限才能部署，结束后依照[第 05 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F05-teardown-and-evidence)清理全部资源并保留证据。

## 里程碑

1. **设计记录。** 按[第 11 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F11-genai-solution-design)列出需求、约束、决策与证据。结合[第 20 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F20-strands-agents-and-agent-squad)说明为什么选单个 agent 而非多 agent 团队。
2. **prompt 与工具。** 准备带版本的系统 prompt（[第 19 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F19-prompt-management-and-governance)）、检索工具结构（[第 18 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F18-query-handling-and-retrieval-access)）和各工具的托管计划（[第 22 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F22-mcp-servers-on-lambda-and-ecs)）。
3. **AgentCore 计划。** 包括 Runtime 会话策略、Gateway 目标和授权、按操作主体划分命名空间的 Memory 策略，以及追踪配置（[第 23 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F23-agentcore-runtime-gateway-memory)）。
4. **安全。** 对输入与输出都应用防护（[第 27 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F27-bedrock-guardrails)），准备攻击测试集（[第 28 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F28-prompt-injection-and-output-validation)），设置循环限制，并给所有写入工具制定审批规则（[第 21 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F21-safeguarded-agent-workflows)）。
5. **评测。** 测试套件要有目标断言、预期轨迹、至少一个拒答案例和每个指标的独立阈值（[第 35 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F35-genai-evaluation-systems)和[第 36 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F36-rag-and-agent-evaluation)）。
6. **运维。** 提交每轮成本（[第 32 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization)）、延迟预算（[第 33 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F33-latency-and-throughput-optimization)）、监控计划（[第 31 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F31-genai-monitoring-and-observability)）和操作手册（[第 37 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F37-troubleshooting-genai-applications)）。
7. **治理。** 提交附带血缘与审批的发布记录（[第 30 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F30-ai-governance-and-responsible-ai)）和数据保护计划（[第 29 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F29-data-security-and-privacy)）。

## 证据包

本课检查程序读取一份汇总文件，里面引用或概述各个里程碑。程序检查各部分是否互相一致，因为这往往是真实系统出错的地方：

- 治理记录中的 prompt 版本就是 agent 实际使用的版本。
- 每个 agent 可以调用的工具都有结构定义、托管位置和至少一个评测场景。
- 防护同时作用于输入和输出，且版本与治理记录相符。
- 测试套件中的每种攻击都能被拦截。
- 本次评测的每项指标都达到阈值。
- 每轮成本和 p95 延迟都在预算内。
- 若执行过真实部署，清理记录证明逐项检查后确认创建的资源均已不存在。

## 自我评审

运行检查，修正问题直到通过。然后换到评审者的角度看证据包：别人能否根据它重新构建这个 agent、解释每项决策，并找到足以证明可以安全发布的证据？如果不能，即使程序检查通过，证据包也还没做完。

## 常见坑

- 各部分分开构建，文件之间的版本逐渐不一致。
- 正常流程跑通了，就跳过拒答和攻击场景。
- 没有成本上限或资源清理证据，就运行真实部署流程。

## 交互实验

```figure
aws-39-agentcore-agent-capstone
```

“综合项目交叉检查”交互图可以切换场景。依次选择“证据包改动”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

复制参考证据包，只修改 agent 的 prompt 版本而不更新治理记录。运行检查，查看版本不一致的提示。再加一个没有评测场景的第三工具。修复这两项问题，最后为旅行或银行等其他领域编写自己的证据包。

## 交付产物

从 [`outputs/capstone-bundle.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/39-agentcore-agent-capstone/outputs/capstone-bundle.json) 开始。它概括了参考理赔 agent 的每个里程碑和它们之间的交叉引用。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/39-agentcore-agent-capstone
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会交叉核对证据包中的版本、工具、安全、评测、预算和资源清理记录。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

这是 AIP-C01 路线的综合项目。将检查通过的证据包和检查程序的输出与学习笔记一起保存。完成后再参加第二次全真模拟考试。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Strands Agents 文档](https://strandsagents.com/docs/user-guide/sdk/multi-agent/multi-agent-patterns/)
- [Amazon Bedrock AgentCore 概览](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html)
- [AWS Agentic AI Demonstrated](https://www.credly.com/org/amazon-web-services/badge/aws-agentic-ai-demonstrated)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
