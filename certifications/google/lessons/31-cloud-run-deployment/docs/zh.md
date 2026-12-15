# 在 Cloud Run 上部署自定义 agent 和 MCP 服务器

> 在 Cloud Run 部署容器化 agent 和独立 MCP 服务器，限制并发、配置 VPC 出站和 Secret Manager，按版本分配流量。

**类型：** 动手构建
**语言：** Python
**前置要求：** [在 Agent Runtime 上部署 agent](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F30-agent-runtime-deployment)
**预计时间：** ~120 分钟

## 学习目标

- 判断何时应为自定义 agent 和 MCP 服务器选择 Cloud Run 而非 Agent Runtime 或 GKE
- 按 LLM 流式请求和 MCP 负载配置并发、实例上下限、超时与 CPU 分配
- 通过最小权限服务账号、Secret Manager、IAM 调用者校验和私有 VPC 出站保护服务
- 利用版本分流和自动回滚条件实现渐进式发布
- 检查部署规格中的冷启动缓解、密钥保护、网络隔离和灰度发布安全

## 问题背景

平台团队把 TypeScript MCP 服务器和多语言 agent 网关部署到 Cloud Run。配置中启用了 `--allow-unauthenticated`、`min-instances=0`，单个 vCPU 上设置 `concurrency=80`。数据库凭据放在明文环境变量里，每次发布都切换 100% 流量。高峰期，冷启动导致响应突破 2 秒的服务等级目标（SLO），并发流式调用耗尽内存，未认证端点还把内部 CRM 工具暴露给了公网。

Cloud Run 很适合托管**自定义容器化 agent 和独立 MCP 服务器**，前提是明确配置并发、IAM 调用权限、Secret Manager 绑定与灰度流量比例。

## 核心概念

### 为 agent 和 MCP 配置 Cloud Run

Professional Agentic Architect 考试指南第 4.2 节把 **Cloud Run**、**Agent Runtime** 和 **GKE** 列为部署 agent 与工具的不同选择：

```mermaid
flowchart LR
    C["Agent Runtime 或<br/>A2A 调用者"] --> IAM["Cloud Run IAM 调用者<br/>（禁止匿名访问）"]
    IAM --> R1["版本 v12<br/>（90% 流量）"]
    IAM --> R2["灰度版本 v13<br/>（10% 流量）"]
    R1 --> SM["Secret Manager<br/>（运行时挂载）"]
    R2 --> SM
    R1 --> VPC["Direct VPC Egress<br/>（Cloud SQL / Memorystore）"]
    R2 --> VPC
```

这份练习规格有五项要求。它描述的是这个内部服务的设计选择，并非所有 Cloud Run 服务的默认值：

1. **身份验证与最小权限**：设置 `allow_unauthenticated: false`。给调用方的 Agent Identity 授予 Cloud Run 调用角色（`roles/run.invoker`），服务本身绑定专用的最小权限账号。
2. **调节冷启动与并发**：交互式 agent 和 MCP 网关对延迟敏感，设置 `min_instances >= 1`。用 `max_instances` 保护下游数据库与 LLM 配额。按流式连接占用和 CPU 负载调整 `concurrency`，不要照搬较高的默认值。
3. **用 Secret Manager 取代明文环境变量**：API 密钥、OAuth 客户端密钥和数据库凭据都从 **Secret Manager** 挂载，锁定或统一管理密钥版本。不把明文写进 YAML 或环境变量配置。
4. **通过 VPC 私网出站**：用 **Direct VPC egress** 访问 Cloud SQL、Memorystore for Redis 或内部 ERP，将出站范围限定为私有网段或批准的网关。
5. **按版本分流**：新的 prompt、工具契约或容器镜像先接收 5% 到 10% 流量。通过 Cloud Monitoring 检查延迟和错误指标。若触发约定的回滚条件，立即把上一稳定版的目标流量设为 100%，再核对各版本实际接收的流量和错误率。Cloud Run 的路由变更需要时间。过渡期间两个版本都可能收到请求，已在执行的请求会继续处理。

## 交互实验

```figure
google-31-cloud-run-scale
```

假设 100 个请求同时到达，实际分流恰好符合目标比例。为方便手算，假设新版只有预热的实例，数量等于为该版本设置的最小实例数。每个实例都能用满并发上限。这个简化模型不模拟 Cloud Run 的扩缩容算法。

