# Agent Identity、IAM 最小权限与策略边界

> 每个 agent 都要有专用身份，用最小权限 IAM 角色、主体访问边界和 VPC Service Controls 限制访问范围。

**类型：** 动手构建
**语言：** Python
**前置要求：** [延迟、成本、上下文缓存与发布控制](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F34-latency-cost-and-rollout-controls)
**预计时间：** ~125 分钟

## 学习目标

- 为每个 agent 分配专用的 **Agent Identity** 和最小权限 IAM 角色，不共用开发者账号或默认服务账号
- 用**主体访问边界（PAB）**限制某个身份最多能访问哪些 Google Cloud 资源
- 为 BigQuery、Cloud Storage 和 Gemini Enterprise Agent Platform 配置 **VPC Service Controls（VPC-SC）**，防止数据外泄
- 取用户权限与 agent 权限的交集，防止权限更高的代理被借用来执行越权操作
- 检查安全清单中的身份隔离、PAB 绑定、VPC-SC 覆盖和 IAM 通配权限

## 问题背景

财务报表 agent 使用一个有项目级 `roles/editor` 权限的共享服务账号。初级分析师只能读取 `eu-sales` 数据集，却要求 agent 总结 `global-payroll`。agent 只用自身的宽泛权限查询 BigQuery，没有核对用户权限，结果泄露了高管薪酬记录。另一次 IAM 绑定错误还让这个账号能访问财务监管边界之外的另一个项目。

Professional Agentic Architect 考试指南第 5.1 节围绕**保护 agent 身份与访问边界**，介绍 **Agent Identity**、**IAM 最小权限**、**主体访问边界（PAB）**和 **VPC Service Controls（VPC-SC）**。

## 核心概念

### 为身份和服务边界提供多层保护

```mermaid
flowchart LR
    U["已认证用户<br/>（受限的身份声明）"] --> A["Agent Identity<br/>（最小 IAM 权限）"]
    A --> I["调用者与 agent<br/>的权限交集"]
    I --> PAB["主体访问边界<br/>（可访问资源的上限）"]
    PAB --> VPC["VPC Service Controls<br/>（防止数据越界）"]
    VPC --> D["BigQuery / Cloud Storage /<br/>Agent Search"]
```

以下四种机制相互配合：

1. **专用 Agent Identity 与最小 IAM 权限**：给每个 agent 配置独立身份，分配范围有限的自定义或预定义角色，例如只在指定数据集上授予 `roles/bigquery.dataViewer`。避免使用 `roles/owner`、`roles/editor` 或通配符 `*`。
2. **防范代理混淆（权限交集）**：处理用户委托的查询时，通过 OAuth 委托或查询时的 ACL 过滤，只允许用户和 agent 权限的**交集**。agent 不能放大调用者的权限。
3. **主体访问边界（PAB）**：通过 **PAB 策略**限定该身份能访问的项目或文件夹范围，即使有人误在其他项目里授予角色，受此策略约束的资源访问也不能越界。
4. **VPC Service Controls（VPC-SC）**：给 BigQuery、Cloud Storage 和 Gemini Enterprise Agent Platform 等敏感 API 划定服务边界。即使凭据有效，也要阻止数据被违规传送到外部项目或未授权网络。

## 交互实验

```figure
google-35-identity-pab
```

保持「分级阈值」为 45，将「角色权限广度」设为 60，把「跨项目访问范围」从 20 调到 50，再调到 80。比较各档建议中角色收窄、PAB 资源限制和 VPC-SC 边界各自解决的问题。图中分数不代表实际权限，仍需用目标身份执行允许和拒绝两类测试。

## 实践实验

为受监管的财务 agent 编写身份和边界清单。绑定专用身份，拒绝宽泛的基本角色和通配权限，取用户和 agent 权限交集，绑定 PAB 策略，用 VPC Service Controls 保护敏感服务。

## 交付产物

[`outputs/identity-boundary-policy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/35-agent-identity-and-policy-boundaries/outputs/identity-boundary-policy.json) 声明了 Agent Identity、按资源限定的 IAM 角色、PAB 绑定、VPC-SC 保护的服务及权限交集设置。

## 验证

运行身份与边界策略校验器和单元测试：

```bash
cd certifications/google/lessons/35-agent-identity-and-policy-boundaries
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

在测试清单的 `iam_roles` 中加入 `roles/editor`，或禁用 `pab_policy.enforced`，确认校验器拒绝部署。

## 综合项目关联

第 38 课给已部署的 ADK agent 和 MCP 服务器应用同一套 Agent Identity、PAB 和 VPC-SC 检查清单。

## 考试决策思路

- 如果要限制 Agent Identity 能够访问的项目或文件夹，即使将来 IAM 误授权也不能越过范围，选**主体访问边界（PAB）**。
- 要防止数据经 BigQuery、Cloud Storage 和 Gemini Enterprise Agent Platform API **违规流出项目边界**，选 **VPC Service Controls（VPC-SC）**。
- 取用户与 agent 权限的**交集**，防止**代理混淆导致的越权**。不允许只凭高权限服务账号处理用户请求。
- 生产 agent 不用 `roles/owner`、`roles/editor` 这类宽泛的基本角色，也不共用个人凭据。

## 常见误区

### 只靠 IAM 允许策略，不设 PAB

若不限制身份可触达的资源，一次误授的 `roles/viewer` 就可能让它读到其他项目的内容。

### 混淆 VPC 防火墙与 VPC Service Controls

VPC 防火墙规则控制虚拟机或 Pod 的网络包；**VPC Service Controls** 在 BigQuery 和 Cloud Storage 等托管服务的 API 层执行数据边界策略。

### 用共享管理员账号执行用户委派的工具调用

后端只检查 agent 的服务账号，低权限用户就可能借 agent 读取自己无权查看的记录。这就是典型的代理混淆。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Principal Access Boundary (PAB) | 访问上限 | 限定 IAM 主体可访问资源最大范围的策略，单独授予的允许权限不能突破该边界 |
| VPC Service Controls (VPC-SC) | 数据边界 | 在 Google Cloud API 间阻止未授权数据流出的服务级安全边界 |
| Confused Deputy | 借代理越权 | 低权限调用者诱使高权限 agent 读取未授权数据或执行未授权操作 |
| Agent Identity | agent 的身份 | 为单个 agent 分配的最小权限 IAM 身份，便于限定访问并追溯操作 |
| Permission Intersection | 双重授权 | 只有调用者和 agent 都有访问该资源的权限，才允许执行 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 5.1 节）
- [Principal Access Boundary 概览](https://cloud.google.com/iam/docs/principal-access-boundary-policies)
- [VPC Service Controls 概览](https://cloud.google.com/vpc-service-controls/docs/overview)
- 选读：`certifications/claude/lessons/25-integration-protocols-identity-and-least-privilege`
