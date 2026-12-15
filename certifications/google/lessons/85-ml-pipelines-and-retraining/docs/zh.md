# 编排机器学习流水线和再训练

> 自动生成候选模型，同时避免自动发布不合格的版本。

**类型：** 动手构建
**语言：** Python
**前置要求：** [提供模型服务、扩缩容与回滚](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F84-inference-scaling-and-rollout&track=google-pmle)
**预计时间：** ~55 分钟

## 学习目标

- 明确定义组件的输入与输出
- 校验数据模式和预处理的一致性
- 选择编排器并界定重试边界
- 区分持续集成、持续交付和持续训练

## 核心概念

一家订阅服务公司每收到足够多的新标签，就重新训练用户流失预测模型。一条可重复运行的流水线应当依次摄取快照、验证数据模式和覆盖率、转换数据、训练、评估、注册模型，并且只有做出发布决定后才能部署。每个组件的职责都应有明确边界，输入和输出的产物也要写清楚。要运行托管的机器学习有向无环图（DAG），可以考虑 Agent Platform Pipelines；如果其余数据工作流已经在 Managed Service for Apache Airflow 上运行，可以用它做范围更广的编排；工作流内部如果需要分布式计算，还可以考虑 Ray。使用托管编排服务，并不保证组件逻辑正确，更不代表应该允许它访问所有产物。

重试不能导致重复发布模型，也不能让同一次流量切换执行两遍。为确定性任务生成标识键时，要使用稳定的版本信息，包括输入快照、代码或容器、参数和任务契约。只有这些键涵盖全部重要依赖时，才能复用缓存；暗中选择最新数据就会破坏这项约定。迁移流量这类有外部副作用的操作要单独处理，设计成幂等操作，并记录当前部署的是哪个版本。只用训练数据拟合转换逻辑，随后在验证和服务阶段复用同一份转换产物。部署前在两条路径上重放样例，找出计量单位、缺失值或类别处理上的差异。

持续集成检查代码和构建产物；持续训练在收到获准的触发信号后生成新的候选模型；持续交付则在通过各道检查后准备或发布产物。Cloud Build 可以执行集成检查并构建锁定版本的镜像，但流水线仍需验证数据并设置发布条件。触发器可以根据标签数量、数据更新、漂移情况或业务节奏设置。漂移告警可以启动是否需要再训练的评估，却不应直接替换生产版本。要求相关切片上的指标有所改善或至少不劣于基线、数据健康状况达标、必要时由负责人审核，并且回滚已通过测试。回填和重试要保留当时发布了哪个模型的证据，不能覆盖历史。

### 复核决策和证据

画流水线时，让每条边表示一个必需的产物，而不是按事件发生的先后顺序一一连线。如果评估任务接收数据集引用和模型引用，那么两者都要就绪，评估才能开始。凡是可以安全并行执行的地方，就让 DAG 自由调度。涉及生产环境的操作应设置独立的发布步骤；测试一次转换和更新线上流量需要不同的授权。运维人员应能单独重试某项任务，而不是寄希望于之前的副作用碰巧还没有发生。

这里的运行键标识样例中锁定的训练输入，不是部署用的 token。如果增加了可配置的特征模式或容器，要把它不可变的标识也算入键中，不能依赖会变化的默认值。审批和各道检查的结论要单独记录，因为针对同一次训练，两轮审核可能做出不同决定。与一条只写着“作业成功”的日志相比，能追溯当时依据的完整证据更有价值。

## 交互实验

```figure
google-85-pipeline
```

用阶段滑块从**验证**依次走到**晋级**。在**训练**阶段，列出输入证据，并说明什么情况会阻止你继续。把答案与最后一个阶段比较。只检查输入的步骤，不能单独批准生产变更。

## 实践实验

分别改变数据模式校验结果、快照 ID 和新增标签数量。观察哪些变更会改变可复现的运行键，哪些只会改变是否训练或发布的决策。

展示两个独立的流水线运行如何复用确定性产物，又绝不会重复修改流量。对比两种情况：对有效快照重新训练，以及发布一个在标签尚未成熟时就训练好的版本。

先运行参考场景。保存两个变体：一个保持原决策不变，另一个改变决策。每个变体都要在执行前写下预期结果和理由。若输出不符，检查是样例中的哪个字段左右了决策。不要为了让测试通过就改掉预期。

## 交付产物

以 [pipeline.json](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/85-ml-pipelines-and-retraining/outputs/pipeline.json) 为参考，复制一份来做练习，不改动原件。把预期结果和理由保存在自己的产物旁边，方便审核人区分实测事实和简化假设。

## 验证

在仓库根目录下执行：

```bash
python3 certifications/google/lessons/85-ml-pipelines-and-retraining/code/main.py
python3 -m unittest discover -s certifications/google/lessons/85-ml-pipelines-and-retraining/code/tests -v
```

要运行自己的场景，将相应的 JSON 文件作为脚本的第一个参数。命令以 JSON 输出决策依据。它只使用本地样例和 Python 标准库，不签名请求，不发送数据，也无法验证任何线上 Google Cloud 服务或权限。

## 综合项目关联

为综合项目提交流水线运行键、校验结果和各项发布检查的证据。[继续学习发布综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F87-ml-release-capstone&track=google-pmle)。

## 官方资料

- [Google Cloud Professional Machine Learning Engineer 考试指南（2026 年 6 月 1 日）](https://services.google.com/fh/files/misc/professional_machine_learning_engineer_exam_guide_english_new.pdf)
- [Google Cloud product or certification 文档](https://cloud.google.com/vertex-ai/docs/pipelines/introduction)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
