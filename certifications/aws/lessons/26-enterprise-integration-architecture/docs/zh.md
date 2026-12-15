# 将生成式 AI 服务接入企业系统

> 生成式 AI 功能是否安全，要看它与其他系统的连接处：事件、API、网络、身份，以及负责变更这些环节的发布流水线。

**类型：** 构建
**语言：** Python
**前置要求：** [03](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F03-iam-and-temporary-credentials)、[24](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F24-fm-api-integration-patterns)
**预计时间：** 约 55 分钟

## 学习目标

- 用 API Gateway 和 EventBridge 将生成式 AI 组件接到企业系统
- 用 VPC 端点和 AWS PrivateLink 让流量走私网
- 在混合架构中接入本地数据和身份系统
- 通过带评测关卡的 CI/CD 流水线发布生成式 AI 组件
- 检查集成架构是否松耦合并遵循最小权限

## 核心概念

任务 2.3 涵盖企业集成架构。考试场景要求把生成式 AI 能力嵌入已有环境：CRM 发出事件，数据中心保存记录，企业有自己的身份提供商，发布流程有变更控制。你的设计要把它们接起来，避免紧耦合、公网暴露和手工部署。

## API 与事件

通过 Amazon API Gateway 提供生成式 AI 能力，配置身份验证（IAM、Amazon Cognito 或 Lambda 授权器）、请求验证、限流和日志。调用方依赖稳定的 API 契约，而不是某个模型 ID 或 prompt，因此可以在接口背后更换模型。

系统需要响应其他系统的变化却不应直接互调时，用 Amazon EventBridge。“理赔申请已提交”事件可以通过独立的规则和目标触发摘要、分类与通知。每个消费者都能独立失败和重试，不会阻塞其他消费者。修复缺陷后，可借助归档和重放再次处理事件。必须按顺序执行的多步骤工作则由 Step Functions 协调，例如提取、验证、总结、归档。

## 私有连接

受监管的工作负载常禁止访问公共端点。通过 AWS PrivateLink 提供的接口型 VPC 端点，VPC 内的资源可以私下调用 Amazon Bedrock、Bedrock Runtime 和 Bedrock Agent Runtime。附加端点策略，只允许必需的操作和模型。可用网关型端点私下访问 S3 与 DynamoDB。配合安全组使用，在运行工作负载的子网中不设置通往互联网网关的路由。

## 混合架构

需要留在本地的数据，通过 AWS Direct Connect 或站点到站点 VPN 连接。策略允许保存副本时，定时或通过变更事件将副本摄取到 S3；不允许时，让工具直接调用本地 API，严格设置超时和缓存。通过 IAM Identity Center 或企业身份提供商联合员工身份，让访问决策沿用已有的群组关系。

## 生成式 AI 的 CI/CD

prompt、防护配置、检索设置、agent 定义和基础设施都是可以部署的产物。将它们纳入版本控制，通过 AWS CodePipeline 或其他流水线发布：

1. 构建代码和基础设施（CloudFormation 或 CDK），运行单元测试。
2. 部署到测试环境。
3. 运行评测套件，检查质量阈值、安全测试和回归案例。
4. 如果变更涉及安全控制，生产发布前必须获得批准。
5. 逐步部署，监控告警，越过阈值时自动回滚。

评测关卡是生成式 AI 流水线区别于普通流水线的关键。prompt 的改动即使通过所有单元测试，也可能降低回答质量。

## 多账户与租户

通过 AWS Organizations 和服务控制策略，将开发、测试和生产拆到不同账户。提供 SaaS 时，要决定各租户是共用带访问过滤的知识库，还是分配专属资源。租户 ID 必须来自已认证的上下文。

## 常见坑

- 前端使用长期凭证直接调用 Bedrock。
- 五个系统之间两两互调，本可用事件总线解耦。
- 发布流水线跳过评测就部署 prompt 变更。

## 交互实验

```figure
aws-26-enterprise-integration-architecture
```

“集成模式”交互图可以切换场景。依次选择“需求”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

从参考架构里移除 Bedrock Runtime 的 VPC 端点，运行检查。再删掉流水线里的评测阶段，查看结果。多加一个事件消费者，确认生产者无须改动。

## 交付产物

从 [`outputs/integration-architecture.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/26-enterprise-integration-architecture/outputs/integration-architecture.json) 开始。其中描述了 API、事件规则、网络端点、身份与流水线各阶段。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/26-enterprise-integration-architecture
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会检查 API 是否认证、消费者是否解耦、是否使用私有端点，以及生产上线前是否设置评测关卡。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)交付物包括流水线定义，其中的评测阶段要在部署前运行你的测试集。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [通过接口型 VPC 端点访问 Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/vpc-interface-endpoints.html)
- [Amazon EventBridge 事件总线](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-event-bus.html)
- [AWS CodePipeline 概念](https://docs.aws.amazon.com/codepipeline/latest/userguide/concepts.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
