# 多模态数据接入与结构化 agent 输入

> 把 Cloud Storage 中的视频、音频、图片和 PDF 转换成预算可控、结构合规且有出处的 agent 输入。

**类型：** 动手构建
**语言：** Python
**前置要求：** [会话、Memory Bank 与上下文管理](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F27-state-and-sessions)
**预计时间：** ~120 分钟

## 学习目标

- 设计从 Cloud Storage 向 Gemini 和 agent 工作流导入视频、音频、图片和多页 PDF 的流程
- 通过抽帧、分块和 token 预算控制大文件的成本与延迟
- 用严格的 JSON Schema 验证从非结构化媒体提取的结果，并在失败时安全恢复
- 给每条事实附上 URI 和时间范围或页码等来源坐标
- 检查多模态处理规格中的 URI、预算上限、出处字段和修复重试次数

## 问题背景

保险理赔 agent 允许查勘员上传 45 分钟的行车记录仪视频、120 页的维修 PDF 和高清损伤照片。原型直接把完整文件转为 base64 塞进 prompt，超出请求大小限制。损失总额只是一段未经核验的文字，页码和时间戳也丢了，审计员无从确认 14,200 美元的估价出自哪里。

生产环境里，**媒体保存在 Cloud Storage，调用时只传 URI**。用代码限制帧数和页数，提取的 **JSON 必须符合结构定义并附来源坐标**。

## 核心概念

### 从 Cloud Storage 导入多模态数据

Professional Agentic Architect 考试指南第 1.2 和 3.1 节强调，如何从 **Cloud Storage** 向 Gemini 和 agent 工作流**导入并处理非结构化多模态数据**，包括视频、音频、图片和 PDF：

```mermaid
flowchart LR
    GCS["Cloud Storage URI<br/>（gs://claims-media/...）"] --> B["预算与预检<br/>（MIME、大小、帧率或页数）"]
    B --> G["Gemini 多模态处理<br/>（结构化输出约束）"]
    G --> V["校验结构<br/>并核对来源"]
    V -->|有效| A["下游 agent<br/>（JSON 和引用）"]
    V -->|无效，最多重试两次| G
    V -->|次数耗尽| E["转人工审核"]
```

设计时注意以下几点：

1. **用 Cloud Storage URI（`gs://...`）代替内嵌的 base64 大文件**：避免触发网关请求大小限制，缩小会话日志，同时由 Cloud IAM 控制对象访问。
2. **调用模型前先控制媒体处理成本**：
   - **视频**：常规检查可以每秒抽一帧，只在标记为可疑的片段提高帧率，同时限制单段时长。
   - **PDF**：大型文档按页码范围拆分，先用低成本流程筛选，再深入提取相关页。
   - **音频**：限制单段时长，保留精确到毫秒的起止时间戳。
3. **结构化输出和防御性校验**：指定严格的 JSON Schema（`response_schema`），用 Python 代码检查解析结果。把具体错误反馈给模型，最多修复一两次，仍不通过就转人工。
4. **强制保留来源坐标**：每条事实都要有 `source_uri`，再按媒体类型附上具体位置。PDF 用 `page_number`，视频和音频用 `timestamp_range_sec`，图片用 `bounding_box` 或 `image_id`。

## 交互实验

```figure
google-28-multimodal-pipeline
```

逐步查看上方的多模态流程，观察 URI 传递、预算限制、结构校验和来源检查如何保护下游 agent。

## 实践实验

为保险理赔设计一套多模态导入规格，处理 Cloud Storage 中的行车记录仪视频、查勘照片、通话录音和维修 PDF。限定处理预算，严格要求输出结构和来源定位字段。

## 交付产物

[`outputs/multimodal-pipeline-spec.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/28-multimodal-and-structured-agent-inputs/outputs/multimodal-pipeline-spec.json) 给出了各类媒体的处理上限、Cloud Storage URI 规则、JSON 输出契约、来源定位要求和结构修复重试上限。

## 验证

运行多模态规格校验器与单元测试：

```bash
cd certifications/google/lessons/28-multimodal-and-structured-agent-inputs
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

把 `transport` 从 `gcs_uri` 改为 `inline_base64`，或者删除来源定位字段，确认校验器拒绝该配置。

## 综合项目关联

第 38 课通过 Cloud Storage URI 读入故障截图和 PDF 操作手册。在推荐操作之前，先对提取结果执行严格的结构校验。

## 考试决策思路

- 向 Gemini 提交大视频、音频、图片和 PDF 时，用 **Cloud Storage URI（`gs://`）**，不要内嵌 base64 字符串。
- 调用模型前，通过**视频抽帧、音频分段、按页拆分文档**控制多模态 token 成本。
- Gemini 的**结构化输出约束**要配合代码后验检查、有限次数修复和持续失败后的人工处理。
- 要求**按媒体类型定位来源**，让审计员和下游 agent 能按页码、时间范围或图像区域核实结论。

## 常见误区

### 把大型媒体转成 base64 写进会话

内嵌 base64 会让请求迅速膨胀，触发大小限制，还会占据后续每一轮的上下文。

### 只看输出结构，不做后验检查

即使用了 `response_schema`，发票明细之和是否等于总额、时间范围是否合理等业务约束仍要由代码检查。

### 遗漏来源坐标

只提取索赔金额，没记下 PDF 页码或视频时间戳，人工审核就得从头翻完整份材料。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Cloud Storage URI | 文件链接 | 传给 Gemini 的 `gs://bucket/object` 引用，媒体仍保存在受 IAM 保护的对象存储里 |
| Provenance Locator | 引用位置 | 用 `page_number`、`timestamp_range_sec` 或 `image_id` 等坐标把事实与原始媒体对应起来 |
| Structured Output | JSON 模式 | 让模型按指定结构生成内容，下游使用前再由代码验证 |
| Frame Sampling | 限制视频帧率 | 控制每秒处理的帧数和片段长度，限制多模态 token 费用与延迟 |
| Defensive Recovery | 结构错误重试 | 把校验错误反馈给模型，最多修复一两次，失败再转人工 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 1.2、3.1 节）
- [Cloud Storage 文档](https://cloud.google.com/storage/docs)
- 选读：`certifications/claude/lessons/09-structured-output-and-defensive-parsing`
