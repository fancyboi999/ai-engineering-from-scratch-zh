# 选择低代码模型和 AI API

> 从能完成任务的最简单托管方案开始。

**类型：** 动手构建
**语言：** Python
**前置要求：** [规划生产级机器学习项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F80-ml-lifecycle-and-exam-orientation&track=google-pmle)
**预计时间：** ~55 分钟

## 学习目标

- 在 BigQuery ML、Agent Platform AutoML 和专用 API 之间选择
- 区分预测、抽取和生成
- 先评估基础模型，再考虑调优
- 选择 Gemini 模型时考虑时延和使用量

## 核心概念

一家零售商在 BigQuery 中存有销售表格，手头还有供应商发票扫描件，同时希望把表格转换成供商户阅读的文字。这其实是三种不同的任务。BigQuery ML 让团队用熟悉的 SQL 在数据仓库附近准备特征，训练分类、回归、聚类和预测等模型。做预测时应留出一段时间来评估，不能随机拆分各行。有标签却没有训练代码的表格项目还可以考虑 Agent Platform AutoML，先核对数据格式和支持的目标。专用 API 能免去维护通用模型的工作：Document AI 处理文档抽取，Vision 处理合适的图像分析任务，Translation 负责翻译。

对生成任务，要按模态、访问方式、服务模式、数据政策和实测回答质量比较 Model Garden 里的候选模型。Gemini 可以根据检索到的表格生成叙述，Imagen 和 Veo 分别面向图像和视频生成。调整 prompt 设计、输出模式、回答依据，再配合较小的模型，往往不微调也能解决问题。改权重之前，先隔离因事实缺失或过时导致的错误。用精选样例调优更适合稳定格式和任务行为，不适用于每天都变的事实。指南提到通过 BigQuery 调优 Gemini，哪些模型和区域受支持要查官方 SQL 文档，不能假定所有仓库作业都能调优任意模型。

用一组代表性样本记录每次请求的有效结果数、端到端尾部时延和每个有效结果的成本，量化方案之间的取舍。把短请求路由到小模型，只有质量达标且不会导致昂贵重试时才省钱。也要保留不用模型的基线：受到监管、必须与账本精确吻合的数字，可能更适合用确定性报表。测试抽取时要用有代表性的扫描文档，包括光线不佳和多语言字段，不能只挑干净样例。预设好的 API 响应无法证明每个供应商的表单都受支持，也不能证明结果能安全导入。

### 复核决策和证据

比较就地处理与导出后处理的工作流时，要把治理一并纳入。跟踪所需读取权限、后续采集、产物保存位置，以及预测结果怎样回到业务流程。每小时昂贵地全表扫描一次的 SQL 方案，即使不用管服务器，也可能在成本比较中落败。按真实计划执行频率测量开销。还要问清业务要逐行输出、汇总预测，还是带置信度和来源位置的抽取文本。适合一种契约的托管产品，不一定适合另一种。

选型工具只做第一轮分诊，并不是产品兼容性矩阵。它会把托管服务不支持的目标交给进一步审核，因为不是每种 BigQuery ML 接受的任务类型都有对应的 AutoML 工作流。经常需要自定义标签或损失函数，也会改变托管方案的经济性。记录停止考虑某个选项的原因，以及哪些新要求会让你重新考虑它。

## 交互实验

```figure
google-81-low-code
```

用阶段滑块从**任务**依次走到**测量**。在**数据**阶段，列出输入证据，并说明什么情况会阻止你继续。把答案与最后一个阶段比较。只检查输入的步骤，不能单独批准生产变更。

## 实践实验

按输出类型和数据位置给请求样例分类。把仓库预测请求改为使用带标签的导出数据，再删掉标签。记录为什么选型器先从 SQL 转向托管训练，最后改为要求收集数据。

如果经常需要重试，比较成功处理一份文档的成本与每次 API 请求的价格。解释为什么单次请求价格低并不足以决定选型。

先运行参考场景。保存两个变体：一个保持原决策不变，另一个改变决策。每个变体都要在执行前写下预期结果和理由。若输出不符，检查是样例中的哪个字段左右了决策。不要为了让测试通过就改掉预期。

## 交付产物

以 [low-code.json](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/81-low-code-model-and-api-selection/outputs/low-code.json) 为参考，复制一份来做练习，不改动原件。把预期结果和理由保存在自己的产物旁边，方便审核人区分实测事实和简化假设。

## 验证

在仓库根目录下执行：

```bash
python3 certifications/google/lessons/81-low-code-model-and-api-selection/code/main.py
python3 -m unittest discover -s certifications/google/lessons/81-low-code-model-and-api-selection/code/tests -v
```

要运行自己的场景，将相应的 JSON 文件作为脚本的第一个参数。命令以 JSON 输出决策依据。它只使用本地样例和 Python 标准库，不签名请求，不发送数据，也无法验证任何线上 Google Cloud 服务或权限。

## 综合项目关联

将拟采用的基线和已经排除的备选方案写入发布决策。[继续学习发布综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F87-ml-release-capstone&track=google-pmle)。

## 官方资料

- [Google Cloud Professional Machine Learning Engineer 考试指南（2026 年 6 月 1 日）](https://services.google.com/fh/files/misc/professional_machine_learning_engineer_exam_guide_english_new.pdf)
- [Google Cloud product or certification 文档](https://cloud.google.com/bigquery/docs/bqml-introduction)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
