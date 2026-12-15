# 治理生成式 AI 系统，践行负责任的 AI

> 治理把良好意愿变成可以查证的记录：谁批准了模型，它用来做什么，怎样测试，由谁负责？

**类型：** 构建
**语言：** Python
**前置要求：** [14](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F14-custom-model-lifecycle)、[19](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F19-prompt-management-and-governance)、[27](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F27-bedrock-guardrails)
**预计时间：** 约 60 分钟

## 学习目标

- 用模型卡和 AI 服务卡记录预期用途、局限和评测结果
- 从数据和 prompt 追溯到模型版本和部署的血缘
- 用 CloudTrail、AWS Config 和调用日志审计生成式 AI 的变更及使用
- 落实公平性、可解释性、透明度等负责任的 AI 原则
- 在批准发布前验证治理记录

## 核心概念

任务 3.3 和 3.4 涵盖 AI 治理、合规以及负责任的 AI 原则。专业级场景题会问组织怎样证明自己的生成式 AI 系统适合预定用途且处于受控状态。除了文档、审批和审计轨迹，还要有系统表现公平、透明的证据。答案很少是某一项服务，通常是把这些信息关联起来的一份记录。

## 文档

AWS 为自家 AI 服务发布 AI Service Cards（AI 服务卡），说明预期场景、局限，以及为负责任的 AI 所做的设计取舍。选服务时先读它们。对于自行定制或托管的模型，SageMaker Model Cards 记录预期用途、风险评级、训练细节、评测结果和归属，SageMaker Model Registry 跟踪版本及审批状态。Bedrock 应用也应保留同类记录：模型及其版本、prompt 和防护配置版本、数据来源、评测结果、已知局限和责任人。

## 血缘

血缘要回答“什么产生了这个回答”。对于定制模型，像[第 14 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F14-custom-model-lifecycle)那样记录数据集版本和训练或定制作业。对每个请求，像[第 19 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F19-prompt-management-and-governance)那样记录 prompt 及防护配置的版本。用标签标出资源的负责人、数据分类和所属应用，让成本、访问评审和事故都能追溯到负责团队。SageMaker ML Lineage Tracking 能捕捉 SageMaker 工作流中数据集、作业和模型之间的关系。

## 审计与合规

AWS CloudTrail 记录 API 活动，例如谁创建了防护版本、修改了知识库或授予模型访问权限。AWS Config 记录资源配置随时间的变化并评估规则，例如知识库是否都使用客户管理密钥、是否已启用调用日志。调用日志记录实际使用情况。AWS Audit Manager 可对照合规框架收集证据。把每项监管要求对应到具体控制和能证明它生效的证据。

## 负责任的 AI

AWS 从公平性、可解释性、隐私和安全、使用安全、可控性、真实性与稳健性、治理和透明度等多个维度描述负责任的 AI。把这些要求变成可检验的行为：

- **公平性。** 比较相关群体的结果。如果助手汇总理赔申请，要查看不同客户群的摘要质量或建议行动有无差异。SageMaker Clarify 可以衡量数据和模型偏差。
- **可解释性与透明度。** 对有依据的回答显示来源和引用，告知用户正在与 AI 互动，用直白的语言解释局限。
- **真实性。** 用依据检查和评测衡量幻觉。
- **可控性。** 允许用户更正、申诉或升级处理，高影响结果交由人做最终决定。

## 发布审批

发布时附上治理记录。评审者要确认记录写明预期用途、各项评测达到门槛（包括公平性切片）、当前防护和 prompt 版本、明确的负责人及回滚方案，才能批准。缺一项就阻断发布。

## 常见坑

- 只在上线时写一次文档，之后不随版本更新。
- 只看总体分数检查公平性，掩盖某个群体的糟糕表现。
- 审计轨迹只记录变更，不记录批准者。

## 交互实验

```figure
aws-30-ai-governance-and-responsible-ai
```

“治理记录”交互图可以切换场景。依次选择“发布情况”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

将参考记录中一个公平性切片的分数调到下限以下，例如 0.79。下限由阈值减去最大允许差距得到（0.85 − 0.05 = 0.80）。运行检查，再移除 AI 身份告知，查看结果。最后自行添加一条 Config 规则，落实第 29 课的一项控制。

## 交付产物

从 [`outputs/governance-record.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/30-ai-governance-and-responsible-ai/outputs/governance-record.json) 开始。其中包含一个发布版本的预期用途、血缘、评测和公平性结果、审计控制及批准记录。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/30-ai-governance-and-responsible-ai
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会在文档、血缘、透明度或审计控制缺失，或公平性差距超标时阻断发布。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)会为 agent 交付这份记录。只有检查程序通过，才可批准发布。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [AWS AI 服务卡](https://aws.amazon.com/ai/responsible-ai/resources/)
- [Amazon SageMaker 模型卡](https://docs.aws.amazon.com/sagemaker/latest/dg/model-cards.html)
- [AWS Config 规则](https://docs.aws.amazon.com/config/latest/developerguide/evaluate-config.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
