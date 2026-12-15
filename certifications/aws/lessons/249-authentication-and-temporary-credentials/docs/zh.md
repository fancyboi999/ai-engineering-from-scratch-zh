# 身份验证与临时凭证

> 每个访问者都应使用有期限的凭证证明身份，每份信任策略都要明确谁可以代入角色。

**类型：** 动手构建
**语言：** Python
**前置要求：** 240 SCS-C03 考纲与学习计划、03 IAM 与临时凭证
**预计时间：** 约 40 分钟

## 学习目标

- 为员工、应用用户和工作负载选择身份验证机制
- 使用 AWS STS、Roles Anywhere 和预签名 URL 提供临时访问
- 编写带外部 ID 的角色信任策略，防止混淆代理人问题
- 找出应以角色替代的长期访问密钥
- 从首个失败的条件开始排查角色代入失败

## 如何做决策

画出政策发布者、每夜运行的嵌入作业和外部监控提供商各自的身份。第三方角色应仅限访问遥测数据，并使用客户专属的外部 ID；嵌入作业则获得只适用于自身语料库前缀的短期凭证。

一个组织有 40 名持有 IAM 用户和访问密钥的工程师。数据中心的作业用三年前创建的密钥上传训练清单，SaaS 监控供应商则代入每个账户中的角色。供应商角色信任供应商账户，却没有附加条件。该供应商的另一名客户可能把你的角色 ARN 配到服务中，导致供应商代表对方代入你的角色。SCS-C03 任务 4.1 要求设计、实施身份验证策略并排查问题。本课将各类长期凭证换成有期限的凭证，并解决混淆代理人问题。

### 为访问者匹配机制

| 访问者 | 机制 |
|---|---|
| 员工 | IAM Identity Center 与身份提供商联合，配合 MFA 和权限集 |
| 应用用户 | 使用 Amazon Cognito 用户池登录；需要 AWS 凭证时使用身份池 |
| AWS 上的工作负载 | 通过实例配置文件、任务角色或执行角色使用 IAM 角色 |
| AWS 外部的工作负载 | IAM Roles Anywhere，用 X.509 证书换取临时凭证 |
| 其他 AWS 账户 | 通过 AWS STS 代入跨账户角色 |
| 一次性对象访问 | 有效期很短的 S3 预签名 URL |

实验的 `choose_mechanism` 返回这些选择，遇到未知访问者也不会建议使用长期密钥。数据中心作业适合使用 [IAM Roles Anywhere](https://docs.aws.amazon.com/rolesanywhere/latest/userguide/introduction.html)：凭借已注册信任锚对应的证书验证身份，获得有期限的角色凭证。

### 解决混淆代理人问题

能访问众多客户资源的受信任方受到误导，替错误的客户行使了权限，这就是[混淆代理人问题](https://docs.aws.amazon.com/IAM/latest/UserGuide/confused-deputy.html)。对于第三方跨账户角色，在信任策略中添加 `sts:ExternalId` 条件，其值由供应商为你唯一分配。对于代表你操作的 AWS 服务，使用 `aws:SourceArn` 和 `aws:SourceAccount` 条件键。实验的 `trust_allows` 依次检查受信任账户、外部 ID 和 MFA，返回首个失败的条件，便于准确告知供应商需要修复什么。

### 优先采用短期会话和 MFA

STS 签发的临时凭证有到期时间。会话时长应匹配任务，特权角色要更短。对由人直接代入的角色，在信任策略中要求 MFA。Identity Center 权限集规定用户在各账户获得什么权限，会话时长按权限集配置。

### 排查身份验证问题

失败的登录和代入角色尝试会出现在 CloudTrail 中。`AssumeRole` 返回 `AccessDenied`，通常是因为信任策略不信任调用方，外部 ID 或 MFA 等条件未满足，或调用方在自己账户中没有 `sts:AssumeRole` 权限。Cognito 和 Identity Center 有各自的日志和设置要检查，指南还列出权限集和 AWS Directory Service 作为排查范围。实验的 `long_lived_key_findings` 列出超过模拟年限的访问密钥，以及本应使用角色却仍在用密钥的 AWS 工作负载所用的密钥。

## 交互实验

```figure
aws-249-authentication-and-temporary-credentials
```

依次选择模拟的角色代入尝试，先预测能否成功、哪个条件会失败，再查看结果。比较缺少外部 ID、账户不受信任和正确调用三种情况。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例为数据中心作业选择 Roles Anywhere；没有外部 ID 时拒绝供应商的调用，提供后则接受。在信任模拟数据中加入 `require_mfa=True`，预测供应商自动调用的结果。解释为何 MFA 不适合机器调用方，而外部 ID 合适。

再对工程师的模拟密钥清单运行 `long_lived_key_findings`，写出每把密钥的替代方案。

## 交付产物

将[身份验证矩阵](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/249-authentication-and-temporary-credentials/outputs/authentication-matrix.md)复制到 `learning-artifacts/aws/`，填写完整。

- 各访问者的机制、有效期、MFA 或设备检查和日志记录
- 一次含反向测试的信任策略评审
- 待移除的长期密钥和替代方案

使用模拟账户 ID 和名称。保持仓库内的矩阵原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查机制选择、拒绝未知访问者、外部 ID 条件、不受信任的账户是否首先失败、MFA 和密钥发现项。再测试一份信任两个账户、但只有一个账户通过外部 ID 检查的策略。

## 综合项目关联

综合项目的身份部分包括这张矩阵和一份附反向测试的信任策略。第 250 课继续讨论通过身份验证的主体可以做什么。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
