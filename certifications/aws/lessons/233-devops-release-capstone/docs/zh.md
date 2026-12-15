# 综合项目：发布与恢复推理服务

> 必须能说清发布的确切产物、保护措施和回退路径，才能发布模型服务新版本。

**类型：** 教程
**语言：** Python
**前置要求：** 223 渐进式部署与回滚、227 灾难恢复与还原演练、231 生产事故初步排查、232 安全与合规自动化、05 资源清理与核验
**预计时间：** 约 60 分钟

## 学习目标

- 汇总六个考试领域的证据
- 将评审与恢复证据作为发布条件
- 判断应继续、回退还是控制影响
- 编写明确的恢复验证计划

## 如何做决策

本课依据上游于 2026 年 12 月 13 日核验的 [DOP-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html)（PDF 1.6 版）编写。本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。课程不颁发认证证书，也不保证通过考试。

你在两个账户中负责一套模拟 RAG 服务。工具端用发布清单固定查询容器摘要、模型 ID、prompt 版本和向量索引版本。切流前重放一套带版本号、已知来源片段的支持问题。候选版本若引用了错误的片段，即使延迟降低也要拒绝。生产环境中旧模型在健康的流量组运行。切换全部流量前，先对相同输入比较回答依据质量、p95 延迟及错误。所有数值均为虚构。

使用前面实验的产物汇总发布材料。展示从源码到晋级的路径，包括受测摘要和跨账户 IAM/KMS 权限、已评审的基础设施变更，以及仍能读取共享状态的回滚目标。说明日志和指标存到哪里、什么告警会让发布暂停、限定范围的事件怎样到达指定事故负责人，以及最近一次还原测试如何满足服务的 RTO 和 RPO。附上安全证据，证明部署角色权限受限，且机密、日志和密钥分别管理。

先准备发布证据，再引入流量。发布期间触发违规时，只有在已测试回滚路径且状态仍兼容的情况下才可回滚。否则停止扩大流量并控制故障影响。回退后重新测量原始信号，部署 API 返回成功并不代表服务已恢复。模拟器只评估一小组证据，不创建或修改 AWS 资源。

### 对照演练两种发布结果

成功演练使用摘要 sha:example 和模型版本 demo-v3，在指定模拟负载下，要求回答依据质量至少为 90/100，p95 延迟不高于 300 毫秒。附上已评审的回滚清单及通过验证的索引还原记录。18 分钟后重新能给出有依据的回答，丢失了 2 分钟的源文档更新，对应的 RTO 和 RPO 上限分别为 20 分钟和 3 分钟。

切流前为加速器单设预算。演练中两套集群并行运行最多消耗 12 个 GPU 小时：两套各含 4 块 GPU 的集群并行 90 分钟，恰好是 12 个 GPU 小时。模拟单价为每 GPU 小时 2 美元，未计其他费用前共计 24 美元。分别检查配额和资源放置条件，两者都不是支出上限。批准并行运行前，必须明确集群最大规模，以及何时必须停掉候选集群或重新获批。只有核对了估算和这些控制项后，才能标记已提供 `accelerator_budget_review`。样本数达标后，再好的延迟表现也不能弥补质量不足、缺少安全证据或并行运行预算未经批准的问题。

失败演练保留相同的获批证据，但让候选版本超过延迟上限。先演示一次兼容的回退，重新执行之前失败的模拟请求检查。再假设旧版本已无法读取新版本写入的数据。说明要通知谁、在哪一步停止扩大流量、哪些写入需要保护、哪个信号能说明影响已经减轻。好的发布材料应让接班人不靠猜测就能做出决策。没有安全回滚路径时，不能只写一句「回滚」。

直接查阅相关的 AWS 考试范围：[软件开发生命周期（SDLC）自动化](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain1.html)、[配置管理与基础设施即代码（IaC）](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain2.html)、[具备韧性的云解决方案](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain3.html)、[监控与日志](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain4.html)、[事故与事件响应](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain5.html)、[安全与合规](https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02-domain6.html)。

