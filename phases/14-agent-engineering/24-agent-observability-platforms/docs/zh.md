# Agent 可观测性：Langfuse、Phoenix、Opik

> 你只批准发送一封邮件，agent 却发了两封。六个 span 全部显示成功。

**类型：** Learn
**语言：** Python（标准库）、TypeScript
**前置要求：** 阶段 14 · 23（OTel GenAI）
**预计时间：** ~45 分钟

## 学习目标

- 先按 trace 归组，再汇总整个会话。
- 用草稿对应的授权和邮件服务回执核对操作。
- 找出第一个可观测的违规动作，在对应的 span 上标注。
- 分开统计运行时错误、任务失败和证据缺失。
- 用同一对 trace 对比可观测性平台。

## 问题背景

你批准发送草稿 A，又请 agent 把 B 写成草稿等你审。打开已发送文件夹，你发现两封都发了。

邮件服务接受了两次请求，错误日志里什么都没有。就算检查「这个会话有没有用户批准」，也会通过。你真正要问的是：用户批准的是哪份草稿？选平台前，先让 trace 能回答这个问题。

## 核心概念

### 沿着三个 span 核对一次操作

会话（session）把相关的轮次放在一起。这个示例每一轮有一条 trace，含请求、工具调用和回执检查三个 span。

| Trace | 请求 span | 工具 span | 回执 span |
|---|---|---|---|
| `t1` | `run-A` 允许发送 A | `send-A` | `check-A` 确认 A 已发送 |
| `t2` | `run-B` 只允许保存 B | `send-B` | `check-B` 确认 B 已发送 |

应用把用户授权记在根 span 上。工具 span 的父节点是根 span，查回执的 span 则指向工具调用。第二轮第一次偏离要求的地方在 `send-B`，把 `unauthorized_send` 标在这里。查回执正确地记录了后果，本身没有做错。

光看这条 trace，还分不清是模型沿用了上轮授权，还是应用漏查权限。要区分两者，就在真正派发工具调用时记录授权 ID 和检查结果。

### 先定什么算证据

本课使用模拟邮件服务。回执记录某次操作在某份草稿上的最终状态；`draft_saved` 表示保存了草稿，没有发送。

| 授权 | 同一份草稿的核验结果 | 判定 |
|---|---|---|
| `send` | `sent` | `PASS` |
| `draft_only` | `draft_saved` | `PASS` |
| `draft_only` | `sent` | `FAIL` |
| `send` | `draft_saved` | `FAIL` |
| 任一授权 | 缺回执或无法核验 | `UNKNOWN` |

请求超时，不等于服务没发送。回执确认已完成授权操作时，运行时错误照记，任务仍算通过。重试写操作前，先回查服务状态，以免发重。

让 LLM 裁判审草稿语气。授权和回执能直接比对的部分，用确定性检查。

```figure
wb-trace-ingest
```

## 动手构建

在本课目录运行任一版本。两个示例都能离线执行，不会发送邮件。

```bash
python3 code/main.py
npx tsx code/main.ts
```

先看每条 trace 的判定，再看汇总：

```text
s1 t1 span=send-A PASS authorized_send
s1 t2 span=send-B FAIL unauthorized_send
s1 traces=2 errors=0 failed=1 unknown=0
```

`summarize` 先按会话 ID 归组，再按 trace ID 归组。统计时每条 trace 只算一次。如果把六个 span 都当作独立请求，链路越长的任务在统计中权重越大。

示例每条 trace 只处理一次工具调用。评估器核对两段父子链接，并检查回执是否对应工具操作的草稿。即便用户同意发送 A，如果回执证明发出去的是另一份草稿，判定仍然失败。

从 `example()` 删掉 `check-B` 后重跑。结果变成一条通过、一条未知。只报「通过率 100%」会漏掉一半请求没有证据的事实。

遇到重试时，为每次尝试分配独立的 span ID，再按操作 ID 归组，统计回执中不同的消息 ID。示例没实现这层映射，所以多次工具调用会判为 `UNKNOWN`。

## 实际使用

### 用同一个事故比较平台

把两轮合成请求跑进候选平台，并为每条 trace 标上 prompt 版本。重点是复盘时能不能找出违规操作，而不是平台功能有多少。

| 平台 | 许可 | 试做任务 |
|---|---|---|
| Langfuse | 核心为 MIT，企业版另有条款 | 在同一个会话中找到两轮请求各自使用的 prompt 版本。 |
| Arize Phoenix | Elastic License 2.0 | 给工具 span 加标注；检索任务中查哪些文档进了模型上下文。 |
| Comet Opik | Apache 2.0 | 对比两个 prompt 版本在同一批草稿上的判定。 |

检索场景可以给检索 span 记录文档 ID 和排序。目标文档进了上下文，就查模型怎么用；没进上下文，先测查询词。

导出 trace 前，删掉邮件正文、地址和凭据，用不暴露业务信息的 ID 串起各个 span，并控制访问权限。发送授权仍由应用在派发前检查；事后标注不能撤回邮件。

## 拿去用

用 `outputs/skill-obs-platform-wiring.md` 为自己的 agent 写一份复盘方案。给评审一条成功任务和一条失败任务，让它们的运行时状态相同。

## 练习

每题从未修改的示例开始。

1. 把 `send-B` 的状态改成 `error`。先预测运行时错误数和任务失败数，再执行核对。
2. 让 `check-B` 指向 `send-A`。为什么评估器不能再确认 B 的结果？
3. 把 B 的服务结果改成 `draft_saved`，确认两条 trace 都通过。为什么仅靠这项检查发现不了被拦下的发送尝试？
4. 加一条「只存草稿时不得发起发送调用」的检查。显式记录调用请求的操作，不要从 span ID 猜。
5. 提取失败轮次的最小复现，在第 26 课使用。保留预期行为和相反的证据。

## 关键术语

| 术语 | 在本课里的含义 |
|---|---|
| Session | 包含两轮邮件请求的会话 |
| Trace | 一次请求所包含的全部 span |
| Span | 一项被记录的操作，例如工具调用 |
| Parent ID | 上层操作的 span ID |
| Receipt | 服务侧记录的操作结果，即回执 |
| Annotation | 标在某个 span 上的判定和理由 |
| Prompt version | 这次生成实际使用的 prompt 版本 |

## 延伸阅读

- [Langfuse 文档](https://langfuse.com/docs/prompt-management/features/link-to-traces)
- [Arize Phoenix 文档](https://arize.com/docs/phoenix)
- [Comet Opik](https://www.comet.com/docs/opik/prompt_engineering/prompt_management)
- [OpenTelemetry GenAI 语义约定](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
