# 授权与策略评估

> 修改策略前先查清哪一层决定请求结果。允许不能覆盖拒绝，也补不上限制性策略中缺少的允许。

**类型：** 动手构建
**语言：** Python
**前置要求：** 249 身份验证与临时凭证
**预计时间：** 约 50 分钟

## 学习目标

- 对一条请求评估身份策略、资源策略、SCP、RCP、权限边界和会话策略
- 解释为何跨账户访问需要双方允许
- 用匹配的主体和资源标签设计基于属性的访问控制
- 根据 IAM Access Analyzer 发现项清除非预期的外部访问
- 不扩大访问范围也能诊断授权失败

## 如何做决策

RAG 索引角色无法写入嵌入清单时，先找出决定结果的策略层，再考虑扩大权限。分开检查权限边界和资源范围，并测试同一角色仍然不能修改源文档。

嵌入作业角色的身份策略允许对某个存储桶执行 `s3:PutObject`，写入嵌入清单时却收到 AccessDenied。队友建议附加 AdministratorAccess 做测试。这没有用：角色还有一个只允许 `s3:GetObject` 的权限边界，限制了任何身份策略所能授予的权限。SCS-C03 任务 4.2 要求设计、实施授权策略并排查问题，技能 4.2.4 要求分析授权失败。关键是先找到决定结果的那一层。

### 简述评估顺序

[策略评估逻辑](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html)文档解释 AWS 如何组合多种策略。本课采用三条规则构成的简化模型：

1. 任何适用策略中的显式拒绝都会使请求被拒绝。
2. SCP、RCP、权限边界和会话策略等限制性策略从不直接授权。只要适用，就必须允许该操作，否则请求被拒绝。
3. 在同一账户内，身份策略或资源策略有一方允许即可。跨账户请求则需要调用方身份策略和资源策略都允许。

实验的 `evaluate` 按上述规则执行，返回决定结果的原因。实际逻辑还有更多情况，例如权限边界如何与指定角色会话的资源策略交互，RCP 如何作用于资源而 SCP 如何作用于主体。场景涉及这些细节时，查阅文档中的流程图。

### SCP 和 RCP 限定权限上限

[SCP](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html) 限制成员账户中主体的最大权限，不影响管理账户中的主体。[RCP](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html) 限制成员账户内资源上可授予的最大权限，因此即使存储桶策略过于宽松，也能阻止组织外主体访问你的资源。二者都不授予权限。

### 权限边界与会话策略

权限边界是托管策略，用于限制身份策略能授予用户或角色的最大权限。委派管理员创建任何角色时，通常都必须附加获批的边界。即使角色身份策略更宽，也不能越过该边界。会话策略在代入角色时传入，进一步限制当次会话。这两者都取交集，不做加法。

### 用 ABAC 扩展规模

[基于属性的访问控制](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction_attribute-based-access-control.html)使用比较标签的条件，例如仅在 `aws:PrincipalTag/project` 等于 `aws:ResourceTag/project` 时允许访问。这样一份策略就能覆盖新项目，无需修改。实验的 `abac_allows` 在任一方缺失标签时拒绝访问，这与简单相等条件遇到缺失键时的行为一致。标签本身也要保护，否则有权给资源打标签的用户就能自行给自己授权。

### 发现非预期访问

IAM Access Analyzer 会报告与信任区域（如组织）外的主体共享的资源，还能识别未使用的访问权限。实验的 `external_access` 列出主体为组织外身份或通配符的资源策略。逐项判断是否符合预期，移除不符合预期的授权。IAM 策略模拟器可以在变更前后测试主体策略对某个操作的判定。

## 交互实验

```figure
aws-250-authorization-and-policy-evaluation
```

依次选择请求，先预测决定结果的策略层，再查看结果。比较边界未列出操作、跨账户只有身份策略允许，以及同账户只有存储桶策略允许的情况。策略均为模拟。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例展示边界阻止 `PutObject`、跨账户读取缺少资源授权、ABAC 标签匹配，以及一个外部通配符主体。将 `s3:PutObject` 加入边界，预测结果。然后添加只允许 `s3:GetObject` 的 SCP 并重跑。如果摄取作业拥有独立的清单前缀，但不得修改源文档，写出你会批准哪项变更。

## 交付产物

将[授权决策记录](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/250-authorization-and-policy-evaluation/outputs/authorization-decision-record.md)复制到 `learning-artifacts/aws/`，选择一个失败请求填写完整。

- 各类策略的状态和首个决定结果的策略层
- 解决失败的最小改动和一个反向测试
- 一项外部访问发现及你的判断

使用模拟 ARN 和账户 ID。保持仓库内的记录原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查显式拒绝、SCP 遗漏操作、同账户取并集、跨账户规则、隐式拒绝、ABAC 标签缺失或不同，以及外部访问。再测试一份会话策略撤销身份策略已允许操作的情况。

## 综合项目关联

综合项目的身份部分包括一份决策记录和一次 Access Analyzer 评审。展示决定结果的策略层和最小修复。第 254 课将把这里讨论的 SCP 和 RCP 附加到组织单位。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
