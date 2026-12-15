# 准备机器学习数据并追踪实验

> 让训练快照和模型对比都能复现。

**类型：** 动手构建
**语言：** Python
**前置要求：** [选择低代码模型和 AI API](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F81-low-code-model-and-api-selection&track=google-pmle)
**预计时间：** ~55 分钟

## 学习目标

- 根据规模和数据形态选择预处理引擎
- 构造符合预测时点的特征
- 管理笔记本和敏感数据
- 追踪实验、指标和数据血缘

## 核心概念

一个车队维护模型要在预约工单刚创建时，预测这次上门保养会不会迟到。事后可以用实际是否迟到作为目标，但预约时根本没有结单备注，不能把它当输入。对每一行标签，应使用截至预测时已经知道的最后一个特征值，而不是今天查询源表时看到的最新值。在这里，事件发生时间和数据可用时间同样重要：即使修正的是旧记录，在更正数据真正到达之前也不能使用它。按时间切分数据。如果近似重复的记录或同一对象反复出现，会让评估偏离预期的泛化场景，还需要隔离分组。拟合模型前，先检查输入类型、缺失值、数值范围、单位和样本群体是否发生变化。

如果数据就在仓库中，关系型转换可以就近用 BigQuery SQL 完成。需要用 Beam 处理数据或按事件时间处理流时选 Dataflow；有现成的 Spark 转换逻辑，数据量也值得分布式执行时选 Spark；探索小批切片时，直接在内存中运行 Python 即可。必要时将大型图像或文本对象单独存放，通过受管清单来引用。Agent Platform Feature Store 能为线上服务一致地提供特征，却不会自动保证历史关联只使用该时点已经可得的数据。明确特征的新鲜度要求和空值处理规则，再用同一批输入样例测量线上与离线结果的一致性。

需要受管的交互式原型环境时，可用 Workbench 或 Colab Enterprise。给协作者的身份只授予必要的权限，不要在笔记本里放生产凭据。对个人身份信息（PII）做脱敏或剔除，不要复制到共享输出中。将依赖笔记本运行状态的步骤改写为可重复运行的代码，并为运行环境指定版本。在 Agent Platform Experiments 中记录数据集快照、切分方式、源代码版本、参数和产物位置；用 ML Metadata 追踪产物与执行之间的关系。对预测模型，比较适合业务的性能指标及各切片表现；对生成结果，用人工审核过的样例校准担任裁判的 LLM，固定评分准则，并考虑裁判自身的波动和偏差。即使总分看上去更高，实验没有记录确切的评估切片，也不能说明比较公平。

### 复核决策和证据

怀疑某个特征有问题时，要对照三个视角：预约时已经存在什么，哪些数据后来才进入仓库，预测当时又能从线上特征库查到什么。从一个对象入手，手动追踪它的每条记录。生产数据集中如果出现相同时间戳，必须用稳定的来源字段来决定先后；这里的样例假定只有一个对象，而且事件时间与可用时间的组合各不相同。如果没有匹配的历史值，应明确标为无匹配，不能悄悄拿当前值补上。这样替换既可能泄漏未来信息，又可能改变输入样本的构成。

写一份复现记录，让另一名工程师无需联系原作者也能重新运行实验。把确切的源代码版本、运行环境和模型产物分开列出。说明哪些样例参与评分、分数如何计算，以及到哪里查找当时实际生效的特征定义。能查看血缘记录，不等于能查看原始样本。先共享运行元数据，若调查确实需要原始数据，再单独授予数据源的访问权限。

## 交互实验

```figure
google-82-data-lineage
```

用阶段滑块从**采集**依次走到**记录**。在**关联**阶段，列出输入证据，并说明什么情况会阻止你继续。把答案与最后一个阶段比较。只检查输入的步骤，不能单独批准生产变更。

## 实践实验

按可用时间查看候选特征，从当时确实可得的记录中选出事件时间最近的一条，再记录运行标识符。添加一条在预测结束后才收到的更正，确认它会被忽略。

假设每夜在仓库执行的关联操作改成了低延迟的流式处理。说明存储或处理方案中的哪些选择需要改变，又有哪些特征定义必须保持不变。

先运行参考场景。保存两个变体：一个保持原决策不变，另一个改变决策。每个变体都要在执行前写下预期结果和理由。若输出不符，检查是样例中的哪个字段左右了决策。不要为了让测试通过就改掉预期。

## 交付产物

以 [data-lineage.json](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/82-data-features-and-experiments/outputs/data-lineage.json) 为参考，复制一份来做练习，不改动原件。把预期结果和理由保存在自己的产物旁边，方便审核人区分实测事实和简化假设。

## 验证

在仓库根目录下执行：

```bash
python3 certifications/google/lessons/82-data-features-and-experiments/code/main.py
python3 -m unittest discover -s certifications/google/lessons/82-data-features-and-experiments/code/tests -v
```

要运行自己的场景，将相应的 JSON 文件作为脚本的第一个参数。命令以 JSON 输出决策依据。它只使用本地样例和 Python 标准库，不签名请求，不发送数据，也无法验证任何线上 Google Cloud 服务或权限。

## 综合项目关联

在综合项目中提交时间截点、特征值和血缘字段作为证据。[继续学习发布综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F87-ml-release-capstone&track=google-pmle)。

## 官方资料

- [Google Cloud Professional Machine Learning Engineer 考试指南（2026 年 6 月 1 日）](https://services.google.com/fh/files/misc/professional_machine_learning_engineer_exam_guide_english_new.pdf)
- [Google Cloud product or certification 文档](https://cloud.google.com/vertex-ai/docs/experiments/intro-vertex-ai-experiments)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
