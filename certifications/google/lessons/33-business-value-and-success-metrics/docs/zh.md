# 衡量生成式 AI 的业务价值、成本来源与投资回报

> 把技术指标与可量化的业务 KPI 相连，估算 token、依据检索和席位许可在内的总拥有成本，并落实云成本管理（FinOps）约束。

**类型：** 学习
**语言：** Python
**前置要求：** [评估模型输出并设计人工在环控制](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F04-output-evaluation-and-human-review)、[优先落地高价值的生成式 AI 用例和工作流](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F31-use-case-and-workflow-prioritization)
**预计时间：** ~30 分钟

## 学习目标
- 将输出技术指标（准确性、依据充分程度、时延）与业务 KPI（处理时长、采纳率、自助解决率、营收增长）配对
- 识别模型档位、输入与输出 token 数、依据检索调用、微调和席位许可等主要成本来源
- 比较自建、采购和混合方案的总拥有成本（TCO），包括工程、数据维护和人工审核
- 设计模型路由、上下文缓存、输出上限与预算提醒等 FinOps 控制措施
- 使用确定性 Python 模型验证生成式 AI 的商业论证和回本周期计算

## 将技术指标与业务价值联系起来

如果不能改善实际业务结果，95% 的依据充分率对财务总监也没多大意义。管理者要把**先行技术指标**、**业务 KPI** 和**总拥有成本（TCO）**放在一起看：

| 类别 | 示例 | 为什么重要 |
|---|---|---|
| **技术质量** | 依据充分率、引用准确率、p95 时延、安全拦截率 | 用户接触系统之前，先确认系统表现可靠 |
| **采纳与工作流** | 周活跃用户数、草稿采纳率、编辑距离 | 了解员工是否真的信任并保留 AI 输出 |
| **业务结果** | 平均处理时长、无需转人工的工单数、转化率提升、节省工时 | 对照基线量化财务或客户影响 |
| **总成本（TCO）** | 席位许可、API token 开销、检索和搜索费用、工程开发、人工在环审核 | 防止隐性运营成本吃掉节省的开支 |

```mermaid
flowchart LR
    Tech["技术指标<br/>（依据充分程度、时延）"] --> Adopt["工作流采纳<br/>（采纳率、周活跃用户数）"]
    Adopt --> Biz["业务价值<br/>（节省工时、客户满意度、营收）"]
    Cost["总成本来源<br/>（token、席位、检索、人工审核）"] --> ROI["月净收益<br/>与回本周期"]
    Biz --> ROI
```

## 控制生成式 AI 的主要成本

1. **选用恰当的模型档位**：把日常分类和抽取任务路由到更快、更便宜的 Gemini 档位，而非旗舰模型。
2. **精简和缓存上下文**：不要每次调用都重发相同的长系统指令或政策手册。
3. **限制输出 token 数**：控制回答长度，避免冗长回复推高单次请求开销。
4. **按用量特点选择计费方式**：集成 Gemini 的 Workspace 和 Gemini Enterprise 等按席位计费的 SaaS，适合每天使用、预算要求可预测的知识工作者。流量突发或高度定制的应用更适合按量计费的 API。
5. **为数据和人工审核留预算**：把文档整理、评估维护和人工审核工时都计入 TCO。

## 算一笔投资回报和回本周期的账

假设某客服组织为 120 名客服人员部署了能根据检索依据起草回复的助手：

- **潜在生产力收益：** 助手每月可节省 650 小时，综合人力成本为每小时 45 美元。
- **按采纳率调整：** 客服人员轻微修改后保留了 78% 的草稿，其余 22% 需要重写。实际每月毛收益为 `650 * 45 * 0.78 = $22,815`。
- **每月完整运营成本（TCO）：** 推理 API（2,400 美元）、Agent Search 依据检索（950 美元）、评估与运维（1,600 美元）和人工在环审计（2,200 美元），合计 `$7,150/month`。
- **每月净收益与回本周期：** 从 `$22,815` 中扣除 `$7,150`，净收益为 `$15,665/month`。一次性实施投入为 `$42,000`，回本周期是 `42,000 / 15,665 = 2.68 months`，明显短于财务总监要求的 6 个月。

如果管理层忽略采纳率或 FinOps，离线准确率再好也可能亏损。例如，prompt 调得不好，草稿采纳率降至 30%；或所有简单工单都路由到最贵的模型档位，且不缓存上下文。按上面的数字复算，单是采纳率降到 30%，月净收益仍有 1,625 美元，但回本约需 25.85 个月，已超过目标；若每月成本进一步超过 8,775 美元，净收益才会转负。

## 自建、采购和混合方案的 TCO 检查清单

- **采购（集成 Gemini 的 Workspace、Gemini Enterprise）：** 工程开销最低，见效最快，按席位计价便于预测。
- **混合（预训练 API 加托管 RAG）：** 集成工作量中等，用量上升时按量付费，机器学习维护工作少。
- **自建（定制 Agent Platform 流水线、微调、自托管 Gemma）：** 工程和机器学习运维的总成本最高。只有特殊工作流、严格时延要求或专有差异化优势带来的收益足以抵消持续成本时才值得。

## 交互实验

调整草稿采纳率、FinOps 效率与可行性阈值，观察一线采纳和成本管理如何使净投资回报从返工亏损转到收支平衡，进而创造净收益。

```figure
google-33-business-value
```

## 实践实验

阅读 `code/main.py` 和 `outputs/business-value-case.json`。检查器计算月毛收益、运营总成本（含推理、检索和人工审核开销）、月净收益与回本月数。缺少 KPI 基线、FinOps 上限或正的回本周期时，方案会被拒绝。

```bash
python3 certifications/google/lessons/33-business-value-and-success-metrics/code/main.py
```

## 交付产物

- `outputs/business-value-case.json`：可复用的客服生成式 AI 推广投资回报和总拥有成本模型，包含 FinOps 约束和从技术指标到业务 KPI 的映射。

## 验证

运行单元测试套件，验证净收益计算、回本周期、KPI 配对和 FinOps 约束检查：

```bash
python3 -m unittest discover -s certifications/google/lessons/33-business-value-and-success-metrics/code/tests -v
```

## 综合项目关联

在 Generative AI Leader 综合项目（`34-leader-rollout-strategy-capstone`）中，你要为跨季度推广的投资方案和 FinOps 约束提供依据。

## 官方资料

- [Google Cloud Generative AI Leader 考试指南](https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf) (checked 2026-12-11)
