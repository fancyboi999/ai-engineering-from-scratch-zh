# AI 从业者备考：云从业者衔接指南

如果刚开始接触 AWS，可以先读这份选修材料。AWS 认证云从业者（CLF-C02）覆盖通用云基础知识；AWS 认证 AI 从业者（AIF-C01）侧重判断如何在 AWS 上使用 AI、机器学习和生成式 AI。参加 AIF-C01 不需要先通过 CLF-C02。这份衔接指南不是独立的认证路线，也不是 CLF-C02 备考计划。

| 基础知识 | AIF-C01 需要掌握的内容 |
| --- | --- |
| 区域与可用区 | 区域是一个地理范围，包含多个相互隔离的可用区。选择区域前，检查服务和模型是否可用，并核实适用的地域要求。 |
| 存储、计算与托管服务 | S3 存储已获批准的源文档等对象，EC2 提供虚拟机，Lambda 响应事件运行代码。Bedrock 托管对受支持基础模型的访问，SageMaker AI 支持自定义机器学习工作流。 |
| 身份与访问 | IAM 策略指定允许的操作和资源。优先选择范围恰当的角色和临时凭证，不要共享长期密钥。 |
| 责任共担 | AWS 保护底层云基础设施。客户仍对自己配置的部分及数据和身份管理方式负责；具体分工因服务而异。 |
| 计费与清理 | 根据实际场景确定计费单位，再计入配套的存储、检索、遥测和网络费用。AWS Budgets 告警有助于发现变化，但不能为所有费用强制封顶。 |

## 自测

内部助手需要使用现行员工手册的部分章节。获批文档可以存在哪里？哪种策略能让服务角色只有权读取这些文档？如果模型端点由平台托管，谁仍需决定文档能否进入 prompt？停止请求后还有哪些费用会继续产生？回答时应分清对象存储、授权、团队的数据使用决策，以及保留对象或已配置索引等持续费用。

如果还有陌生概念，可以学习 AWS 向新手推荐的 Cloud Practitioner Essentials 或 Technical Essentials。参阅 [CLF-C02 指南](https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html)和[云从业者官方页面](https://aws.amazon.com/certification/certified-cloud-practitioner/)。然后回到 [AIF-C01 考试入门](lessons/40-exam-orientation/docs/zh.md)，把[服务术语表](SERVICE_GLOSSARY.md)放在手边。

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。
