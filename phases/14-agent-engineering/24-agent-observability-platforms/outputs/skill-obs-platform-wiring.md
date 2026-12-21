---
name: obs-platform-wiring
description: 用服务记录核验 agent 操作，比较可观测性平台。
version: 1.0.0
phase: 14
lesson: 24
tags: [observability, langfuse, phoenix, opik, datadog, tracing]
---

为现有 agent 设计可复盘的 trace。已有观测平台时先用它。

## 定义判定

1. 写下动作、目标和派发前需要的授权。
2. 确定哪份服务记录能证明操作对该目标产生了什么效果。
3. 写两个运行时状态完全相同的合成案例，其中仅一个操作符合用户要求。
4. 删除一例的结果证据，写明重试前应回查的记录。

产品要求没说清授权时，记下待确认的问题，将结果标成未知。

## 比较平台

让每个平台处理同一批案例。检查评审能否找到：

- 各动作的会话、trace 与父 span。
- 实际用的 prompt 版本和目标对应的授权。
- 服务回执与第一次违规的 span。
- 两个版本在同一案例上的判定变化。

可以在 Langfuse 对比会话，在 Phoenix 标注工具 span，或在 Opik 比较 prompt 实验。推荐平台前核对部署、许可和留存要求。

## 交付实现

- `instrumentation.py`：记录会话、trace、span、父节点和操作的不透明 ID，导出前去掉私密内容。
- `judge.py`：逐条 trace 核对授权与实际结果，返回 span ID、理由和判定。需要解释判断的标准再交给模型。
- `dashboards.md`：运行时错误、任务失败和结果未知分开显示，各自给出分母与抽样规则。
- `README.md`：记录选型、访问控制和离线复现命令。

重放时禁用写操作。工具重试时用操作 ID 关联各次尝试，并核对实际产生了几次不同的效果。

第 26 课接着归类失败，第 30 课比较版本。
