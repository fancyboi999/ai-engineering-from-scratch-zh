# 推动生成式 AI 落地与变革管理

> 只有技术，改变不了团队的工作方式。想让生成式 AI 持续发挥作用，需要管理层支持、分角色培训、明确的使用规则和持续运转的反馈机制。

**类型：** 学习
**语言：** Python
**前置要求：** [优先落地高价值的生成式 AI 用例和工作流](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F31-use-case-and-workflow-prioritization)、[用负责任的 AI、隐私控制和 SAIF 治理 AI 系统](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F05-responsible-ai-and-data-governance)
**预计时间：** ~30 分钟

## 学习目标
- 诊断常见的推广障碍，包括未经批准私自使用 AI、工作流程不顺、技能不足和员工不信任
- 针对高管发起人、部门骨干、日常使用者和治理审核人，制定分角色培训与支持计划
- 明确可接受使用政策，提供获批的工作空间，让员工无需私自使用 AI 也能高效工作
- 组织分阶段推广，建立试点用户组、prompt 库和结构化反馈闭环
- 用确定性 Python 检查器验证企业变革管理的准备计划

## 为什么不做变革管理，试点就会停滞

许多生成式 AI 试点刚演示时很惊艳，90 天后却没人坚持使用。根源常在组织而非技术：

| 障碍 | 表现 | 实际对策 |
|---|---|---|
| **影子 AI** | 员工把机密数据粘进未经批准的个人版工具 | 提供获批的企业工具（集成 Gemini 的 Workspace、Gemini Enterprise），配套清晰的使用规则 |
| **技能缺口** | 员工只写一句模糊的 prompt，结果不好就放弃工具 | 举办分角色工作坊，整理实用的内部 prompt 库 |
| **流程不顺** | AI 在独立门户中，与日常工具脱节 | 将 AI 嵌进 Gmail、Docs、CRM 和工单系统等现有工具 |
| **不信任或担心失业** | 员工因害怕或怀疑而隐瞒使用情况、抵制自动化 | 说明 AI 如何辅助员工，指定人工审核人，公开推广目标 |
| **没有反馈闭环** | 不良输出没人上报，质量悄悄下降 | 安排部门骨干定期答疑，把应用内反馈送给产品负责人 |

```mermaid
flowchart LR
    Policy["可接受使用政策<br/>和获批工具"] --> Pilot["试点用户组<br/>和 AI 推广骨干"]
    Pilot --> Playbooks["分角色培训<br/>和 prompt 库"]
    Playbooks --> Rollout["广泛推广<br/>嵌入日常工作流"]
    Rollout --> Feedback["反馈闭环<br/>和使用遥测"]
    Feedback --> Playbooks
```

## 分角色培训与支持方案

一套全员大会幻灯片改变不了日常习惯，因为不同岗位需要做的决定各不相同：

1. **高管发起人（2 小时）：** 负责项目组合排序、分配预算、跨部门协调和公开沟通。明确 AI 的目标是增强员工能力，而不是暗中裁员。
2. **部门 AI 推广骨干（8 小时）：** 每约 20 名员工配一位熟练用户。他们身在团队内部，建设本部门的 prompt 库，每周安排答疑时间，辅导有疑虑的同事，并把一线问题汇报给 IT 和平台团队。
3. **日常使用者（4 小时）：** 在实际使用的 Gmail、Docs、Sheets、Gemini Enterprise 或 CRM 中动手练习，学习如何给任务写 prompt、核实疑似幻觉、检查引用和遵守使用边界。
4. **治理与合规审核人（4 小时）：** 就 Google 安全 AI 框架（SAIF）、隐私问题升级路径、事件报告和人工在环抽样审计达成共识。

## 消除影子 AI，不牺牲效率

如果只用防火墙封掉个人版 AI 网站，却不给合规替代品，员工就会转用私人手机和家里的电脑。管理者应同时做好三件事：

- **先批准安全的企业工具：** 在企业 IAM 管理和数据保护承诺下启用集成 Gemini 的 Google Workspace 或 Gemini Enterprise。
- **用通俗语言公布可接受使用政策：** 逐项列明公开、内部、机密和受监管的个人身份信息分别可以进入哪些工具，要求面向外部的输出经过人工核验。
- **每 14 天完成一轮反馈：** 把活跃使用数据与推广骨干访谈结合起来，趁员工还没回到私人工具前，消除流程障碍、改进效果不佳的 prompt 模板、补齐缺失的连接器。

## 常见考试陷阱

- **把培训当成一次性的上线活动：** 没有骨干定期答疑、更新 prompt 库和反复收集反馈，使用率几周内就会下降。
- **向一线员工隐瞒 AI 项目目标：** 隐瞒容易引发猜疑和抵触。让一线客服参与试点设计，可以增强参与感，提高草稿采纳率。

## 交互实验

调整培训和推广骨干、政策和管理层支持，以及试点就绪阈值，看看当前方案适合全面推广、只在试点组内运行，还是面临影子 AI 风险。

```figure
google-32-adoption-change
```

## 实践实验

阅读 `code/main.py` 和 `outputs/adoption-change-plan.json`。检查器核实推广方案是否指定了高管发起人、公布了可接受使用政策、提供获批的企业工具替代影子 AI、覆盖所有目标角色的培训，并规定了定期反馈的频率。

```bash
python3 certifications/google/lessons/32-adoption-and-change-management/code/main.py
```

## 交付产物

- `outputs/adoption-change-plan.json`：可复用的企业变革管理与培训支持蓝图，覆盖分角色培训路线、推广骨干配置和从影子 AI 迁出的控制措施。

## 验证

运行单元测试套件，验证发起人检查、影子 AI 政策执行、角色覆盖与反馈周期：

```bash
python3 -m unittest discover -s certifications/google/lessons/32-adoption-and-change-management/code/tests -v
```

## 综合项目关联

在 Generative AI Leader 综合项目（`34-leader-rollout-strategy-capstone`）中，试点要扩大到全公司，必须先通过变革管理就绪检查。

## 官方资料

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf) (checked 2026-12-11)
