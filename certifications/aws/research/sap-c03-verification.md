# SAP-C03 来源核验

上游于 2026 年 12 月 13 日依据 AWS 官方资料核验。课程仅使用公开考纲和文档，案例与练习题均未取自保密考试内容。

| 来源 | 核验内容 |
|---|---|
| [SAP-C03 指南](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html) | 面向具有至少两年 AWS 解决方案设计与实施经验的考生。65 道计分题，10 道不计分题。换算分数范围为 100–1,000 分，最低通过分数 750 分。单选题有四个选项，多选题至少五个。 |
| [认证与预约](https://aws.amazon.com/certification/certified-solutions-architect-professional/) | 180 分钟，75 题，基础费用 300 美元，可在 Pearson VUE 考试中心考试或参加在线监考，认证有效期三年。 |
| [领域 1](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html) | 25%，任务 1.1–1.5。云设计、AI/ML 集成、混合云、网络、数据、存储和数据库。 |
| [领域 2](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html) | 25%，任务 2.1–2.5。身份、加密与密钥管理、多账户治理、合规和负责任的 AI 控制措施。 |
| [领域 3](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html) | 15%，任务 3.1–3.4。定价、网络、成本分摊、存储和数据库费用。 |
| [领域 4](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html) | 15%，任务 4.1–4.3。迁移、灾难恢复、业务连续性和韧性。 |
| [领域 5](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.html) | 20%，任务 5.1–5.4。基础设施即代码、交付流水线、可观测性和自动化。 |
| [C02 与 C03 对比](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-comparison.html) | SAP-C03 于 2026 年 11 月 17 日生效。下表列出官方对比提到的 11 项新增 AI/ML 相关技能。 |
| [考试范围内的服务清单](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-in-scope-services.html) | 官方服务名称及考试范围，非穷举。 |

## 本路线新增的 AI/ML 技能

| 任务 | 新增技能 | 课程 |
|---|---|---|
| 1.2 | Bedrock 应用与多账户集成；使用工具的 agent（AgentCore）；机器学习推理（SageMaker AI）；RAG 入库和检索（Knowledge Bases 与向量存储）。 | 152, 153 |
| 2.5 | 内容过滤与合规（Guardrails）；生成式 AI 和 agent 访问控制（AgentCore Identity）；人工监督与审批（Step Functions）。 | 153 |
| 3.1 | AI/ML 服务档位选择、批处理和缓存。 | 159 |
| 3.2 | AI/ML 数据传输成本，包括跨区域推理路由。 | 152, 160 |
| 5.2 | AI/ML 应用评测与输出验证。 | 166 |
| 5.3 | 模型和 agent 的性能、推理延迟和漂移监控。 | 166 |

本路线的模拟考试沿用仓库中的四选项多选题结构，与正式考试的至少五个选项不同。所有练习题都计分，练习百分比不能直接换算为 AWS 的考试分数。

## 产品参考资料

- [Bedrock Knowledge Bases](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html)、[Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html)、[AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html)、[Bedrock 评测](https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation.html)
- [Transit Gateway 概念](https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html)、[跨账户 KMS 访问](https://docs.aws.amazon.com/kms/latest/developerguide/key-policy-modifying-external-accounts.html)、[SCP 的适用范围](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html)
- [灾难恢复选项](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)、[FIS 停止条件](https://docs.aws.amazon.com/fis/latest/userguide/stop-conditions.html)、[CloudFormation StackSets](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/what-is-cfnstacksets.html)
