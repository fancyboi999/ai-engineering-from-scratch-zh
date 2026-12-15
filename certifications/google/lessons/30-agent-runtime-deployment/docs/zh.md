# 在 Agent Runtime 上部署 agent

> 希望托管扩缩容、会话和追踪，并原生部署 ADK agent，就选 Agent Runtime（原 Vertex AI Agent Engine）。

**类型：** 动手构建
**语言：** Python
**前置要求：** [用 ADK 开发自定义 agent 与选择模型](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F26-adk-agent-development)、[会话、Memory Bank 与上下文管理](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F27-state-and-sessions)
**预计时间：** ~120 分钟

## 学习目标

- 在 Agent Runtime（原 Vertex AI Agent Engine）、Cloud Run 和 GKE 之间选择合适的部署环境
- 锁定依赖，为 Agent Runtime 打包 ADK agent，接入托管 Sessions、Memory Bank 和 Cloud Trace
- 规划开发、预发布、生产环境之间的晋级流程，指定评测门槛和回滚目标
- 为服务落实 IAM 最小权限，核对 VPC Service Controls 兼容性，并在 Agent Registry 注册
- 检查部署清单的运行时选择、可观测性、安全身份和回滚准备

## 问题背景

平台团队用 Python 和 ADK 开发了一个使用 Gemini、托管 Sessions 和 Memory Bank 的 agent。上线前，工程师在三种方案之间犹豫：自建 GKE 集群并配置扩缩容和追踪边车、在 Cloud Run 上用 FastAPI 封装，或直接部署到 **Agent Runtime**（原 **Vertex AI Agent Engine**）。选 GKE 会多出几周不必要的集群运维。但不锁定依赖、不做评测、没有可回滚的版本，第一次改 prompt 就可能引发线上故障。

选择部署运行时是 Professional Agentic Architect 考试第 4.2 节的核心架构决策。

## 核心概念

### 比较 Google Cloud 上的 agent 运行时

| 运行时 | 适用场景 | 运维负担 | 主要优势 |
|---------|----------|--------------------|---------------|
| **Agent Runtime**（原 Vertex AI Agent Engine） | 需要托管会话、Memory Bank、追踪和自动扩缩容的 ADK 或其他 Python 框架 agent | 最低 | 原生集成 ADK，托管 Sessions 和 Memory Bank，内置 Cloud Trace、Cloud Logging 和 Agent Identity |
| **Cloud Run** | 自定义 HTTP/gRPC 服务、独立 MCP 服务器、多语言运行时或自定义容器中间件 | 低 | 可缩到零或保留最少实例，自定义容器、按版本分流、VPC 出站 |
| **GKE** | 用 GPU 自托管开放模型、隔离编程沙箱、长期有状态任务或定制网络 | 高 | 完整的 Kubernetes 控制权、GPU 节点池、gVisor 沙箱 Pod、自定义边车 |

```mermaid
flowchart TB
    Q1{"需要 GPU 自托管模型<br/>或自定义 K8s 沙箱？"}
    Q1 -->|是| GKE["GKE"]
    Q1 -->|否| Q2{"需要多语言自定义容器<br/>或独立 MCP 服务器？"}
    Q2 -->|是| CR["Cloud Run"]
    Q2 -->|否| AR["Agent Runtime<br/>（原 Agent Engine）"]
```

### 为 Agent Runtime 打包生产版本

可上线的部署要满足五项条件：

1. **锁定依赖，固定构建产物**：锁定 ADK 和 Python 包版本，让预发布和生产环境执行同一份代码。
2. **专用 Agent Identity**：给部署后的 agent 分配独立的最小权限身份，不使用开发者凭据或默认 Compute Engine 服务账号。
3. **托管 Sessions、Memory Bank 与 OpenTelemetry 追踪**：开启 Cloud Trace 和结构化 Cloud Logging，从上线第一天起就能观察每次工具调用和模型交互。
4. **通过评测后再上线**：在预发布环境自动评测质量和安全性，通过后才切换生产流量。
5. **可验证的回滚目标**：记录上一个已验证的稳定版本 ID，设置错误率或延迟骤升时自动回滚的触发条件。

## 交互实验

```figure
google-30-runtime-choice
```

切换上方的任务约束，比较何时适合 Agent Runtime、Cloud Run 或 GKE。

## 实践实验

为 ADK 故障分流 agent 编写 Agent Runtime 部署清单。锁定依赖、开启托管 Sessions 与 Cloud Trace，绑定专用 Agent Identity，在 Agent Registry 注册，并定义从预发布到生产的评测门槛和回滚目标。

## 交付产物

[`outputs/agent-runtime-deploy.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/30-agent-runtime-deployment/outputs/agent-runtime-deploy.json) 写明运行时选择依据、依赖锁定、Agent Identity、可观测性钩子、预发布评测条件和回滚配置。

## 验证

运行 Agent Runtime 部署校验器与单元测试：

```bash
cd certifications/google/lessons/30-agent-runtime-deployment
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

移除 `previous_stable_version` 或关闭 `staging_eval_gate_passed`，确认校验器阻止发布。

## 综合项目关联

第 38 课把这套部署检查清单与运行在 Cloud Run 的 MCP 工具服务器配合使用，还原 Google Cloud 上的生产部署结构。

## 考试决策思路

- ADK agent 需要托管扩缩容、原生 Sessions 和 Memory Bank、内置可观测性且希望少做运维，选 **Agent Runtime（原 Vertex AI Agent Engine）**。
- 容器化 Web API、非 Python 运行时或需按版本精细分配流量的独立 MCP 服务器，选 **Cloud Run**。
- 需要 GPU 节点池来自托管开放模型、gVisor 编程沙箱或定制 Kubernetes 网络，选 **GKE**。
- **锁定依赖**、**通过预发布评测**并**准备好已验证的回滚版本**，三者缺一就不要把新版本直接推上生产环境。

## 常见误区

### 为标准 ADK agent 专门开 GKE 集群

无状态 ADK + Gemini agent 通常无需自行升级集群、管理节点扩缩容和维护监控设施。

### 用默认计算服务账号部署

默认账号可能已有类似 Editor 的宽泛权限。应绑定最小权限的专用 Agent Identity 或自定义服务账号。

### 不锁定依赖

`requirements.txt` 不指定版本，生产部署就可能比预发布多安装一次破坏兼容性的 SDK 更新。

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|-----------------|------------------------|
| Agent Runtime | 托管 agent 宿主 | Gemini Enterprise Agent Platform 用于部署和扩缩容的托管运行时，原名 Vertex AI Agent Engine |
| Staging Eval Gate | 质量关卡 | 新版 agent 升级到生产前必须在预发布环境通过的一套自动评测 |
| Rollback Target | 可靠的旧版本 | 错误率或延迟突破服务目标时，可立即接管流量的上一稳定版本的固定 ID |
| Agent Identity | agent 的身份 | 专用于已部署 agent 的最小权限 IAM 主体，使资源访问可追溯 |
| Cloud Trace | 分布式追踪 | Google Cloud 托管的追踪后端，记录 prompt、工具和子 agent 各环节的端到端延迟 |

## 延伸阅读

- [Professional Agentic Architect 考试指南](https://services.google.com/fh/files/misc/professional_agentic_architect_exam_guide_english.pdf)（第 4.2 节）
- [Vertex AI 名称变更](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes)（Agent Engine 更名为 Agent Runtime）
- 选读：`certifications/claude/lessons/26-production-observability-latency-and-cost`
