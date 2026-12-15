# 传输中的数据与私有访问

> 强制加密是一条可以测试的策略。只有资源拒绝通过其他路径访问时，私有路径才真正是唯一入口。

**类型：** 动手构建
**语言：** Python
**前置要求：** 248 网络安全控制、250 授权与策略评估
**预计时间：** 约 40 分钟

## 学习目标

- 用 aws:SecureTransport 条件拒绝未加密的 S3 请求
- 让存储桶只接受从指定 VPC 端点到达的请求
- 用 VPC 端点策略限制网络可访问的资源
- 检查负载均衡器安全策略中的最低 TLS 版本
- 判断何时需要一直加密到后端目标

## 如何做决策

让政策语料库只能经获批路径访问。分别测试用有效凭证从指定 S3 端点外访问，以及不使用 TLS 的访问。即便有到 Bedrock 或 S3 的私有路由，也不能取代模型调用或对象访问的权限控制。

数据平台把已批准的政策文档存入 S3。要求是“传输中加密，并且只能从分析 VPC 访问”。目前客户端仍可使用 HTTP，存储桶也接受任何地方持有效凭证的请求。分析师在家用笔记本上凭有效凭证就能下载报告。SCS-C03 任务 5.1 要求设计并实施传输中数据的保护措施。控制措施落实为条件，每个请求要么满足，要么不满足。

### 用条件强制使用 TLS

AWS 建议在存储桶策略中增加一条语句，当 `aws:SecureTransport` 为 false 时拒绝所有 S3 操作，以此拦下未使用 TLS 的请求。参见 [S3 安全最佳实践](https://docs.aws.amazon.com/AmazonS3/latest/userguide/security-best-practices.html)。如第 250 课所述，显式拒绝优先于所有允许。还可以用 `s3:TlsVersion` 条件键规定最低 TLS 版本。实验的 `bucket_request` 首先检查传输方式。

### 让私有路径成为唯一路径

网关或接口型 VPC 端点让 VPC 中的资源无需经过互联网就能访问 S3。仅有端点并不能阻止其他路径。在存储桶策略中拒绝 `aws:SourceVpce` 不是指定端点的请求，即使分析师持有有效凭证，家用笔记本的请求也会被拒绝。注意为必要的管理角色保留例外，否则你可能连自己都无法修改存储桶策略。实验的 `bucket_request` 会拒绝未经过指定端点的请求。

### 也要限制端点

[端点策略](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-access.html)控制通过端点可以访问哪些资源。缺少该限制时，分析 VPC 中的失陷实例可能通过同一端点，将数据复制到攻击者账户的存储桶。用端点策略仅允许本组织的存储桶，就能堵住这条外泄路径。`aws:ResourceOrgID` 条件键有助于表达“只允许组织内的存储桶”。实验的 `endpoint_policy_allows` 对照允许列表检查存储桶。

### 检查负载均衡器的 TLS

Elastic Load Balancing 侦听器通过安全策略设定允许的 TLS 协议版本和密码套件。选择满足最低要求的策略，如 TLS 1.2 或更新版本。如果要求端到端加密，侦听器的目标组也必须用 HTTPS，这样通往后端目标的流量才会加密。实验的 `listener_gaps` 会返回各项缺口。

### 人员和服务的私有访问

AWS PrivateLink 通过接口端点将一个 VPC 内的服务提供给另一个 VPC 中的使用者，不必开放提供方的网络。AWS Client VPN 为用户提供基于 TLS 的 VPN，接入 VPC。AWS Verified Access 对每次请求检查身份和设备安全状态，让用户不通过 VPN 也能访问应用。技能 5.1.3 还提到 Amazon EMR、Amazon EKS 和 SageMaker AI 的节点间加密设置，以及基于 Nitro 的实例自动加密受支持实例类型之间流量的能力。了解这些机制后，查阅各服务文档确认具体条件。

## 交互实验

```figure
aws-251-data-in-transit-and-private-access
```

依次选择模拟请求，先预测存储桶策略是否允许，再查看结果。比较 HTTP 请求、从端点外发起的 HTTPS 请求和通过端点发起的 HTTPS 请求。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例拒绝来自端点外的请求，允许通过端点的请求，按端点策略拒绝外部存储桶，并列出负载均衡器的两项缺口。把侦听器改为 `TLSv1.2`，目标改用 HTTPS，确认缺口清零。再写出你会在存储桶策略中为管理角色增加的例外，以及证明该例外范围足够窄的测试。

## 交付产物

将[传输中数据评审表](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/251-data-in-transit-and-private-access/outputs/transit-encryption-review.md)复制到 `learning-artifacts/aws/`，填写完整。

- 各数据路径的加密方式、最低版本、私有路径、落实方式和应失败的测试
- 采用的存储桶策略条件
- 端点策略及其阻止的数据外泄场景

使用模拟端点 ID 和存储桶名称。保持仓库内的评审表原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查是否先拒绝 HTTP、端点错误、允许请求、端点策略、旧版 TLS、HTTP 侦听器和端到端加密。再测试存储桶没有端点要求而请求也不带端点的情形。

## 综合项目关联

综合项目的数据保护部分包括本评审表。展示一个被拒绝的 HTTP 请求、一个被拒绝的端点外请求，以及阻止访问外部存储桶的端点策略。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
