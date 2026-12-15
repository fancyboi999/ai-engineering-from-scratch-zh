# 加密数据，保护密钥和个人信息

> 需要保留的内容用加密保护，敏感字段则要用脱敏和专用密钥存储防止泄露。

**类型：** 动手构建
**语言：** Python
**前置要求：** 139 验证用户身份并授权调用 AWS
**预计时间：** 约 45 分钟

## 学习目标

- 按数据大小选择 KMS 直接加密或信封加密
- 根据要求判断在客户端还是服务端加密
- 在 Secrets Manager、Parameter Store、ACM 和 AWS Private CA 之间选择
- 在个人信息进入日志或展示给非授权用户前将其遮蔽

## 如何做决策

福利部门的 RAG 助手把员工上传的政策文件存入 S3，把生成的向量存进向量库，部分文件含员工个人身份信息（PII）。助手还要保管向量库密码和第三方重排服务 API 密钥，通过 HTTPS 提供 `/ask`，记录每次问答。这里不是配一个“加密”开关就够了。文件和向量要做静态加密，凭据需要专门保存，API 要有证书，日志要脱敏。文档分块直接复制了原文，向量也可能暴露原始信息，因此两者的保护级别不能低于源文件。

### 信封加密

AWS KMS 的密钥材料不会以明文离开 KMS。对称密钥的 `Encrypt` API 最多接收 4 KB 明文，适合 token 等小数据。处理 2 MB 的政策 PDF 或一批分块时，用 `GenerateDataKey` 生成一对结果：明文数据密钥，以及同一把数据密钥被 KMS 密钥加密后的副本。

本地用明文数据密钥加密文件，将文件密文和加密后的数据密钥一起保存，然后丢弃明文数据密钥。解密时把加密的数据密钥交给 KMS 的 `Decrypt`，用返回值在本地解密文件。若记录同时保存了明文数据密钥，保护就失去了意义。参阅 [AWS KMS 基本概念](https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html)。

### 客户端加密还是服务端加密

服务端加密由存储服务负责。SSE-S3 使用 S3 管理的密钥，SSE-KMS 可通过 KMS 密钥策略和 CloudTrail 日志控制与追踪访问，DSSE-KMS 则提供双层加密。要求存储服务或供应方始终看不到明文时，要在数据离开应用之前完成客户端加密。传输中使用 TLS，存储桶策略可通过 `aws:SecureTransport` 条件强制要求安全传输。

### 密钥、配置与证书

| 数据或需求 | 服务 |
| --- | --- |
| 需轮换的向量库凭据或模型服务 API 密钥 | AWS Secrets Manager |
| 无需托管轮换的加密配置值 | Systems Manager Parameter Store SecureString |
| 模型 ID、表名等普通配置 | Parameter Store String 或环境变量 |
| 负载均衡器、CloudFront、API Gateway 的公有 TLS 证书 | AWS Certificate Manager（ACM） |
| 内部服务的私有证书 | 通过 ACM 使用 AWS Private CA 签发 |

本地开发可以使用 `openssl` 生成的自签名证书或 `ssh-keygen` 生成的 SSH 密钥对，不能提交到仓库，也不能拿到生产环境复用。

### 敏感数据

标出包含个人信息或受保护健康信息（PHI）的字段，用 IAM 限定可读主体。无需完整值时只展示脱敏值。用户可能把邮箱和账号粘进问题，模型又可能在答案中复述，因此 prompt 和回答也是敏感字段。

CloudWatch Logs 数据保护策略能识别、遮蔽日志里的邮箱等信息，只允许具有特定权限的主体查看原值。更省事的保护是根本不记录原值，或在数据进入 prompt 前就脱敏。

### 模型的限制

本地程序只检查记录结构和字段模式，不执行真正的密码学运算。不要自行设计加密算法，实际应用应使用 AWS Encryption SDK 或服务内置的加密能力。

## 交互实验

```figure
aws-140-encryption-and-sensitive-data
```

逐个判断助手中的数据需要什么服务或保护方式，指出需求中哪个词排除了最相近的备选方案。

## 实践实验

进入本课目录，在本地运行演示：

```bash
python3 code/main.py
```

演示为 1 KB 片段与 2 MB 文件选择加密方式，检查两份信封记录，为四种数据选存储，并遮蔽一行 prompt 日志。添加含 `plaintext_data_key` 的记录，确认被拒。再给模拟问题加一个虚构电话号码，扩展脱敏规则。

所有实验都在本地完成。改动参数前，写下输入、预期结果和判断依据。运行后把实际结果与预测对照。如果两者不同，先判断是自己理解有误，还是简化模型没有覆盖这种情况。这里使用固定的合成样例，相同输入再次运行应得到相同结果。

## 交付产物

把[数据保护登记表模板](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/140-encryption-and-sensitive-data/outputs/data-protection-register.md)复制到 `learning-artifacts/aws/dva/`，另选一个模拟场景填写，不要照抄默认演示。记录以下信息：

- 各数据项的分类与保存位置
- 静态和传输加密方式、密钥所属方
- 密钥或证书存储、轮换或续期安排
- 在哪里遮蔽以及谁能查看明文

把填好的文件交给同伴，不做口头说明。请对方仅凭书面输入复现一个结果，指出哪些假设不得不靠猜测，再把这些假设补进文件。不要包含账号标识、凭据、客户数据或从真实考试复制的内容。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

默认给 1 KB 数据选 KMS 直接加密，2 MB 文件用信封加密。接受合规记录，拒绝保留明文密钥的记录。四个选项分别对应 Secrets Manager、SecureString、ACM 和 Private CA。日志中的邮箱已遮蔽。测试覆盖 4,096 字节的临界值。

如果输出不符，先恢复原始样例，再逐个修改字段，直到找到改变结果的输入。完成本课测验，选出最容易误选的一项，在交付记录旁用一句话解释它为什么不合适。

## 综合项目关联

综合项目用 KMS 密钥加密对话轮次，向量库密码存入 Secrets Manager，prompt 日志遮蔽邮箱。记录密钥策略负责人和脱敏规则。

本地模型只能验证你的推理，不能证明云端部署的行为完全相同。若以后要做可选的线上实验，请先核对最新 AWS 文档，另行取得授权、设好支出上限并规划好资源清理步骤，再创建资源。

## 考纲对应

本课练习 [DVA-C03 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) 中的以下公开技能：

- 技能 2.2.1 和 2.2.3：在客户端或服务端实现静态与传输加密
- 技能 2.2.2 和 2.2.5：用 ACM 和 AWS Private CA 管理证书，生成开发证书和密钥
- 技能 2.2.4：用密钥加密和解密数据
- 技能 2.2.6 和 2.2.7：识别、遮蔽和限制访问敏感数据，使用密钥管理服务

本课程由社区独立编写，与 AWS 无隶属关系，也未获其背书、赞助或授权。