## 交互实验

```figure
aws-233-devops-release-capstone
```

先选 **已验证金丝雀健康**，查看结果前先预测判定。再选 **缺少还原演练**，找出导致判定变化的条件。图中按 Python 函数的参数顺序展示本地场景输入。名称和取值只是示例，并非 AWS API 参数。找出一项能让结果逆转的输入变化。若两种场景理应得到相同结果，先比较各自实际证明了什么，再判断是否是策略问题。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

每行输出都包含用例名和实际判定。输入依次为：`evidence`、`samples`、`minimum_samples`、`breach`、`reversible`。请对照下表核对示例输出：

| 测试用例 | 预期结果 |
|---|---|
| 已验证金丝雀健康（verified healthy canary） | `promote`（推进发布） |
| 缺少还原演练（no restore drill） | `hold for evidence`（等待证据） |
| GPU 并行运行预算未获批（no GPU overlap budget approval） | `hold for evidence`（等待证据） |
| 流量不足（not enough traffic） | `observe canary`（继续观察金丝雀） |
| 可回退的违规（recoverable breach） | `revert and verify`（回退并验证） |
| 不可逆的违规（non-reversible breach） | `contain and escalate`（控制影响并升级处理） |

移除一项证据再运行示例。然后对比金丝雀违规时回滚目标兼容与不兼容两种情况，并记录由谁负责控制影响。

按相同的输入格式在本地示例中添加自己的用例，在笔记里写明一条示例没有模拟的约束。把预期结果与实现分开，调用函数之前先作判断。然后还原一项输入，确认原来的判定仍然成立。这只是一个模拟决策的程序，不是云服务仿真器、集成测试或修改云端状态的命令。它仅使用 Python 标准库，无需凭证、外部依赖或网络连接。

## 交付产物

将[推理服务发布材料](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/233-devops-release-capstone/outputs/decision-record.md)复制到 `learning-artifacts/aws/233-decision-record.md`。构造一个与随课用例不同的模拟案例，填写以下内容：

- 源码、镜像摘要、模型、prompt 和索引版本、评估数据集及实测回答依据得分
- IaC 变更评审、范围及审计证据
- 告警测量值、事件范围和负责人
- RTO 与 RPO 演练结果
- 两套集群的预估 GPU 小时与费用、获批上限、配额余量和并行运行截止时间的负责人
- 回滚兼容性及恢复验证

既要有一个可以继续的例子，也要有一个需要等待、未通过或需要评审的例子。决策记录应能让同伴按同一项策略比较这两个用例。写明实际输入值和理由，不能只留截图或「通过」二字。数据缺失时，说明怎样获得所需证据，以及继续前由谁验证。对上游依赖做过哪些简化假设，要与实际收集到的证据分开列出。请同伴仅凭记录预测你的判定。若意见不一致，查清是策略有歧义、输入有缺口，还是验证过程没有真正测试所主张的结论。

## 验证

```bash
python3 code/tests/test_decision.py
```

测试套件覆盖彼此独立的正反例，其中一些条件可能表现出相似的症状。为新增用例写一条断言，确保能用一句话说明预期结果为什么会变化。若无法从需求推出结果，请复查证据，确认新测试检验的是预期策略，而非偶然的实现细节。有用的测试要能因预期的原因而失败，而不只是把代码跑一遍。最后在交付产物中把命令、实测结果与预期判定并排列出。完整的结果应说明测试了什么、没有测试什么，以及什么新证据足以改变判定。

## 综合项目关联

提交两次演练记录和一张将决策对应到六个考试领域的表格。每项未解决的证据缺口旁都要列出下一步操作和负责人。

精简证据，以便在综合项目材料中附上链接，不要复制敏感或无关的上下文。所有材料统一使用相同的标识符和单位，让其他学员能把记录对应到正确场景并核实决策。参加正式考试时，要根据每个场景重新评估要求，不要把实验阈值当成通用标准。
