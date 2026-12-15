# 验证并准备基础模型的输入数据

> 模型救不了糟糕的输入。数据进入 prompt 前先衡量质量，不合格的记录要隔离。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[11](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F11-genai-solution-design)
**预计时间：** 约 55 分钟

## 学习目标

- 为基础模型的输入数据制定完整性、有效性和时效性规则
- 在 AWS Glue Data Quality、SageMaker Data Wrangler 和 Lambda 检查之间选择
- 将文本、图片、音频和表格送到适当的处理步骤
- 将输入整理成 Converse API 的消息和对话轮次
- 发布质量指标，隔离失败记录并注明原因

## 核心概念

任务 1.3 涵盖基础模型输入所需的数据验证和处理流水线。生成式应用的输出受输入限制。被截断的合同、没有转写的录音、列错位的表格，都可能让系统一本正经地胡说。验证流水线按照明确规则检查输入，放行干净的记录，将失败记录送去隔离并附上原因，再发布指标，方便及时发现数据源质量下降。

## 按数据形态选择验证工具

AWS Glue Data Quality 对数据目录中的表或 Glue 作业中的数据帧执行以数据质量定义语言（DQDL）编写的规则。例如 `Completeness "claim_id" > 0.99` 或 `ColumnValues "currency" in ["EUR","USD"]`。检查会产生分数和逐条规则的结果，可以发到 CloudWatch，并在作业中据此处理。适合为检索或 prompt 提供数据的批量表格来源。

SageMaker Data Wrangler 是交互式的数据探索与转换工具，内置数据质量和洞察报告。适合分析师一次性整理评测集之类的数据，也能把处理流程导出为作业。

事件驱动的流水线若要逐请求或逐文档检查，可用自定义 Lambda 函数。例如，S3 上传触发 Lambda，在文档进入知识库数据源前检查文件类型、大小、页数、编码和必填字段。将通过率和失败原因作为自定义指标发到 CloudWatch，来源开始发送问题文件时就能告警。

## 分别处理各个模态

| 输入 | 处理 | 交给基础模型的输出 |
|---|---|---|
| 文本文档 | 统一编码，清理重复套话，用 Amazon Comprehend 提取实体 | 带元数据的干净文本 |
| 扫描版 PDF 和图片 | 用 Amazon Bedrock Data Automation 或多模态模型提取信息 | 文本、字段或图片内容块 |
| 音频 | 用 Amazon Transcribe 转写，可加说话人标签 | 转写文本 |
| 表格 | 验证字段结构，转为紧凑的 Markdown 或 JSON | 符合 token 预算的文本块 |

Bedrock 多模态模型能通过 Converse API 接收图片和文档内容块，不必每次都单独提取。重新处理一整年的转写记录等大型批量转换任务，应交给 SageMaker Processing 或 Glue 作业，而非 Lambda。

### 整理模型输入格式

Converse API 要求提供 `messages` 列表，角色按 `user` 和 `assistant` 交替出现。每条消息都有一个 `content` 列表，其中可放 `text`、`image` 或 `document` 等内容块。还可提供 `system` 列表。对话应用最好按这种结构保存各轮消息，例如以会话为键存在 DynamoDB 中，回放历史时就不必重新格式化。SageMaker 端点接收的是推理容器所要求的 JSON，应将结构定义与端点一并记录。

### 提高输入质量

规范化能提升一致性：统一日期格式、展开缩写、移除重复段落、标注实体。Amazon Comprehend 能提取实体和检测语言；主调用前，也可以先用一个小型 Bedrock 模型把凌乱的文本整理成清晰的结构化内容。为方便审计，清理后的版本和原文应一起保存。

## 常见坑

- 只验证文件是否存在，结果让空文档或残缺文档进入索引。
- 悄悄丢掉不合格记录，而不是写明原因后隔离。
- 给读不了音频的文本模型发送音频文件引用。

## 交互实验

```figure
aws-15-data-validation-and-multimodal-inputs
```

“输入验证关卡”交互图可以切换场景。依次选择“新到的记录”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

自己在参考文件中增加三条记录：一条合规的音频记录、一张大小超限的图片和一张缺少必填列的表格。逐条预测检查结果，运行程序后进行对照。

## 交付产物

从 [`outputs/input-pipeline.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/15-data-validation-and-multimodal-inputs/outputs/input-pipeline.json) 开始。其中包含验证规则、各模态的路由、隔离位置、指标和示例记录。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/15-data-validation-and-multimodal-inputs
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证流水线，并打印对每条示例记录的判断。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 需要为工具摄取文档。按本课的流水线处理它们，并保留隔离报告作为证据。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [AWS Glue Data Quality](https://docs.aws.amazon.com/glue/latest/dg/glue-data-quality.html)
- [Converse API 消息格式](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference-call.html)
- [Amazon Bedrock Data Automation](https://docs.aws.amazon.com/bedrock/latest/userguide/bda.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
