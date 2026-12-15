# 从需求出发设计生成式 AI 解决方案

> 每项架构决策都应能追溯到一条明确的约束，否则就只是在猜。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[10](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F10-aip-exam-blueprint-and-route)
**预计时间：** 约 55 分钟

## 学习目标

- 把业务目标转化为可衡量的功能与非功能需求
- 为每项硬约束找到具体的 AWS 组件决策
- 在 Amazon Bedrock 上设计有基线和成功阈值的概念验证
- 对照 Well-Architected 生成式 AI 专项指南评审设计
- 排除违反数据分类或驻留要求的方案

## 核心概念

指南任务 1.1 要求分析需求并设计生成式 AI 解决方案。在场景题中，你要读懂诸如“为理赔员总结索赔文件”的业务请求，给出能用需求解释每个主要选择的设计。如果只是列出 Amazon Bedrock、知识库和 Lambda，却不解释为什么用它们，那只是服务清单，不是架构。

把需求分成三组。功能需求说明系统产出什么，如摘要、附带引用的回答或在工单系统中执行的动作。质量要求说明输出要多好，如相对源文件的事实准确率、引用覆盖率和拒答行为。运行约束划定边界，包括第 95 百分位延迟（p95）、每月成本上限、数据分类、驻留地、可用性和审计保留期限。专业级场景题通常靠运行约束来定夺，所以要用数字或枚举值代替模糊的形容词。

## 把约束对应到组件

写一张决策表。对每项约束记录满足它的组件或配置，以及准备收集的证据。

| 约束 | 决策 | 证据 |
|---|---|---|
| 理赔数据属于机密 | 通过接口型 VPC 端点（AWS PrivateLink）访问 Bedrock，不经公网出口 | VPC 端点策略、流日志 |
| 数据留在欧盟境内 | 仅用区域端点或欧盟地理范围的推理配置文件 | 基础设施即代码中的区域清单、调用日志 |
| p95 延迟低于 4 秒 | 流式响应，用较小模型生成初稿 | 压测报告 |
| 每月预算 3,000 美元 | 按请求和租户设定 token 预算 | 成本预测、CloudWatch 指标 |

有约束却没有决策，说明设计有缺口。有决策却没有约束，则常常意味着平白增加了复杂性，比如“为了将来”加上向量存储，或准备一个谁也用不着的第二模型。

### 用 Bedrock 做概念验证

概念验证应该用低成本回答一个有风险的问题：候选模型采用拟定的 prompt 和上下文，能否在有代表性的数据上达到质量门槛？开始前固定评测集，例如 50 份带参考摘要的匿名理赔记录。选定指标（评分细则得分、引用准确率），测量基线（现行人工流程或简单 prompt），预先写清成功阈值。通过 Converse API 对两三个 Bedrock 模型跑同一组数据，这样切换模型就无须改代码。记录每次运行的 token 数和延迟，用于预测成本。

如果只展示几条挑出来的好回答，那只是演示。考试更看重使用固定数据集、对照阈值衡量结果的选项。

### 用生成式 AI 专项指南统一评审

AWS Well-Architected Framework 的 Generative AI Lens 把六大支柱应用到生成式工作负载上：卓越运营、安全性、可靠性、性能效率、成本优化和可持续性。设计时可用它作检查表。常见问题包括模型限流时没有回退方案（可靠性）、prompt 硬编码在程序里（卓越运营）、缺少租户级 token 限制（成本）、授予过宽的模型调用权限（安全性）。每个支柱都记录发现的问题，或明确写明“已检查，无需处理”，让评审者知道没有遗漏。

### 可复用组件

多个团队都在做类似助手时，将不该变化的部分标准化：自带重试和日志的模型调用封装、prompt 注册表、防护配置和评测框架。各团队只修改 prompt、数据源和工具。这样既能减轻评审负担，也能让治理控制覆盖所有应用。

## 常见坑

- 设计满足质量要求，却悄悄通过公网传输机密数据。
- 没检查实际可能路由到哪里，就认定地理范围或全球推理配置符合严格的单一国家驻留规则。
- 没有基线就宣布概念验证成功，没人知道模型到底带来了什么改进。

## 交互实验

```figure
aws-11-genai-solution-design
```

“设计决策追溯”交互图可以切换场景。依次选择“候选组件”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

按新需求改写参考设计：为内部员工提供人事政策助手，p95 延迟目标为 2 秒，数据分类为内部。修改决策后运行检查。接着把数据分类设为机密，移除 PrivateLink 决策，确认检查程序会阻断这项设计。

## 交付产物

从 [`outputs/design-record.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/11-genai-solution-design/outputs/design-record.json) 开始。其中包含需求、约束与决策对照表、概念验证计划和专项指南评审记录。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/11-genai-solution-design
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会把每条约束追溯到对应决策，并检查概念验证与专项指南评审。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)从这种格式的设计记录出发。综合项目的每个组件都应出现在决策表中。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Well-Architected 生成式 AI 专项指南](https://docs.aws.amazon.com/wellarchitected/latest/generative-ai-lens/generative-ai-lens.html)
- [通过接口型 VPC 端点访问 Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/usingVPC.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
