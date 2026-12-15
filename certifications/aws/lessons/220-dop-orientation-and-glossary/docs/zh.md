# DOP-C02 备考导引与服务速查

> 首先要做的发布决策，是确认手头的备考资料与预约的考试相符。

**类型：** 教程
**语言：** Python
**前置要求：** 00 考试指南与版本、01 AWS 服务速查
**预计时间：** 约 45 分钟

## 学习目标

- 核对考试版本
- 解读练习分数
- 区分各服务的职责
- 规划限时复习

## 如何做决策

本课依据上游于 2026 年 12 月 13 日核验的 [DOP-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html)（PDF 1.6 版）编写。本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。课程不颁发认证证书，也不保证通过考试。

上游于 2026 年 12 月 13 日核验了官方 [DOP-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html)。网页版使用考试代码 DOP-C02，对应的[带版本号的 PDF](https://d1.awsstatic.com/training-and-certification/docs-devops-pro/AWS-Certified-DevOps-Engineer-Professional_Exam-Guide.pdf) 标注为 1.6 版。正式考试 180 分钟，共 75 题，其中 65 题计分，另有 10 题不计分且不做标记。未计入当地调整的费用为 300 美元，换算分数范围为 100 至 1,000 分，最低及格分数为 750。诊断测验和模拟考试提供原始分数，不换算为 AWS 分数。AWS 建议考生至少有两年 AWS 环境配置与运维经验，并具备软件开发生命周期（SDLC）和脚本编写经验。

选服务前先读约束：什么会触发操作，涉及哪些账户和区域，允许的恢复时间和数据损失是多少，什么证据能证明操作有效。即使两个方案在技术上都可行，「运维开销最小」也可能改变答案。首次限时模拟时，每题可安排约 2 分 24 秒；标记拿不准的题目，留出复查时间。

围绕检索增强生成（RAG）服务规划 DevOps 学习路线：查询 API 检索产品支持文档片段，再发给模型。同一个工作负载能串起六个领域：在交付清单中固定模型和索引版本、评审检索资源栈、规划加速器容量、衡量回答是否有据可依、演练发布失败，以及证明部署角色无法读取无关数据。

### DOP-C02 服务名称速查

| 简称 | 全称 | 适用场景 |
|---|---|---|
| CodePipeline | AWS CodePipeline | 编排发布阶段 |
| CodeBuild | AWS CodeBuild | 执行构建或测试作业 |
| CodeDeploy | AWS CodeDeploy | 将新版本部署到受支持的 EC2、ECS 或 Lambda 目标 |
| ECR / ECS / EKS | Amazon Elastic Container Registry / Amazon Elastic Container Service / Amazon Elastic Kubernetes Service | 存储镜像、运行 ECS 任务、运维 Kubernetes |
| Lambda / EC2 | AWS Lambda / Amazon Elastic Compute Cloud | 调用已发布版本的函数、运行虚拟机 |
| CloudFormation / CDK | AWS CloudFormation / AWS Cloud Development Kit | 部署资源栈、从代码合成 IaC 模板 |
| StackSets | AWS CloudFormation StackSets | 跨账户和区域部署资源栈 |
| Organizations / Control Tower | AWS Organizations / AWS Control Tower | 管理账户和策略、治理着陆区 |
| SSM | AWS Systems Manager | 编排集群操作或执行运维手册 |
| CloudWatch / CloudTrail | Amazon CloudWatch / AWS CloudTrail | 测量工作负载表现、审计账户活动 |
| EventBridge / SNS / SQS | Amazon EventBridge / Amazon Simple Notification Service / Amazon Simple Queue Service | 路由匹配事件、发布通知、缓冲任务 |
| Config / Security Hub | AWS Config / AWS Security Hub | 评估资源配置、管理安全发现 |
| GuardDuty / Inspector | Amazon GuardDuty / Amazon Inspector | 检测威胁、评估工作负载漏洞 |
| IAM / STS | AWS Identity and Access Management / AWS Security Token Service | 访问授权、签发短期凭证 |
| KMS / Secrets Manager | AWS Key Management Service / AWS Secrets Manager | 管理加密密钥、管理和轮换应用机密 |
| ALB / ASG | Application Load Balancer / Auto Scaling group | 路由应用流量、管理 EC2 集群 |
| Route 53 / DRS / Backup | Amazon Route 53 / AWS Elastic Disaster Recovery / AWS Backup | DNS 路由、恢复受支持的服务器、管理备份和还原 |

请在考试的「帮助」术语表中查阅最新的官方简称列表。上表仅用于辅助学习，并未完整列出考试范围内的服务。

### 根据考试大纲规划练习

| 考试领域 | 权重 | 首先动手做什么 |
|---|---:|---|
| 软件开发生命周期（SDLC）自动化 | 22% | 带回滚方案的产物晋级检查 |
| 配置管理与基础设施即代码（IaC） | 17% | 经过评审的变更集和分阶段集群发布 |
| 具备韧性的云解决方案 | 15% | 故障域容量预算与计时还原 |
| 监控与日志 | 15% | 限定在候选版本的指标和通知值班人员的规则 |
| 事故与事件响应 | 14% | 限定范围的事件规则与幂等响应 |
| 安全与合规 | 17% | 权限受限的发布身份和可审计的决策 |

权重是各领域在计分内容中的占比，无法据此预测某套具体试卷。先做诊断测验，再看答案。按任务而非缩写记录错题。例如，若把 Config 与 CloudTrail 混淆，就分别写出它们能回答的一个问题和不能证明的一件事。如果懂得服务却漏看了约束条件，就改写场景，明确指出该约束。纠正一种反复出现的审题错误，提分可能比再背一个产品名更快。

直接查阅相关的 AWS 考试范围：[软件开发生命周期（SDLC）自动化](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain1.html)、[配置管理与基础设施即代码（IaC）](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain2.html)、[具备韧性的云解决方案](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain3.html)、[监控与日志](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain4.html)、[事故与事件响应](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain5.html)、[安全与合规](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain6.html)。

## 交互实验

```figure
aws-220-dop-orientation-and-glossary
```

先选 **代码和费用均匹配**，查看结果前先预测判定。再选 **指南版本不同**，找出导致判定变化的条件。图中按 Python 函数的参数顺序展示本地场景输入。名称和取值只是示例，并非 AWS API 参数。找出一项能让结果逆转的输入变化。若两种场景理应得到相同结果，先比较各自实际证明了什么，再判断是否是策略问题。

## 实践实验

用指南匹配的用例为 RAG 工作负载制定学习计划。再改动考试代码，解释为什么工作负载不变也不能成为使用错误大纲的理由。

在本课目录下运行示例：

```bash
python3 code/main.py
```

每行输出都包含用例名和实际判定。输入依次为：`code`、`guide`、`language_available`、`price`、`budget`。请对照下表核对示例输出：

| 测试用例 | 预期结果 |
|---|---|
| 代码和费用均匹配（matching code and fee） | `ready to plan`（可以开始规划） |
| 指南版本不同（different guide） | `switch guide`（更换指南） |
| 不支持所选考试语言（delivery unavailable） | `check delivery language`（核对可用考试语言） |
| 费用超预算（fee over budget） | `review budget`（重新评估预算） |
| 预算还有余量（budget headroom） | `ready to plan`（可以开始规划） |

先保持指南不变，修改预约的考试代码。再让两个代码相同，只改考试费用。记录哪个条件最先阻止你继续。

按相同的输入格式在本地示例中添加自己的用例，在笔记里写明一条示例没有模拟的约束。把预期结果与实现分开，调用函数之前先作判断。然后还原一项输入，确认原来的判定仍然成立。这只是一个模拟决策的程序，不是云服务仿真器、集成测试或修改云端状态的命令。它仅使用 Python 标准库，无需凭证、外部依赖或网络连接。

## 交付产物

将[考试预约决策](https://github.com/rohitg00/ai-engineering-from-scratch/blob/main/certifications/aws/lessons/220-dop-orientation-and-glossary/outputs/decision-record.md)复制到 `learning-artifacts/aws/220-decision-record.md`。构造一个与随课用例不同的模拟案例，填写以下内容：

- RAG 工作负载与各领域的一项 DevOps 决策
- 预约代码和匹配的指南版本
- 在预约页面核实的语言
- 当地价格和预算
- 首次诊断后优先复习的目标

既要有一个可以继续的例子，也要有一个需要等待、未通过或需要评审的例子。决策记录应能让同伴按同一项策略比较这两个用例。写明实际输入值和理由，不能只留截图或「通过」二字。数据缺失时，说明怎样获得所需证据，以及继续前由谁验证。对上游依赖做过哪些简化假设，要与实际收集到的证据分开列出。请同伴仅凭记录预测你的判定。若意见不一致，查清是策略有歧义、输入有缺口，还是验证过程没有真正测试所主张的结论。

## 验证

```bash
python3 code/tests/test_decision.py
```

测试套件覆盖彼此独立的正反例，其中一些条件可能表现出相似的症状。为新增用例写一条断言，确保能用一句话说明预期结果为什么会变化。若无法从需求推出结果，请复查证据，确认新测试检验的是预期策略，而非偶然的实现细节。有用的测试要能因预期的原因而失败，而不只是把代码跑一遍。最后在交付产物中把命令、实测结果与预期判定并排列出。完整的结果应说明测试了什么、没有测试什么，以及什么新证据足以改变判定。

## 综合项目关联

建立复习索引，把每一项必做决策对应到具体任务。根据诊断结果，决定先起草哪份前置产物。

精简证据，以便在综合项目材料中附上链接，不要复制敏感或无关的上下文。所有材料统一使用相同的标识符和单位，让其他学员能把记录对应到正确场景并核实决策。参加正式考试时，要根据每个场景重新评估要求，不要把实验阈值当成通用标准。
