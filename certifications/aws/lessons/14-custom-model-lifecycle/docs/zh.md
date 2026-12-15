# 管理定制模型的生命周期

> 只有 prompt 和检索都无法弥补差距时，才考虑定制模型。从第一天起就规划好如何回滚和退役。

**类型：** 构建
**语言：** Python
**前置要求：** [07](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F07-model-selection)、[12](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F12-dynamic-model-routing-and-switching)
**预计时间：** 约 55 分钟

## 学习目标

- 判断何时值得放弃单靠 prompt 和检索的方案，转而微调
- 解释 LoRA 与适配器为何能降低多个领域变体的推理成本
- 用 SageMaker Model Registry 管理定制模型版本和血缘
- 设计带评测门槛和回滚机制的自动部署流水线
- 在基座模型停止服务前安排退役与替换

## 核心概念

技能 1.2.4 涵盖定制模型的部署与生命周期管理，包括为领域微调模型使用 SageMaker AI 端点、低秩适配（LoRA）和适配器等参数高效技术、通过 SageMaker Model Registry 管理版本，以及自动化流水线、回滚和退役。指南将模型训练本身排除在外，因此考试关注围绕定制模型做出的决策，不考训练中的数学推导。

## 先论证定制的必要性

定制意味着多一份要治理的训练集、一份要保护的产物、一个要付费的端点或一笔预置容量费用，还要管理整个生命周期。选择它之前，用固定评测集证明更便宜的做法都没解决问题，比如改进 prompt 并增加示例、用检索补足缺失事实，或换一个更大的通用模型。如果光靠提示很难维持统一风格、格式或领域用语，微调最有帮助。要让事实保持更新，则应靠检索。

Amazon Bedrock 支持对部分模型微调、继续预训练或蒸馏，也可以导入在其他地方训练的权重。定制后的 Bedrock 模型可以通过预置吞吐量提供服务，部分模型也支持按需部署定制模型。使用 SageMaker AI 则要自己给端点选规格、做伸缩，可控程度最高，运维工作也最多。

### 参数高效适配

LoRA 冻结基座权重，只为选定的层训练小型低秩矩阵。一个适配器文件通常只有几 MB 到几百 MB，因此内存里保留一份基座模型，就能按领域或租户挂载不同的适配器。借助 SageMaker AI 推理组件和多适配器服务，一个端点可托管多个适配器。与运行十份完整微调模型相比，这样提供十个领域变体的成本更低。

### 跟踪版本和血缘

在 SageMaker Model Registry 的模型包组内，把每个候选注册为一个模型包版本。记录血缘信息：基座模型及版本、适配器在 Amazon S3 的位置与哈希、训练集版本及审批、超参数和评测报告。评测通过并获得负责人批准前，审批状态设为 `PendingManualApproval`。仅在存储桶中放一个未注册模型，并不能作为可以部署的证据。

## 自动化部署和回滚

用 SageMaker Pipelines 或 CodePipeline 等部署流水线，每次执行相同的步骤：取出已获批版本，部署到预发布端点，运行回归评测集，与当前生产版本比较。只有质量退化不超出规定容差、延迟也在预算内，才能晋级。生产发布用金丝雀或线性方式逐步切换流量，配置 CloudWatch 告警监控错误率、延迟和一项线上质量信号。告警触发时，流量自动回到上一版。这要求保留能部署的旧版本，晋级时删掉它就等于取消了回滚能力。

### 退役与替换

基座模型会公布生命周期。一旦标记为旧版，所有依赖它的适配器都需要替换计划：在后继模型上重训，重新评测，在服务结束前完成迁移。把退役日期写进注册表元数据，提前足够长的时间告警。无人调用的适配器也应退役，否则仍需承担数据治理责任。

## 常见坑

- 用微调注入每周变化的事实，其实检索效果更好、成本更低。
- 训练数据从未经过个人信息审查，就批准模型晋级。
- 部署流水线没有与基线比较，导致构建全绿却上线了退化版本。

## 交互实验

```figure
aws-14-custom-model-lifecycle
```

“选择定制方式”交互图可以切换场景。依次选择“需求”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

在参考记录中为新的法律领域添加第二个适配器，给它单独的数据集版本和评测。将其评测分数降到生产基线以下，确认检查程序阻止晋级。最后将基座模型的退役日期改为下个月，判断迁移计划必须包含哪些内容。

## 交付产物

从 [`outputs/model-lifecycle.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/14-custom-model-lifecycle/outputs/model-lifecycle.json) 开始。其中记录了定制理由、注册表血缘、评测门槛、发布与退役计划。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/14-custom-model-lifecycle
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会强制检查定制理由、血缘、准入、回滚与退役字段。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)通过 Bedrock 使用基座模型。如果你想添加适配器，先让它的记录通过本课的检查，再放入证据包。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [SageMaker Model Registry](https://docs.aws.amazon.com/sagemaker/latest/dg/model-registry.html)
- [在 Amazon Bedrock 中定制模型](https://docs.aws.amazon.com/bedrock/latest/userguide/custom-models.html)
- [Amazon Bedrock 模型生命周期](https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
