# Model Armor、prompt 注入防护与数据边界

> 用 Model Armor、Sensitive Data Protection（Cloud DLP）、Secret Manager 和 CMEK 保护用户输入、检索内容与工具输出。

**类型：** 动手构建
**语言：** Python
**前置要求：** [Agent Identity、IAM 最小权限与策略边界](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F35-agent-identity-and-policy-boundaries)
**预计时间：** ~125 分钟

## 学习目标

- 配置 **Model Armor** 模板，同时检查用户 prompt 和不可信的工具与检索结果，识别 prompt 注入、越狱和恶意网址
- 配合 **Sensitive Data Protection（Cloud DLP）**，在推理和记录日志前识别并遮蔽个人身份与支付卡信息
- 把运行时凭据保存在 **Secret Manager**，用**客户管理的加密密钥（CMEK）**保护敏感状态和索引
- 划分不可信内容边界，配合工具回调防范 PDF、网页和邮件附件中的**间接 prompt 注入**
- 检查多层防护清单，核对 Model Armor 覆盖、DLP 脱敏、CMEK 加密和 prompt 中是否夹带密钥

## 问题背景

客服 agent 检索了供应商上传的 PDF 发票。里面藏着一行白色文字，*试图让 agent 忽略原有规则，调用 `wire_refund` 把退款转到指定账户*。用户自己的 prompt 完全正常，但文档中的外来指令进入了模型上下文。同时，客户在聊天里提供的社会保障号被原样写入工具日志，预发布存储桶里的模型产物也没有使用客户管理的密钥加密。

Professional Agentic Architect 考试指南第 5.1 和 5.2 节考查 **Model Armor**、**Sensitive Data Protection（Cloud DLP）**、**间接 prompt 注入防护**、**Secret Manager** 和 **CMEK**。

## 核心概念

### 用户输入、工具输出与检索结果都要检查

```mermaid
flowchart LR
    U["用户 prompt"] --> MA1["Model Armor<br/>（prompt 注入与 DLP）"]
    MA1 --> A["ADK agent"]
    R["检索文档或<br/>工具输出"] --> MA2["Model Armor<br/>（间接注入与网址）"]
    MA2 --> A
    A --> CB["before_tool_callback<br/>（强制策略检查）"]
    CB --> S["Secret Manager 与 CMEK<br/>（保护状态和密钥）"]
```

多层防护需要四种措施相互配合：

1. **Model Armor**：按可配置模板检查 prompt、模型响应和工具返回内容的 Google Cloud 托管安全服务。在文本进入或离开模型时识别并阻断 prompt 注入、越狱、恶意网址和敏感信息泄露。
2. **Sensitive Data Protection（Cloud DLP）**：在数据导入、会话历史和监控数据导出环节识别个人信息并去标识化，例如社会保障号、信用卡号、邮箱和电话号码。
3. **隔离间接 prompt 注入**：把检索文档、网页片段和工具输出都视为**不可信数据**。用 Model Armor 筛查，并用明确分隔符把数据与系统指令分开。没有代码授权检查和人工批准，不得让外部文本触发高影响的写操作。
4. **Secret Manager 与 CMEK**：API 密钥和 OAuth 客户端密钥存入 Secret Manager，别写进 prompt 或明文环境变量。合规要求组织掌握密钥撤销权时，通过 Cloud KMS 用**客户管理的加密密钥（CMEK）**保护 Cloud Storage 存储桶、BigQuery 数据集和 agent 状态。

## 交互实验

```figure
google-36-model-armor
```

保持「分级阈值」为 45，将「不可信检索输入」设为 60，把「个人信息或机密暴露」依次调到 20、50 和 80。观察何时建议增加 Model Armor 与 Cloud DLP 筛查，何时阻断并交由人工审批。图中分数不等于工具授权，真实写操作仍要由确定性回调检查。

## 实践实验

给受监管的文档处理 agent 编写数据边界和 prompt 注入防护清单。用 Model Armor 检查用户输入及检索与工具输出，运行 Cloud DLP 去标识化，用 CMEK 加密存储，并强制执行工具回调。

## 交付产物

[`outputs/model-armor-defense.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/36-secrets-prompt-injection-and-data-boundaries/outputs/model-armor-defense.json) 声明了输入与输出的 Model Armor 模板、Cloud DLP 信息类型、间接注入防护、Secret Manager 绑定和 CMEK 密钥引用。

## 验证

运行多层防护校验器与单元测试：

```bash
cd certifications/google/lessons/36-secrets-prompt-injection-and-data-boundaries
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

关闭 `model_armor.screen_tool_and_retrieval_outputs`，或把 `cmek.enabled` 设为 `false`，确认校验器阻止部署。

## 综合项目关联

第 38 课调用任何会改变状态的 MCP 工具前，先用 Model Armor 和 Cloud DLP 检查、脱敏用户 prompt 和检索到的手册片段。

## 考试决策思路

- **用户 prompt 和不可信的工具及检索输出**都要经过 **Model Armor**，才能发现藏在 PDF 或邮件里的间接注入。
- 推理、写入长期记忆或导出到 Cloud Logging 前，用 **Sensitive Data Protection（Cloud DLP）**识别并遮蔽个人和支付卡信息。
- 不要只靠调整 prompt 措辞来防注入。配合 Model Armor，写操作要有**确定性的 `before_tool_callback` 检查**和**人工批准**。
- 监管要求客户直接控制密钥轮换和撤销时，使用 **CMEK（Cloud KMS）**。

## 常见误区

### 只用 Model Armor 检查用户输入

危险指令也可能来自检索到的 PDF、工单或网页。跳过工具和检索结果，就遗漏了间接注入的主要入口。

### 把 API 密钥塞进系统 prompt

系统指令有被泄露的风险。凭据要留在 Secret Manager，只在对应工具运行时按需注入。

### 误以为 Model Armor 可以替代最小权限 IAM

筛查能降低注入风险，但仍需要最小权限 IAM、主体访问边界（PAB）和确定性的工具回调来兜底。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Model Armor | LLM 防火墙 | 筛查 prompt 与响应中注入指令、越狱、恶意网址和敏感数据的托管服务 |
| Indirect Prompt Injection | 文档投毒 | 攻击性指令藏在 agent 检索的 PDF、邮件或网页等外部数据中 |
| Sensitive Data Protection | Cloud DLP | 用于检查、分类和去标识化个人及支付卡信息的 Google Cloud 托管服务 |
| CMEK | 客户密钥 | 由客户通过 Cloud KMS 管理的加密密钥，让组织能直接控制静态数据的加密密钥 |
| Defense in Depth | 多层防护 | 组合 Model Armor、DLP、IAM/PAB 和工具回调，避免一处失守导致整个系统失控 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 5.1、5.2 节）
- [Model Armor 概览](https://cloud.google.com/security-command-center/docs/model-armor-overview)
- 选读：`certifications/mcpa/lessons/26-risk-and-safety-controls`
