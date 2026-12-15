# 配置 Amazon Bedrock Guardrails

> 防护机制是运行在模型之外的策略。它既检查输入也检查输出，不能靠一句 prompt 把它关掉。

**类型：** 构建
**语言：** Python
**前置要求：** [06](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F06-bedrock-fundamentals)、[19](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F19-prompt-management-and-governance)
**预计时间：** 约 65 分钟

## 学习目标

- 配置内容过滤器、禁止话题、词语过滤器和敏感信息过滤器
- 用上下文依据检查拦截缺乏依据或答非所问的回答
- 为模型调用、agent 和知识库配置防护，或通过 ApplyGuardrail 独立应用
- 为防护配置管理版本，用已标注的放行与拦截案例测试
- 为个人身份信息选择拦截或掩码处理

## 核心概念

任务 3.1 涵盖输入与输出安全控制。Amazon Bedrock Guardrails 按你定义的策略评估文本，可以在用户输入、模型输出或两者中拦截内容、遮盖敏感值。它运行在模型之外，所以藏在文档里的指令或设计巧妙的 prompt 不能把它关掉。可以通过 Converse 和 InvokeModel 将防护用于 Bedrock 模型，也可用于 Bedrock Agents 和 Knowledge Bases。通过 `ApplyGuardrail` API 还能单独检查任意模型的内容或文本，例如 SageMaker AI 端点或第三方模型的输出。

## 策略

**内容过滤器**检测仇恨、侮辱、色情、暴力和不当行为等有害类别。输入和输出可分开设置强度（无、低、中、高）。prompt 攻击过滤器检测输入中的越狱和 prompt 注入。

**禁止话题**用自然语言和几条例句描述应用不得讨论的主题，例如保险助手不应提供“投资建议”。

**词语过滤器**拦截精确匹配的词语或短语，支持托管的粗俗用语清单。

**敏感信息过滤器**可以检测姓名、电子邮箱、电话号码、账号等个人身份信息（PII），也支持自定义正则表达式。按类型选择拦截请求或遮盖具体值，例如替换为 `{EMAIL}`，这样对话可以继续，又不会暴露原值。

**上下文依据检查**从两个角度给回答打分：是否得到所给来源的支持，以及是否回答了用户的问题。低于设定阈值就拦截，主要用于减少 RAG 和摘要任务中的幻觉。

**自动推理检查**依据从政策文档提取的形式化规则验证回答，适合必须严守精确规则的场景。

内容被拦截后，防护机制改为返回预先配置的输入拦截消息或输出拦截消息。

## 选择处理方式

绝不能放行的内容应直接拦截，例如索求自伤操作指导的请求，或会留存日志的聊天中出现的信用卡号。若希望对话继续，但某个值不能进入日志或其他系统，例如客服工单摘要里的邮箱，就用掩码。依据检查的阈值需要权衡误拦和幻觉，应该用标注集确定，不要凭感觉猜。

## 版本与测试

和 prompt 一样，防护配置也有工作草稿和编号版本。生产环境调用具体版本。每个版本都应通过一组包含放行和拦截样例的测试集，既有不能误拦的合理问题，也有必须拦下的攻击与违规内容。既要测量有害输入的拦截率，也要测正常输入的误拦率。即使挡住所有攻击，如果误拦了 20% 的正常问题，产品也不合格。

通过防护追踪和 CloudWatch 指标查看命中了哪条策略。定期复核被拦截的输入，既能发现新的攻击模式，也能看出哪些禁止话题范围过宽。

## 多层防护

Guardrails 只是其中一层。仍要验证输入、让工具遵循最小权限、检查输出结构，并对高影响动作安排人工复核。如果需要自定义逻辑，还能用 Lambda 和 Amazon Comprehend 预处理，在文本送到模型之前检测个人身份信息或有害内容。

## 常见坑

- 只在输入端应用防护，完全不检查模型输出。
- 没测误拦率，就把所有过滤器调到最高强度。
- 生产环境直接指向防护草稿。

## 交互实验

```figure
aws-27-bedrock-guardrails
```

“防护结果”交互图可以切换场景。依次选择“待检查文本”中的各个选项，查看结果前先做预测，再与图中显示的结果和理由对照。这三个场景与本课检查程序中的判断一一对应。

## 实践实验

把参考配置的依据检查阈值降至 0.2，对标注样例运行检查。再把邮箱过滤从掩码改为拦截，判断产品需要哪种表现。补充两个接近禁止话题、但本身合理的问题，确认都能通过。

## 交付产物

从 [`outputs/guardrail-config.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/27-bedrock-guardrails/outputs/guardrail-config.json) 开始。其中包含防护策略、生产版本，以及已标注的放行与拦截样例。把自己的版本另存为单独的文件，以便和参考版本对照并重新运行检查。

## 验证

从仓库根目录运行：

```bash
cd certifications/aws/lessons/27-bedrock-guardrails
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将你的 JSON 文件路径作为第一个参数传给 `code/main.py`。检查程序会验证策略，并用确定性防护模拟器重放标注案例。如果文件没有通过检查，程序会打印每个阻断问题，并以非零状态码退出。所有数据都在本地处理，无须 AWS 凭证。

## 综合项目关联

[综合项目](https://aieng-zh.cn/lesson?path=certifications%2Faws%2Flessons%2F39-agentcore-agent-capstone)中的 agent 在每轮用户输入和每次回答上应用这套防护，并报告拦截率与误拦率。

## 官方资料

- [AWS 认证生成式 AI 开发者专业级（AIP-C01）考试指南](https://docs.aws.amazon.com/pdfs/aws-certification/latest/ai-professional-01/ai-professional-01.pdf)
- [Amazon Bedrock Guardrails 组件](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html)
- [使用 ApplyGuardrail API](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-use-independent-api.html)
- [上下文依据检查](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-contextual-grounding-check.html)

本课程由社区独立编写，不隶属于 Amazon Web Services，也未获其认可、赞助或授权。上游于 2026 年 12 月对照 AWS 文档核验了产品行为。生产环境依赖具体功能前，请再次查阅最新文档。
