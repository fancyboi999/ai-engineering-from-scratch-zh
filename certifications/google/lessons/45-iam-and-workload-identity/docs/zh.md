# 管理 IAM 与无密钥工作负载身份

> 每个身份只授予必要的操作权限，且只在必要的范围内生效。

**类型：** 动手构建
**语言：** Python
**前置要求：** [40](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F40-projects-billing-and-quotas)
**预计时间：** ~55 分钟

## 学习目标

- 区分主体、角色、资源和政策继承
- 分离部署者、调用方与运行时权限
- 使用短期服务账号凭据，区分不同的身份联合方式
- 检查工作负载授权清单，找出面向公众或范围过大的绑定

## 核心概念

agent 调用 Cloud Run 上的 MCP 工具，检索获批的原文。要分清三件事：调用方有权调用服务，运行时有权读取语料，应用负责执行每份文档的访问规则。能访问私有端点不代表能检索所有文档。

允许政策中的绑定为主体授予某项资源上的角色。上级允许政策也作用于下级，删除项目绑定并不会撤销上级授予的权限。优先在最小资源范围内使用预定义角色。只有明确记录了权限缺口时才使用自定义角色。日常操作避免使用范围过大的基本角色。拒绝政策和组织限制要单独审计。

部署、调用和运行要用不同身份。在 Cloud Run 中，获准部署的人需要使用运行时服务账号的权限，通常是在该账号上的 Service Account User。调用方需要服务上的 Run Invoker 和合适的 ID token。运行时身份需要范围有限的下游权限，不应继承部署者的权限。

用短期身份模拟代替下载密钥。Workload Identity Federation for GKE 让 Kubernetes 工作负载无需保存密钥即可访问受支持的 Google API。外部 CI 可以通过独立的工作负载身份池进行联合。Workforce Identity Federation 面向外部人员。到实际环境里核对 IAM 条件和 token 的目标受众。

## 追踪调用方及其请求的操作

agent 通过 MCP 服务读取一段模拟政策。云入口检查调用方是否有权调用该服务。服务内部由绑定的运行时身份读取所需政策对象。调用方无需直接访问存储桶，运行时也无需审批或部署新版本的权限。把这些操作分别列出来，给每项注明资源和主体。如果一个绑定悄悄放行了两种操作，就要调查它是否超出了双方各自所需的权限。

### 从目标资源向上审核 IAM

从接收请求的资源入手，列出角色和成员，再检查上级政策和群组成员关系是否带来额外授权。如果请求因 token 受众错误而被拒，添加无关角色无济于事。反过来，token 签发正确也不能证明调用方获得了调用权限。身份验证和授权要分开评估。不要假定项目能撤销继承的权限，先查文件夹上的角色绑定，再看组织政策和拒绝政策是否进一步限制了行为。

部署者需要修改 Cloud Run 配置的权限，以及绑定指定服务账号的权限。模拟器只关注与服务账号绑定、服务调用和存储有关的角色绑定，没有模拟全部部署权限。先检查预定义角色；若必须维护自定义角色，就记录所需权限和负责人。工作负载变化时重新审核。

### 改变身份来源，不扩大访问范围

外部构建服务可利用获批身份提供方签发的声明，通过 Workload Identity Federation 身份池进行认证。限定哪些仓库、分支或其他受信主体能换取凭据，不要给所有身份断言授予相同角色。GKE 中运行的工作负载使用集群的工作负载身份机制。来自外部身份提供方的员工则使用 Workforce Identity Federation。选错联合类型，会迫使团队为人员或机器账号另找变通办法。

需要模拟身份时，写清谁能签发凭据、能模拟哪个账号，以及该账号能访问什么。绑定服务账号与为其签发凭据是两个不同动作。证据材料里不要保存 token 或静态密钥，只保留主体和受众标识，以及脱敏后的结果。在这个离线实验里，用清单记录三类调用方的预期结果：已认证且获准调用、未认证、已认证但未获准调用。验证器只检查绑定，不发送请求。

## 交互实验

```figure
google-45-iam
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

为政策检索工具编写 IAM 授权清单，以 `service/policy-retrieval` 和 `bucket/policy-corpus` 为授权目标。解释为何 agent 可以调用工具，却不能直接读取语料存储桶。接着在样例中添加一个继承而来的宽泛 Editor 授权，记录应在哪个上级节点纠正它。

## 交付产物

以 [`outputs/iam.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/45-iam-and-workload-identity/outputs/iam.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/45-iam-and-workload-identity
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

在 [Cloud Run MCP 综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F46-cloud-run-mcp-service-capstone)中提交IAM 权限的验证材料。单项检查通过并不意味着获准发布。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Google Cloud 文档](https://cloud.google.com/iam/docs/overview)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