按样例把「单实例并发上限」设为 16，「新版最小实例数」设为 2，「新版流量比例（%）」设为 10%。新版接到 10 个请求，预热容量是 32 个，缺口为 0。只把新版流量调到 50%，缺口变成 18 个。保持 50% 不变，把最小实例数调到 4，缺口又降到 0。

缺口表示有多少请求超出预热容量，不代表失败数。它提示你检查扩容速度和冷启动开销；实际尾部延迟要看压测或线上 p95（95% 的请求耗时不超过这个值）。预热更多实例也会增加费用。

## 实践实验

为部署在 Agent Runtime 上的 ADK agent 编写生产 MCP 服务 `mcp-incident-tools` 的 Cloud Run 规格。要求调用认证、实例上下限、Secret Manager 绑定、Direct VPC egress 和 10% 灰度流量。

## 交付产物

[`outputs/cloud-run-service-spec.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/31-cloud-run-deployment/outputs/cloud-run-service-spec.json) 定义了 Cloud Run 服务、IAM 调用策略、扩缩容边界、密钥挂载、VPC 出站方式和灰度流量比例。

## 验证

运行 Cloud Run 规格校验器与单元测试：

```bash
cd certifications/google/lessons/31-cloud-run-deployment
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

默认样例应输出 `"status": "approved"`。在 `outputs/cloud-run-service-spec.json` 中只把 `scaling.min_instances` 从 2 改成 0，重跑 `python3 code/main.py`，应看到 `"status": "blocked"`。恢复到 2 后再试 `auth.allow_unauthenticated: true`，确认同样被拒绝，最后还原文件。

校验器只检查本地 JSON 是否满足本课的发布规则，不会创建资源、测量延迟或切换流量。它要求灰度阶段至少有两个版本接收流量；回滚后的单版本配置不适用这项检查。

## 综合项目关联

第 38 课将 ADK 编排器与 Cloud Run MCP 服务组合起来，使用本课的认证、扩缩容和密钥管理检查。

## 考试决策思路

- **独立 MCP 服务器**、自定义 HTTP/gRPC 网关和多语言 agent 容器若需要无服务器扩缩容和按版本分流，选 **Cloud Run**。
- 内部 agent 调用 MCP 服务要求 **Cloud Run IAM 认证（`roles/run.invoker`）**，不要开启 `--allow-unauthenticated`。
- 交互任务设置 **`min_instances >= 1`** 保持预热，减少从零启动的等待。设置 **`max_instances`** 保护下游配额。
- 凭据存入 **Secret Manager**，通过 **Direct VPC egress** 访问私有 Cloud SQL 或 Memorystore 端点。

## 常见误区

### 内部 MCP 服务仍开启 `--allow-unauthenticated`

即使没有公开分享 URL，只要公网能访问又不要求认证，内部工具就可能被外部调用。

### 把密钥写死在明文环境变量里

明文变量可能出现在版本元数据和部署日志中。改从 Secret Manager 挂载。

### 不做灰度，直接切换全部流量

一旦 MCP 结构有误或 prompt 质量退化，所有用户都会立刻受影响。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Cloud Run | 无服务器容器 | 支持自动扩缩容、IAM 调用和按版本分流的 Google Cloud 托管容器平台 |
| `min_instances` | 预热实例 | 保持就绪的最少空闲容器数，用来缓解冷启动延迟峰值 |
| Direct VPC Egress | 私网连接 | 让 Cloud Run 直接向 VPC 子网发送流量，无需另设连接器虚拟机 |
| Secret Manager | 密钥保险箱 | 由 IAM 管控，支持按版本存储和运行时注入密钥的 Google Cloud 托管服务 |
| Revision Traffic Split | 灰度发布 | 全面推广前，先向新的不可变 Cloud Run 版本分配一小部分请求 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 4.2 节）
- [Cloud Run 文档](https://cloud.google.com/run/docs)
- [流量迁移、逐步发布与回滚](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration)：路由生效时间和在途请求的处理方式。
- [最小实例数](https://docs.cloud.google.com/run/docs/configuring/min-instances)：服务级和版本级配置的区别。通常优先采用服务级设置。
- [单实例并发上限](https://docs.cloud.google.com/run/docs/about-concurrency)：并发上限与实际处理能力的区别。
- 选读：`certifications/mcpa/lessons/19-transports-and-http-headers`
