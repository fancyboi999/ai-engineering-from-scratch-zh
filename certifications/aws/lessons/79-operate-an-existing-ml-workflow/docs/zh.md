# 综合项目：发布和运维已有的机器学习与 AI 工作流

> 零件仓库交给你一套待实施和运维的设计：将带版本的扫描事件存入 S3，训练模型分派检查工作，并给获授权员工提供基于 Bedrock 的操作手册助手。

**类型：** 构建
**语言：** Python
**前置要求：** [第 60 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F60-data-quality-leakage-and-bias)、[第 66 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F66-human-and-rag-evaluation)、[第 72 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F72-release-gates-for-ml-and-ai)、[第 73 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F73-drift-alerts-and-response)、[第 75 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F75-endpoint-scaling-and-training-cost)、[第 76 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F76-agent-token-and-vector-cost)、[第 78 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F78-guardrails-scans-and-audit-evidence)
**预计时间：** 约 45 分钟

## 学习目标

- 串联 MLA-C02 四个领域的验收要求。
- 区分推荐的 AWS 设计与看似合理的备选方案。
- 用本地模型预测恰好达到验收边界时的结果。
- 交付一份决策记录，写明依据以及什么情况会触发核验。

## 问题背景

零件仓库交给你一套待实施和运维的设计：将带版本的扫描事件存入 S3，训练模型分派检查工作，并给获授权员工提供基于 Bedrock 的操作手册助手。助手可以查阅获批笔记，但不能更新工单。你负责提供候选版本的发布证据并记录回滚路径，不是重新设计整个仓库。

## 核心概念

整理一份包含输入和决策负责人的就绪材料。按案件分组数据，核验来源、划分边界、特征一致性及获批的手册修订版。记录候选和基线在同一群体上的评测结果。对助手分别判断检索是否成功、能否依据证据正确完成任务，以及没有获批证据时能否安全处理。保存复现发布所需的模型、转换、prompt、工具契约和索引的不可变版本。

沿用给出的设计，不要随意添加服务。按检查任务的响应契约选择 SageMaker 推理方式，设计带可衡量准入条件的渐进式发布。先刷新并验证知识库，再将候选标为就绪。把查询连接器的权限限制为只读，在模型外强制执行。检查运行日志不会泄漏密钥或原始 prompt，记录运维人员可以借助哪些证据复现故障。

明确事故处理办法。如果路由模型的错误增加，就按版本比较金丝雀与现网模型；如果助手引用了过期文本，先分别排查索引和检索，再考虑改变模型行为。回滚时恢复兼容的版本清单。列出明确的发布阻断条件，避免质量平均分达标掩盖授权缺失或未经核实的来源同步。可靠的材料会分清实测结果、仍需线上检验的假设和需要独立审批的决定。

## 常见坑

证据不全时，不要声称没有问题并推进发布。演练不会授予 AWS 访问权限，也不能证明线上容量达标。综合项目中若缺少审批、授权或回滚证据，应留下失败原因并停止，不要改动原先约定的阈值。

## 交互实验

```figure
aws-mla-79-operate-an-existing-ml-workflow
```

调整**未通过的必选检查数**，观察**待通过的发布检查数**。图中的评审上限 0 仅用于演示，不代表服务配额、定价承诺或推荐的生产默认值。动手拖动滑块前，先写下调大输入对当前设计是有利还是不利。然后依次检查初始值和两端的取值。如果移动滑块一直没有改变判断结果，先换个输入再试，不要急着认定这条上限无关紧要。

## 实践实验

在本课的 `code/` 目录下运行：

```bash
python3 main.py
```

程序用一份合成的就绪材料检查八项发布条件，打印出尚未通过的检查名称。先运行全部通过的原始样例。然后把 JSON 复制到自己的目录，将已建索引的操作手册改成旧版本，给工具允许的操作增加一项写入，再从回滚清单中删掉之前的索引版本。把副本路径传给 `main.py`。重新运行验证程序前，先预测哪三项检查会卡住，再把结果与图中有三项未通过的状态对照。接着修复其中一项，保持原有阈值不变，确认另外两项仍能阻止晋级。本地检查只评估证据中的值，不检查 AWS 资源。

### 决策 1：助手引用已停用的操作手册版本，回答却正确。发布检查怎么办？

设计要求使用已获批的当前证据。来自过时来源的文字，即使内容看似正确，也不满足这项限制。

### 决策 2：什么能落实综合项目的工具只读边界？

在生产权限边界实施控制，并测试禁止的操作。prompt 和不完整的遥测都不能约束实际生效的权限。

### 决策 3：一套兼容的修订版发布后，金丝雀质量下降。该恢复到什么状态？

恢复相互依赖的各组件已知兼容的版本，不要只恢复一项可能与现有资源冲突的独立产物。

## 交付产物

把[就绪材料](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/79-operate-an-existing-ml-workflow/outputs/readiness-packet.json)和[决策卡](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/79-operate-an-existing-ml-workflow/outputs/decision-card.md)复制到自己的学习目录。附上各项检查结果，说明在线上启动金丝雀发布前还需要哪些证据，并针对三种故障分别提出回滚建议。给每项未通过的检查指定负责人，注明要复核的具体证据版本。保留原样例，以便复现初始的通过状态。不要放入账号 ID、密钥、客户数据或私有 prompt。

## 验证

```bash
python3 -m unittest discover -s tests -v
```

用自己的预测和验证程序的输出核对决策卡。检查范围包括来源过时、写权限开放以及回滚状态不完整。在自己的材料中测试召回率恰为 0.90、有据可依的回答占比恰为 0.95 的情况。等于阈值就能通过样例中的质量检查，但这些阈值不是 AWS 的建议。即使全部检查通过，也只是 `ready for review`（可以送审），不代表 `deployed`（已部署）或 `approved`（已批准）。真正的评审者还要质疑测试覆盖是否充分，查看线上证据，确认用预定凭证确实可以执行回滚。

## 综合项目关联

把前四个领域的证据汇成一份建议：数据和转换的完整性、模型与检索的独立评测、可控且可逆的发布，以及遵循最小权限的运维。只要有一项必选检查缺少可信证据，就保持“需要复核”的判断，把问题交给负责人处理，不要放宽条件。

## 延伸阅读

- [AWS MLA-C02 考试指南](https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html)
- [AWS 技术文档](https://docs.aws.amazon.com/sagemaker/latest/dg/model-registry.html)
