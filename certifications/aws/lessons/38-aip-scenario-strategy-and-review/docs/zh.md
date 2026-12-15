# 读懂 AIP-C01 场景题，复习薄弱领域

> 专业级题目要选的是以最少投入满足全部明确约束的方案，不是罗列服务最多的选项。

**类型：** 学习
**语言：** Python
**前置要求：** [10](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F10-aip-exam-blueprint-and-route)、[37](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F37-troubleshooting-genai-applications)
**预计时间：** 约 50 分钟

## 学习目标

- 阅读选项之前，从长场景中提取决定答案的约束
- 排除违反约束或平添运维负担的选项
- 多选题逐项独立判断
- 用标记后回看的方式安排 180 分钟内 75 道题的进度
- 按领域和任务把模拟成绩变成有针对性的复习计划

## 核心概念

AIP-C01 共 75 题，180 分钟，其中有 10 道无法识别的不计分题，所以要把每道都当作计分题。题型有单选（一项正确）和多选（至少五个选项中选出两个或更多正确答案）。未作答按错误计算，因此每题都要答。量表最高 1,000 分，750 分及格。本课把路线中的技术内容整理成一套可以反复使用的场景阅读和成绩复盘方法，不复现实际考题。课程里的练习题均为原创。

## 找出决定答案的约束

专业级题干很长，大部分文字是在交代背景，真正决定答案的往往只有一两个短语。看选项前先写下：

- **目标：** 方案必须做到什么？
- **硬约束：** 数据驻留、禁止走公网、个人身份信息、延迟目标、预算、已有系统。
- **优化要求：** 例如“运维开销最小”“性价比最高”“延迟最低”“代码改动最少”。往往靠这一句才能在两个都可行的答案里做出选择。

## 先排除，再选择

先排除违反硬约束的选项。例如流量必须走私网却选择公共端点，数据必须留在欧盟却采用全球推理配置，事实每天更新却依靠微调。然后按优化要求比较剩下的选项。如果要求“运维开销最小”，托管功能通常胜出。例如选 Knowledge Bases 而非自建摄取流水线，选 Guardrails 而非自写过滤器；需求允许时选 RetrieveAndGenerate 而非自定义编排；要把现有 Lambda 函数变成工具时选 AgentCore Gateway 而非另写 MCP 服务器。小心那些技术上没错、却解决了另一个问题的选项。

## 多选题

结合场景逐项判断对错。不要把选项互相比较来挑“最好的两个”，而要选出全部正确项。题目会说明应选几个，提交前再读一遍题干。

## 答题节奏

180 分钟答 75 题，平均每题 2.4 分钟。第一遍按每题约 2 分钟推进，遇到耗时更长的题先做标记，最后用剩余时间回看。长场景一旦看清关键短语，第二遍读起来常常快得多。

## 按领域和任务复盘

每次模拟考试后，为每道错题记下所属领域、任务描述、自己漏看的约束和对应的课程。按[第 10 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F10-aip-exam-blueprint-and-route)的计划规则，薄弱领域分到的复习时间占比至少要达到其考纲权重。原始得分率低于 60% 就算薄弱。先纠正理解，重读相关课程后再重考。背模拟题答案只会虚增分数，不会让你准备得更充分。

课程中的练习成绩是原始得分百分比，不是 AWS 量表分数，也不能预测能否通过考试。

## 按关键词快速找到复习课程

| 题干关键词 | 回看课程 |
|---|---|
| 数据不得离开欧盟 | [第 13 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F13-cross-region-resilience)、[第 29 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F29-data-security-and-privacy) |
| RAG 运维开销最小 | [第 16 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)、[第 18 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F18-query-handling-and-retrieval-access) |
| agent 必须把已有 API 当作工具 | [第 22 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F22-mcp-servers-on-lambda-and-ecs)、[第 23 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F23-agentcore-runtime-gateway-memory) |
| 阻止有害内容或个人信息泄漏 | [第 27 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F27-bedrock-guardrails)、[第 28 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F28-prompt-injection-and-output-validation) |
| 降低成本且不牺牲质量 | [第 32 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F32-token-and-cost-optimization) |
| 找出回答变差的原因 | [第 36 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F36-rag-and-agent-evaluation)、[第 37 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F37-troubleshooting-genai-applications) |

## 常见坑

- 选择服务数量最多的选项。
- 忽略“运维开销最小”的要求，自己实现托管服务已有的功能。
- 交卷时还留有空题。

## 交互实验

```figure
aws-38-aip-scenario-strategy-and-review
```

“阅读场景题”交互图可以切换场景。依次选择“题干短语”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

完成诊断测验，按参考文件格式把错题填进复习记录。运行检查，查看哪些领域薄弱、各需多少复习时间。用自己的话重写每道错题中决定答案的约束。

## 交付产物

从 [`outputs/mock-review-log.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/38-aip-scenario-strategy-and-review/outputs/mock-review-log.json) 开始。其中按领域记录了模拟成绩，以及每道错题对应的任务、漏看的约束和补习课程。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/38-aip-scenario-strategy-and-review
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会计算各领域的原始得分率，标记薄弱领域，并检查每道错题是否都对应到一课和一项约束。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

第二次全真模拟考试之前，先完成[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)。动手做这个项目，能把整条路线的大部分内容再复习一遍。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [AWS 认证生成式 AI 开发者专业级](https://aws.amazon.com/certification/certified-generative-ai-developer-professional/)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
