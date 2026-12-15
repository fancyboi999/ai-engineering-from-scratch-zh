# 保护生成式 AI 工作负载中的数据与隐私

> 弄清每条 prompt、每份文档、每个嵌入向量和每份日志去了哪里，谁能读取，何时删除。

**类型：** 构建
**语言：** Python
**前置要求：** [03](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F03-iam-and-temporary-credentials)、[16](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)、[26](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F26-enterprise-integration-architecture)
**预计时间：** 约 60 分钟

## 学习目标

- 使用 AWS KMS 客户管理密钥保护生成式 AI 静态数据，并对传输过程加密
- 用 Macie、Comprehend 和 Guardrails 发现并保护来源、prompt、输出和日志中的个人身份信息
- 用 IAM 与资源策略限定知识库、向量存储和日志的访问权限
- 为调用日志、记忆和索引设置保留与删除规则
- 逐一验证流水线中各个存储的数据保护计划

## 核心概念

任务 3.2 涵盖数据安全和隐私控制。生成式 AI 应用会把数据复制到很多位置：源存储桶、摄取暂存区、向量索引、对话记忆、调用日志、评测数据集和模型定制作业。每份副本都需要加密、访问控制和保留规则。Amazon Bedrock 不使用你的 prompt 和补全结果训练它提供的基座模型，也不把这些内容分享给模型提供商。但根据[第 09 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F09-shared-responsibility)介绍的责任共担模型，你要对自己在各服务中保存的数据负责。

## 先盘点

列出流水线写入的每个存储位置，并给内容分类。嵌入向量来自原文，也可能泄漏原文信息，要特别小心。索引的数据分类应与来源一致。即使源材料没有个人身份信息（PII），用户也可能在对话中输入，随后被保存到对话记忆和调用日志里。

## 加密

需要控制密钥策略、轮换和审计时，使用 AWS KMS 客户管理密钥。Bedrock 的知识库、agent、防护配置、定制模型和模型定制作业等资源支持客户管理密钥。S3、OpenSearch Service、Aurora、DynamoDB 和 CloudWatch Logs 也都支持 KMS 加密。密钥策略决定谁能解密；一个角色即使有权限读存储桶，不能使用密钥就读不到数据。传输中的数据用 TLS 保护，通过 VPC 端点让流量不经过公网。

## 个人身份信息

用 Amazon Macie 查找静态数据中的 PII，它可以扫描 S3 存储桶并报告敏感数据。对于流经流水线的文本，可在 Lambda 步骤中调用 Amazon Comprehend 检测并清除 PII，或在推理时使用 Bedrock Guardrails 的敏感信息过滤器。尽早决定是否应在摄取前去掉 PII。处理源材料通常比事后过滤每条回答简单。

## 访问控制

把 IAM 策略限定到具体知识库、模型和索引的 ARN。支持时增加资源策略和条件键。多租户检索需要像[第 16 课](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F16-vector-store-design)那样，根据调用方身份强制执行元数据过滤。限制能读取调用日志的角色，因为日志常常包含整个系统中最敏感的数据。

## 日志与保留期限

Bedrock 模型调用日志可以将 prompt 和响应发送到 CloudWatch Logs 或 S3。这对调试和审计很有价值，但随意开放会带来危险。启用时要用 KMS 加密，限制读取者并按政策设置保留期限。为对话记忆设置过期时间，上游删除源文档后也要从索引中移除，不再需要包含生产数据的评测集时及时清除。使用 S3 生命周期规则和 CloudWatch Logs 保留设置，不依赖手动清理。

## 数据驻留

让数据留在获批区域。选择只在获准地理范围内路由的推理配置文件，确认每个存储、日志组和备份都位于获批区域。

## 常见坑

- 加密了源存储桶，却没加密据此构建的向量索引。
- 调用日志既不设保留期限，又允许广泛读取。
- 答案中的个人信息已脱敏，对话记忆中却原样保存。

## 交互实验

```figure
aws-29-data-security-and-privacy
```

“数据保护检查”交互图可以切换场景。依次选择“数据存储”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

给参考计划加入一个评测集存储项，设为包含生产 prompt 但没有保留期限，然后运行检查。再把调用日志的读取者范围扩大到一个权限宽泛的开发者角色，查看结果。

## 交付产物

从 [`outputs/data-protection-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/29-data-security-and-privacy/outputs/data-protection-plan.json) 开始。其中列出了每个存储的数据分类、加密密钥、读取者、PII 处理方式、区域和保留期限。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/29-data-security-and-privacy
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会逐项核验加密、有限的读取范围、PII 处理、获批区域和保留期限。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)的证据包中要包含对索引、记忆和日志的数据保护计划。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock 中的数据保护](https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html)
- [模型调用日志](https://docs.aws.amazon.com/bedrock/latest/userguide/model-invocation-logging.html)
- [什么是 Amazon Macie](https://docs.aws.amazon.com/macie/latest/user/what-is-macie.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
