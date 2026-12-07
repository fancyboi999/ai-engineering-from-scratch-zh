# AI 工程术语表

当某节课、论文、模型卡或代码审查提到一个术语的速度快过解释它的速度时，请查阅这份术语表。先按准确术语或别名搜索，阅读直接定义，再通过实际使用说明把它和你能构建的系统联系起来。

每个词条归入一个学习分类。`相关术语` 会给出下一批值得了解的概念，而不是强制规定学习路径。定义描述的是常见的工程含义，但不同提供商的实际行为可能不同。若 API 契约或模型卡与通用定义冲突，以当前官方文档为准。

十二个分类分别是：数学与训练；模型与推理；数据与表示；检索与生成；Prompt 与上下文；Agent 与工具；评估与安全；AI-native 开发；基础设施与服务；可靠性与运维；安全与治理；多模态系统。

## A

### Activation Checkpointing
- **分类:** 数学与训练
- **实际含义:** 一种训练显存优化技术：只保存部分前向传播激活值，在反向传播时重新计算未保存的激活值。
- **为什么重要:** 它通过用额外计算换取更少的激活值存储，使你能在固定显存预算内训练更大的模型或更长的序列。
- **实际使用:** 对占显存较多的 transformer block 做 checkpoint，测量每步额外耗时，并将故障恢复 checkpoint 与激活值重算配置分开管理。
- **常见混淆:** Activation checkpointing 不是用于持久化训练状态的 checkpoint。它帮助一次前向和反向传播装进内存，却不能在运行崩溃后恢复训练。
- **相关术语:** Autograd, Backpropagation, Checkpoint, Mixed Precision
- **来源:** [Training Deep Nets with Sublinear Memory Cost](https://arxiv.org/abs/1604.06174)

### Activation Function
- **分类:** 数学与训练
- **常见说法:** 层与层之间的非线性运算。
- **实际含义:** 激活函数是神经网络对每一层输出施加的非线性函数，例如 ReLU、GELU 或 sigmoid。没有它，任意多层线性层的堆叠都会坍缩成一层线性层，所以 100 层网络也只能画出直线形的决策边界。常见的默认选择 ReLU 就是 `max(0, x)`。
- **为什么重要:** 这个选择决定梯度能否顺利传回整个网络。sigmoid 的导数最大不超过 0.25，所以十层 sigmoid 就可能把梯度缩小到原来的百万分之一以下。ReLU 对正输入传递的梯度恰好为 1，这正是深层网络变得可训练的原因。
- **实际使用:** 一层计算 `g(Wx + b)`，其中 `g` 就是激活函数。卷积网络用 ReLU 或其近亲，transformer 用 GELU 或 SiLU；需要输出概率时，在输出层使用 softmax 或 sigmoid。如果大量单元对所有输入都输出 0，请检查是否出现了 dead ReLU。
- **常见混淆:** 激活函数与损失函数：激活函数塑造网络内部每一层的输出，损失函数则拿最终预测与目标比较打分；softmax 是激活函数，交叉熵是损失函数。
- **学习课程:** [Activation Functions](../phases/03-deep-learning-core/04-activation-functions/)
- **相关术语:** ReLU, Softmax, Gradient, Backpropagation, Loss Function

### Adam (Optimizer)
- **分类:** 数学与训练
- **常见说法:** 不假思索就会用的优化器。
- **实际含义:** Adaptive Moment Estimation。它将梯度的指数滑动平均与梯度平方的指数滑动平均结合起来，进行偏差校正，并为每个参数自适应调整更新尺度。它是一个有用的基线，但仍需要合适的学习率和调度策略。
- **常见混淆:** Adam 是很强的基线，并不是放之四海皆准的最佳优化器。
- **来源:** [Adam paper](https://arxiv.org/abs/1412.6980)
- **相关术语:** AdamW, Optimizer, Learning Rate

### AdamW
- **分类:** 数学与训练
- **常见说法:** 修正了 weight decay 的 Adam。
- **实际含义:** Adam 的一种变体，将 weight decay 与基于梯度的参数更新解耦。相比在 Adam 经自适应缩放的梯度中加入 L2 惩罚，这让参数收缩行为更容易理解。
- **常见混淆:** 解耦的 weight decay 并不意味着 AdamW 总是最优。模型、数据和训练规模仍会决定最佳的优化器与调度策略。
- **来源:** [Decoupled Weight Decay Regularization](https://arxiv.org/abs/1711.05101)
- **相关术语:** Adam (Optimizer), Weight Decay, Optimizer

### Admission Control
- **分类:** 可靠性与运维
- **实际含义:** 在请求被接收前进行的准入闸门；它依据系统当前的容量、优先级和策略，决定请求是否可以进入容量受限的队列或服务。
- **为什么重要:** 在可控边界拒绝过量工作，能保护已准入请求免受队列增长、超时级联和资源耗尽的影响。
- **实际使用:** 估算请求成本，检查租户和系统容量，原子地预留所需预算；拒绝时明确哪个范围过载。只有在条件暂时存在且调用方重试预算允许时，才提供重试指引。
- **常见混淆:** Admission control 在接收前起作用。Load shedding 则可在入口、队列、依赖或其他过载边界拒绝或移除工作。
- **相关术语:** Load Shedding, Backpressure, Rate Limit, Saturation
- **来源:** [Google SRE: Handling Overload](https://sre.google/sre-book/handling-overload/)

### Agent
- **分类:** Agent 与工具
- **常见说法:** 能独自思考和行动的自主模型。
- **实际含义:** 一种软件系统，让模型为达成目标选择行动、观察工具或环境结果，并在编排策略下继续执行。Agent 可以使用循环、状态机、工作流引擎或人工审批；模型只是其中一个组件，并非整个系统。
- **为什么重要:** 可靠性来自模型周围的 harness、工具契约、状态、权限和验证机制。
- **实际使用:** 一个编程 agent 会读取仓库上下文、提出补丁、在沙箱中运行测试，并在部署前停下来等待审批。
- **常见混淆:** 自主性是委托权限的程度，并非每个 agent 都必须具备的属性。
- **学习课程:** [The Agent Loop](../phases/14-agent-engineering/01-the-agent-loop/)
- **相关术语:** Agent Harness, Agent State, Tool Contract, Human-in-the-Loop (HITL)

### Agent Harness
- **分类:** Agent 与工具
- **实际含义:** Agent harness 是包在语言模型外面、把模型变成可工作 agent 的软件。它负责组装上下文、暴露工具、运行"模型调用与工具结果"的循环、管理状态、施加限制、记录 trace，并决定 agent 应继续、重试、提问还是停止。模型提供决策，其余都由 harness 完成。
- **为什么重要:** 即使使用同一个模型，两个系统的表现也可能大相径庭，因为它们的 harness 提供了不同的上下文、工具、反馈与安全边界。
- **实际使用:** 你的 harness 可以限制 agent 最多进行五次工具调用，在每个被接受的补丁后持久化 checkpoint，并要求完成前通过指定的测试命令。最小可用的版本只需要一份根指令文件、一份状态文件和一块 agent 每轮都会读取的任务看板。
- **常见混淆:** Agent harness 与 agent framework：framework 是用来构建 agent 的库，harness 是围绕某个模型运行的系统。Agent harness 与 eval harness：eval harness 让模型跑测试任务并打分。Agent harness 的范围比 prompt 模板更大，但比完整产品更小。
- **学习课程:** [Minimal Agent Workbench](../phases/14-agent-engineering/32-minimal-agent-workbench/); [The Agent Loop](../phases/14-agent-engineering/01-the-agent-loop/)
- **相关术语:** Agent, Tool Contract, Agent State, Verification Gate, Sandbox, Orchestration

### Agent Memory
- **分类:** Agent 与工具
- **实际含义:** 存储在模型外部、供后续 agent 步骤按需选取的信息，例如既往决策、用户偏好、任务过程片段或已验证事实。
- **为什么重要:** 它让 agent 在一个上下文窗口之外仍能保持连续性，而不必把所有历史事件都塞进每个 prompt。
- **实际使用:** 保存带来源的精简任务结果，仅在相关时检索，并允许用户查看或更正持久化的个人信息。
- **常见混淆:** Agent memory 不等同于 agent state。State 跟踪当前运行，memory 则保存供未来运行选择性使用的信息。
- **相关术语:** Agent State, Context Engineering, Checkpoint, Semantic Cache
- **来源:** [Generative Agents](https://arxiv.org/abs/2304.03442)

### Agent State
- **分类:** Agent 与工具
- **实际含义:** agent 跨步骤携带的显式数据，例如当前目标、已完成操作、工具结果、待解决问题、预算、审批和产物引用。
- **为什么重要:** 显式 state 能让长任务可恢复、可检查，也更少依赖模型从对话记录中重建进度。
- **实际使用:** 在一个类型化对象中保存已选择的 issue、修改过的文件、最新测试结果和剩余检查项，并在每次操作后更新它。
- **常见混淆:** State 不等同于对话历史。记录是证据；state 是用于决定下一步做什么的精简运行记录。
- **学习课程:** [Repository Memory and State](../phases/14-agent-engineering/34-repo-memory-and-state/)
- **相关术语:** Checkpoint, Durable Execution, Context Engineering, Handoff

### Agent Skill
- **分类:** Agent 与工具
- **实际含义:** Agent skill 是一个教 AI agent 如何完成某一类任务的指令文件夹。入口是带有名称和描述的 `SKILL.md` 文件，另可附带参考资料、脚本和资源文件。兼容的运行时起初只向 agent 展示描述，等任务需要时才加载完整指令。
- **为什么重要:** 它把可复用的任务知识与单次对话分开打包，同时让更深层的上下文和确定性的辅助脚本可按需取用。Agent 可以携带很多 skill，而不必为暂时用不到的 skill 消耗上下文。
- **实际使用:** 发布简短的名称和路由描述，激活后才加载工作流，任务走到相应分支时再读取该分支的参考资料。例如，release-notes skill 可以在 `SKILL.md` 里保存团队的格式规范，并附一个收集已合并 pull request 的脚本。
- **常见混淆:** Agent skill 与 tool：tool 是 agent 可以调用的函数，skill 是告诉 agent 如何工作的指令。Agent skill 与 MCP server：MCP server 通过协议暴露工具和数据，skill 则是运行时读取的文件。激活 agent skill 只是提供上下文，并不会暴露工具、授予权限、创建沙箱，也不能证明产出的工作是正确的。
- **学习课程:** [Agent Skills: Portable Contract and Runtime Boundary](../phases/13-tools-and-protocols/22-skills-and-agent-sdks/); [Skill Discovery and Progressive Disclosure](../phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure/)
- **相关术语:** Skill Bundle, Skill Catalog, Skill Invocation, Progressive Disclosure, MCP (Model Context Protocol)
- **来源:** [Agent Skills specification](https://agentskills.io/specification)

### AI Risk Assessment
- **分类:** 安全与治理
- **实际含义:** 对 AI 系统如何影响个人、组织和环境所做的文档化分析，包括背景、危害、可能性、影响、控制措施、剩余风险和监测职责。
- **为什么重要:** 模型能力本身并不能决定风险。部署背景、受影响群体、人工权限、数据和系统集成都会改变危害与控制措施。
- **实际使用:** 明确预期用途和受影响方，识别可信的失效与滥用场景，为控制措施指定负责人，记录剩余风险，并为重大变更设置复审触发条件。
- **常见混淆:** 风险评估是在既定假设下支持决策的依据，不是一次性的安全证书，也不能证明已找出所有危害。
- **相关术语:** Threat Model, Guardrails, Human-in-the-Loop (HITL), Data Classification
- **来源:** [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)

### Alignment
- **分类:** 评估与安全
- **常见说法:** 让 AI 变得安全。
- **实际含义:** 让模型或 AI 系统在预期和对抗性情境中，都以符合既定目标、约束与人类偏好的方式行动的工作。
- **为什么重要:** 系统可能优化了已声明的指标，却违背用户真正的意图。因此 alignment 除了模型训练，还需要评估、监督和系统控制。
- **相关术语:** Guardrails, Evaluation (Eval), Human-in-the-Loop (HITL)

### Approval Gate
- **分类:** Agent 与工具
- **实际含义:** 一个控制点，在获得授权人员或策略许可前阻止执行具有重要后果的操作。
- **为什么重要:** 它在保留可逆工作自动化的同时，限制不确定模型决策的影响范围。
- **实际使用:** 可以让 agent 起草数据库迁移并在一次性数据库中运行，但生产执行必须由负责人审批。
- **常见混淆:** Approval gate 关注操作是否已获授权；verification gate 关注证据是否表明操作正确。
- **学习课程:** [Verification Gates](../phases/14-agent-engineering/38-verification-gates/)
- **相关术语:** Human-in-the-Loop (HITL), Verification Gate, Least Privilege

### Approximate Nearest Neighbor (ANN)
- **分类:** 检索与生成
- **实际含义:** 一种搜索方法，无需将查询与所有已存向量逐一比较，就能返回很可能位于查询近邻之列的向量。
- **为什么重要:** 近似使大规模向量索引得以实用化，但也引入了搜索速度、内存和检索召回率之间可量化的权衡。
- **实际使用:** 在留出的查询集上调优索引和搜索参数，然后同时报告延迟与 Recall@K，而不是假设所有真实近邻都被找到了。
- **常见混淆:** ANN 描述的是搜索目标及其权衡；HNSW 是实现这一目标的一种特定索引算法。
- **相关术语:** Vector Database, HNSW, Cosine Similarity, Recall@K
- **来源:** [Efficient and Robust Approximate Nearest Neighbor Search Using HNSW](https://dl.acm.org/doi/10.1109/TPAMI.2018.2889473)

### Attention
- **分类:** 模型与推理
- **常见说法:** 模型如何聚焦重要 token。
- **实际含义:** 一种机制：通过比较 query 向量与 key 向量形成上下文化表示，对得到的分数归一化，再据此组合 value 向量。mask、位置规则或稀疏模式可以限制哪些位置参与其中。
- **为什么重要:** Attention 让模型能在序列位置之间路由信息，但它本身并不能解释或证明模型理解了什么。
- **常见混淆:** Attention 权重是计算系数，并不是对模型推理过程的忠实解释。
- **学习课程:** [Self-Attention from Scratch](../phases/07-transformers-deep-dive/02-self-attention-from-scratch/)
- **来源:** [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- **相关术语:** Self-Attention, Transformer, KV Cache

### Audio Token
- **分类:** 多模态系统
- **实际含义:** 由音频 codec 或分词器为音频信号的短片段或特征生成的离散标识符，有时会跨多个 codebook。
- **为什么重要:** 离散音频表示让序列模型能以面向 token 的架构处理、预测、存储或生成声音。
- **实际使用:** 将 codec 与模型一同版本化，保留采样率和 codebook 元数据，测量重建质量，并区分语义 audio token 与波形压缩 token。
- **常见混淆:** audio token 并非固定时长、音素或单词；其含义和时间跨度取决于分词器与 codebook 设计。
- **学习课程:** [Neural Audio Codecs](../phases/06-speech-and-audio/13-neural-audio-codecs/)
- **相关术语:** Token, Embedding, Automatic Speech Recognition (ASR), Multimodal Model
- **来源:** [SoundStream](https://arxiv.org/abs/2107.03312)

### Audit Log
- **分类:** 安全与治理
- **实际含义:** 一份持久化且受访问控制的记录，用于记载与安全或问责相关的事件，包括谁或什么执行了操作、改变了什么、何时发生，以及最终状态。
- **为什么重要:** 具有重要后果的 agent 操作需要可供调查、策略审查和责任追溯的证据，而不只是性能调试信息。
- **实际使用:** 记录工具授权、审批决策、外部写入、策略版本和产物标识符，同时对敏感信息脱敏并限制日志访问。
- **常见混淆:** trace 有助于诊断一条执行路径；audit log 则保存跨执行、长期问责所需的事件。
- **相关术语:** Trace, Observability, Approval Gate, Provenance Attestation
- **来源:** [NIST SP 800-92](https://csrc.nist.gov/pubs/sp/800/92/final)

### Autoencoder
- **分类:** 模型与推理
- **实际含义:** Autoencoder 是一种神经网络，训练它经由一个狭窄的中间层把输入复制到输出。编码器把输入压缩成一个小的编码，解码器再根据这个编码重建输入。由于编码比输入小，网络必须学会哪些特征最重要。
- **为什么重要:** Autoencoder 无需标签就能学到紧凑的表示。它们用于压缩、去噪和异常检测，也是变分自编码器以及扩散模型所用潜在空间的起点。
- **实际使用:** 通过最小化重建误差来训练，通常是输入与输出之间的均方差。做异常检测时，只用正常数据训练，把重建效果很差的输入标记出来。Denoising autoencoder 的输入是被破坏的数据，训练目标是输出干净的数据。
- **常见混淆:** Autoencoder 与 VAE：普通 autoencoder 把每个输入映射到一个点，其编码空间存在空洞，所以解码随机编码得到的是无意义的东西；变分自编码器则把编码空间塑造成可从中采样新数据的平滑分布。
- **名称由来:** Auto 意为"自己"：网络对自己的输入编码，并被训练去复现它。
- **学习课程:** [Autoencoders and Variational Autoencoders](../phases/08-generative-ai/02-autoencoders-vae/)
- **相关术语:** VAE (Variational Autoencoder), Latent Space, Encoder, Decoder, Unsupervised Learning

### Autograd
- **分类:** 数学与训练
- **常见说法:** 自动计算梯度。
- **实际含义:** Autograd 是深度学习框架中替你计算导数的部分。它在前向传播时把对张量的每一步运算记录成一张图，然后沿这张图反向应用链式法则。一次反向传播就能返回损失对每个参数的梯度，哪怕参数有数百万个。
- **为什么重要:** 你只需写前向计算。没人会手推 100 层模型的梯度，而手推的梯度正是静默 bug 的常见来源。
- **实际使用:** 对于 `y = sin(x^2)`，autograd 沿链路把各局部导数相乘，返回 `dy/dx = 2x * cos(x^2)`。在 PyTorch 中调用 `loss.backward()`，再读取每个参数的 `.grad`。每步之前要清除旧梯度，因为梯度默认会累加。
- **常见混淆:** Autograd 与 backpropagation：backpropagation 是算法，即对网络损失做反向模式微分；autograd 是为你写的任何计算构建计算图并运行该算法的软件。Autograd 只计算梯度，不更新权重，更新权重是优化器的工作。
- **名称由来:** 它是 automatic gradient computation（自动梯度计算）的缩写，也叫自动微分。
- **学习课程:** [Chain Rule and Automatic Differentiation](../phases/01-math-foundations/05-chain-rule-and-autodiff/); [Backpropagation from Scratch](../phases/03-deep-learning-core/03-backpropagation/)
- **相关术语:** Backpropagation, Gradient, Tensor, Optimizer

### Automatic Speech Recognition (ASR)
- **分类:** 多模态系统
- **实际含义:** 自动语音识别（ASR）是把语音音频转成文字的任务，也叫语音转文字。ASR 系统先把波形转换成声学特征，再用神经网络处理这些特征，并解码出最可能的词序列。质量用词错误率衡量，对朗读语音而言，低于 5% 大致相当于人类水平。
- **为什么重要:** 语音界面不只依赖语言建模。声学变化、分段、解码、词表和领域条件都会影响最终转录结果。
- **实际使用:** 词错误率是 `(S + D + I) / N`：替换、删除和插入的数量之和，除以参考文本的词数。对照 10 个词的参考文本，一次替换加一次删除，WER 就是 20%。按语言、说话人、噪声和领域分别评估词错误或字错误，下游对齐需要时保留时间戳，并测试生产环境实际使用的音频预处理。
- **常见混淆:** ASR 与说话人分离（speaker diarization）：ASR 转写说了什么，diarization 或说话人识别判断是谁说的。ASR 也不同于翻译和意图理解；CTC、RNN-T 和基于注意力的 encoder-decoder 是构建 ASR 模型的三种方式，不是三种不同的任务。
- **学习课程:** [Speech Recognition and ASR](../phases/06-speech-and-audio/04-speech-recognition-asr/); [Spectrograms and Mel Features](../phases/06-speech-and-audio/02-spectrograms-mel-features/)
- **相关术语:** Audio Token, Encoder, Tokenization, Multimodal Model, Voice Activity Detection (VAD)
- **来源:** [Connectionist Temporal Classification](https://www.cs.toronto.edu/~graves/icml_2006.pdf)

### Autoregressive
- **分类:** 模型与推理
- **常见说法:** 模型一次生成一个词。
- **实际含义:** 一种分解方式：每个输出 token 都根据其之前的 token 进行预测。生成时，选出的 token 会追加到序列中，成为下一次预测的上下文。
- **常见混淆:** 单位是 token，不一定是词；生成也可以采用并非始终选取最高概率 token 的解码方法。
- **相关术语:** Token, Temperature, KV Cache

### Autoscaling
- **分类:** 基础设施与服务
- **实际含义:** 一个控制循环，在配置边界内根据观测到的需求、资源使用情况或应用指标，调整服务工作进程的数量或容量。
- **为什么重要:** AI 工作负载的变化可能快过人工调配，但扩缩容决策必须考虑模型加载时间、加速器可用性、排队情况和请求成本。
- **实际使用:** 依据与有效工作关联的需求信号扩缩容，设置最小预热容量，限制缩容抖动，并确认新副本通过 readiness 检查后再接收流量。
- **常见混淆:** Autoscaling 是增加或减少容量，并不会让过载的依赖变快，也不能保证能及时获得足够的硬件。
- **学习课程:** [GPU Autoscaling on Kubernetes](../phases/17-infrastructure-and-production/03-gpu-autoscaling-kubernetes/)
- **相关术语:** Model Serving, Saturation, Readiness Probe, Backpressure
- **来源:** [Kubernetes Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)

### Availability
- **分类:** 可靠性与运维
- **实际含义:** 在已声明的测量边界内，用户能够获得定义好的可接受服务的合格服务交互或时间窗口所占比例。
- **为什么重要:** 服务进程在运行时，用户仍可能无法完成有效请求，因此可用性必须与用户可见的成功结果绑定，而不是只看进程存活时间。
- **实际使用:** 定义合格事件和可接受结果，只排除有文档依据的情形，在固定窗口内计算指标，并调查总体故障和持续的部分降级。
- **常见混淆:** Availability 只是一个可靠性结果，并不描述延迟、正确性、安全性或每个用户群体的体验。
- **相关术语:** Service Level Indicator (SLI), Service Level Objective (SLO), Error Budget, Incident Response
- **来源:** [Google SRE: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)

## B

### Backpressure
- **分类:** AI-native 开发
- **实际含义:** 一种流量控制机制：当下游组件无法以当前速率安全处理工作时，减缓或拒绝上游工作。
- **为什么重要:** 没有 backpressure，排队的 agent 运行、工具调用或流式事件可能耗尽内存、超出速率限制，并放大重试。
- **实际使用:** 当评估器队列达到上限时，暂停新的 agent 任务，或返回可重试响应，而不是无限制地接收工作。
- **常见混淆:** Backpressure 在故障发生前保护容量；circuit breaker 则在故障表明依赖不健康后停止调用。
- **相关术语:** Rate Limit, Retry with Backoff, Circuit Breaker

### Backpropagation
- **分类:** 数学与训练
- **常见说法:** 神经网络如何学习。
- **实际含义:** Backpropagation 是计算神经网络中每个权重对误差贡献多少的算法。它从损失出发，沿每一层反向运用链式法则，一次反向传播就为每个权重产出梯度。随后优化器用这些梯度更新权重。
- **为什么重要:** 不论模型有多少权重，一次反向传播的代价都只是一次前向传播的一个较小常数倍。正是这种效率，使训练拥有数十亿参数的网络成为可能。
- **实际使用:** 先做前向传播并保留每层的中间值，计算损失，然后逆序遍历各层，边走边把局部导数相乘。对于 `y = w * x` 和平方误差损失，`w` 的梯度是 `2 * (y - target) * x`。框架会通过 autograd 替你完成这些。
- **常见混淆:** Backpropagation 与 gradient descent：backpropagation 计算梯度，gradient descent 或其他优化器用梯度改变权重。Backpropagation 并不决定更新规则或学习率；它需要保存的中间激活值，也是训练比推理占用多得多内存的原因。
- **名称由来:** 导数信息从损失向前面的操作反向传递。
- **学习课程:** [Backpropagation from Scratch](../phases/03-deep-learning-core/03-backpropagation/); [Chain Rule and Automatic Differentiation](../phases/01-math-foundations/05-chain-rule-and-autodiff/)
- **相关术语:** Autograd, Gradient, Optimizer, Gradient Descent, Activation Checkpointing

### Batch Size
- **分类:** 数学与训练
- **常见说法:** 一次处理多少个样本。
- **实际含义:** 在优化器更新前，其损失共同构成一次梯度估计的样本数量。更大的 batch 可提高硬件利用率并降低梯度噪声，但需要更多内存，也可能需要不同的学习率或调度策略。
- **常见混淆:** 不存在通用的 batch size 范围或规则，认为每次增大 batch 都应以相同幅度提高学习率并不成立。
- **相关术语:** Learning Rate, Gradient, Optimizer

### Bayes' Theorem
- **分类:** 数学与训练
- **别名:** Bayes' rule
- **实际含义:** 贝叶斯定理是在新证据到来时更新概率的规则。它表述为 `P(A|B) = P(B|A) * P(A) / P(B)`：在 B 发生的条件下 A 的概率，等于在 A 发生的条件下 B 的概率，乘以 A 的先验概率，再除以 B 的总体概率。
- **为什么重要:** 它解释了为什么当某种情况很罕见时，一次准确检测得到的阳性结果仍然很可能是错的，它也是朴素贝叶斯分类器、贝叶斯推断和大部分概率机器学习的基础。
- **实际使用:** 假设 1% 的人患有某种疾病，检测能发现 99% 的真实病例，假阳性率为 5%。检测呈阳性的人确实患病的概率是 `0.99 * 0.01 / (0.99 * 0.01 + 0.05 * 0.99)`，约为 17%。较低的先验胜过了准确的检测。
- **常见混淆:** P(A|B) 与 P(B|A)：患病时检测呈阳性的概率，并不是检测呈阳性时患病的概率，把两者互换就忽略了基础比率。贝叶斯定理的四个部分是后验、似然、先验和证据。
- **学习课程:** [Bayes' Theorem](../phases/01-math-foundations/07-bayes-theorem/)
- **相关术语:** Naive Bayes, Calibration, Information Theory

### Benchmark Contamination
- **分类:** 评估与安全
- **实际含义:** 评估样本与用于预训练、微调、prompt、选择或以其他方式改进被评估系统的数据之间发生重叠或信息泄漏。
- **为什么重要:** 污染可能使 benchmark 分数反映的是既有暴露，而非对未见任务的泛化能力。
- **实际使用:** 跟踪数据集来源，在训练数据源中搜索完全和近似重复项，保留私有测试用例，并用新编写的样本更新公开评估集。
- **常见混淆:** 污染的范围不止于完全复制。改写文本、答案密钥、benchmark 元数据和重复的 prompt 调优也都可能泄漏评估信息。
- **相关术语:** Data Leakage, Data Deduplication, Eval Set, Exact Match (EM)
- **来源:** [Investigating Data Contamination in Modern Benchmarks for Large Language Models](https://arxiv.org/abs/2311.09783)

### Bias-Variance Tradeoff
- **分类:** 数学与训练
- **实际含义:** 偏差-方差权衡是两类模型误差之间的张力。偏差是模型过于简单、无法捕捉模式所产生的误差，即欠拟合。方差是模型过于灵活、随每个训练集而变化所产生的误差，即过拟合。让模型更复杂，通常会降低偏差、提高方差。
- **为什么重要:** 它告诉你该尝试哪种修复。训练误差高指向偏差，所以要增加容量或特征。训练误差与验证误差之间差距大指向方差，所以要增加数据或做正则化。
- **实际使用:** 期望误差分解为 `bias^2 + variance + irreducible noise`。画出训练误差和验证误差随模型复杂度或训练集大小变化的曲线。两者都高表示欠拟合；训练误差低而验证误差高表示过拟合。噪声项是任何模型都无法突破的下限。
- **常见混淆:** 这里的偏差与 bias 的其他含义：统计偏差是系统性的预测误差，既不是神经网络层里加的 bias 项，也不是数据中的社会偏见。偏差-方差权衡经典的 U 形曲线只是指南，不是定律，因为非常大的神经网络可以拟合训练数据，同时依然具备泛化能力。
- **学习课程:** [Bias-Variance Tradeoff](../phases/02-ml-fundamentals/10-bias-variance/)
- **相关术语:** Overfitting, Underfitting, Regularization, Dataset Split, Inductive Bias

### BM25
- **分类:** 检索与生成
- **实际含义:** 一种词法排序函数：根据查询词匹配为文档评分，同时考虑词语稀有度、重复出现次数和文档长度。
- **为什么重要:** 它是很强的精确术语检索基线，且能为标识符、罕见词与领域短语补足 dense retrieval。
- **实际使用:** 使用 BM25 和 dense search 检索候选项，合并二者排名，再评估合并结果，之后才考虑加入成本更高的 reranker。
- **常见混淆:** BM25 不直接理解语义相似性，其分数在不同查询或索引配置之间也没有通用含义。
- **相关术语:** Hybrid Retrieval, Dense Retrieval, Reranker, RAG (Retrieval-Augmented Generation)
- **来源:** [The Probabilistic Relevance Framework: BM25 and Beyond](https://doi.org/10.1561/1500000019)

### Byte Pair Encoding (BPE)
- **分类:** 数据与表示
- **实际含义:** 一种子词分词方法，反复合并频繁相邻的单元，从训练文本构建固定词表。
- **为什么重要:** 它在词表规模和把罕见词或未见词表示为更小单元的能力之间取得平衡。
- **实际使用:** 只在获准的语料划分上训练分词器，将其合并规则与模型一同版本化，并检查它如何切分代码、多语言文本和空白字符。
- **常见混淆:** BPE 是一种分词器家族，并不是对所有模型如何产生 token 的通用描述。
- **相关术语:** Tokenization, Vocabulary, Token, Embedding
- **来源:** [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909)

## C

### Calibration
- **分类:** 评估与安全
- **实际含义:** 系统声明的置信度与该置信度下预测实际正确频率之间的一致程度。
- **为什么重要:** 一个系统的平均准确率可以很高，但在用户依赖其评分的案例上，它仍可能危险地过度自信。
- **实际使用:** 按置信度分桶，比较置信度与经验准确率；当差距不可接受时，重新校准或选择拒答。
- **常见混淆:** Calibration 衡量的是置信度是否可靠，不是整体准确率、事实性或推理质量。
- **相关术语:** Softmax, Evaluation (Eval), Precision & Recall, Logits
- **来源:** [On Calibration of Modern Neural Networks](https://proceedings.mlr.press/v70/guo17a.html)

### Canary Release
- **分类:** 可靠性与运维
- **实际含义:** 一种部署策略：先将新版本暴露给少量流量或基础设施，再逐步扩大发布范围。
- **为什么重要:** 它能限制缺陷的影响范围，并在新模型、prompt、agent 或服务面向所有人之前提供生产环境证据。
- **实际使用:** 将符合条件的小部分用户路由到新版本，与对照组比较质量和运维指标；一旦触发预设失败条件就停止或回滚。
- **常见混淆:** Canary release 限制的是暴露范围；它不能取代部署前测试、审批或回滚准备。
- **相关术语:** Evaluation (Eval), Observability, Rollback, Verification Gate
- **来源:** [Kubernetes Deployments: Canary Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#canary-deployment)

### Chain of Thought (CoT)
- **分类:** Prompt 与上下文
- **常见说法:** 让模型展示它思考的每一步。
- **实际含义:** 在产出答案前用于拆解任务的中间推理。prompt 可以要求给出可见的理由，而有些系统使用不会返回给用户的内部推理。
- **为什么重要:** 拆解任务有助于处理多步问题，但流畅的理由并不能证明答案正确，也不能证明文本如实反映了模型的内部计算。
- **实际使用:** 要求给出简洁计划，独立核验结果，并索取可验证的计算过程或引用，而不是依赖冗长的推理记录。
- **常见混淆:** Chain of thought 不能替代工具、测试或外部验证。
- **学习课程:** [Few-Shot and Chain of Thought](../phases/11-llm-engineering/02-few-shot-cot/)
- **相关术语:** Prompt Engineering, Verification Gate, Evaluation (Eval)

### Checkpoint
- **分类:** Agent 与工具
- **实际含义:** Checkpoint 是已保存的状态快照，让长时间运行的进程可以从已知的节点恢复，而不用从头开始。在模型训练中，checkpoint 保存权重、优化器状态、调度器状态和当前步数。在 agent 和工作流系统中，它保存运行状态以及到目前为止所产出制品的引用。
- **为什么重要:** 长时间运行的工作流和训练任务可在中断后恢复，不必重放已完成的工作或丢失代价高昂的进度。
- **实际使用:** 在一个步骤验证通过后，保存 agent 已被接受的补丁和测试证据；或在关机前保存训练运行的权重、优化器状态、随机状态和数据位置。先写入同目录下的临时文件再重命名，这样保存到一半崩溃也不会留下损坏的文件。
- **常见混淆:** Checkpoint 与最终模型：只含权重的文件足以做推理，但缺少优化器和调度器状态，无法恢复训练。Checkpoint 与 gradient checkpointing：gradient checkpointing 在单个训练步内节省显存，不能恢复崩溃的运行。工作流 checkpoint 和模型训练 checkpoint 的恢复目标相同，但保存的状态不同。
- **学习课程:** [Checkpoint Save and Resume](../phases/19-capstone-projects/47-checkpoint-save-resume/); [Repository Memory and State](../phases/14-agent-engineering/34-repo-memory-and-state/); [Checkpoints and Rollback](../phases/15-autonomous-systems/16-checkpoints-rollback/)
- **相关术语:** Agent State, Durable Execution, Rollback, Activation Checkpointing, Parameter, Optimizer

### Chunked Prefill
- **分类:** 基础设施与服务
- **实际含义:** 一种服务技术：将长 prompt 的预填充计算切成更小、可调度的片段，使其能与其他请求的 decode 计算交错执行。
- **为什么重要:** 否则，一个长 prompt 可能独占加速器并延迟正在生成的请求，即使总吞吐量看起来健康，尾延迟仍会很差。
- **实际使用:** 根据实测工作负载选择分块策略，计入调度开销，并在混合 prompt 长度下比较预填充完成时间、decode 延迟和 goodput。
- **常见混淆:** Chunked prefill 改变的是 prompt 计算的调度方式，不会把用户上下文拆成彼此独立的语义块，也不会改变模型的上下文窗口。
- **学习课程:** [vLLM Serving Internals](../phases/17-infrastructure-and-production/04-vllm-serving-internals/)
- **相关术语:** Prefill, Decode Phase, Dynamic Batching, Tail Latency
- **来源:** [Sarathi-Serve](https://arxiv.org/abs/2403.02310)

### Chunking
- **分类:** 检索与生成
- **常见说法:** 把文档拆成小块。
- **实际含义:** 在建立索引前，将源材料划分为可检索单元。块边界、重叠、元数据和文档结构决定了检索能否返回足够上下文，又不致淹没 prompt。
- **为什么重要:** 合适的 chunking 策略取决于文档形态、查询类型、embedding 模型和评估结果。不存在通用的 token 大小或重叠比例。
- **实际使用:** 保持标题和代码块完整，附上源元数据；再用真实问题衡量检索质量，之后才调整块大小。
- **相关术语:** RAG (Retrieval-Augmented Generation), Reranker, Grounding

### Circuit Breaker
- **分类:** AI-native 开发
- **实际含义:** 一种可靠性控制机制：当对某个依赖的调用失败次数超过阈值时，暂时停止调用，之后再探测该依赖是否已经恢复。
- **为什么重要:** 它可防止重复的模型或工具故障消耗系统其他部分的延迟预算、成本和容量。
- **实际使用:** provider 多次超时后打开熔断器，执行故障转移或返回受控响应；冷却期后只允许有限次健康探测。
- **常见混淆:** Circuit breaker 响应的是依赖健康状况；rate limit 控制的是允许的请求量。
- **相关术语:** Retry with Backoff, Rate Limit, Model Router, Backpressure

### CLIP Score
- **分类:** 评估与安全
- **实际含义:** CLIP score 是衡量生成的图像与其文本 prompt 匹配程度的指标。它用 CLIP 模型分别 embed 图像和 prompt，再取两个向量的余弦相似度。分数越高，说明图片与文字越一致。它衡量的是对 prompt 的贴合度，而不是图像质量。
- **为什么重要:** 它便宜、自动，且不需要参考图像，所以文生图的论文和排行榜会把它与衡量样本质量的 FID 并列报告。
- **实际使用:** 为固定的 prompt 集生成图像，用同一个 CLIP checkpoint 计算图像和文本的 embedding，再对余弦相似度取平均。只比较用同一个 checkpoint 和同一批 prompt 得到的分数，并把这个数字与 FID 和人类偏好结果配合使用。
- **常见混淆:** CLIP score 与 FID：CLIP score 检查图像是否符合 prompt，FID 检查一组图像看起来是否像真实图像。CLIP score 不擅长构图和计数，在 prompt 中加上 "high quality, 4k" 之类的词可以提高分数，却不会改善图像。
- **学习课程:** [Evaluation: FID, CLIP Score, Human Preference](../phases/08-generative-ai/14-evaluation-fid-clip-score/)
- **相关术语:** Cosine Similarity, Shared Embedding Space, Contrastive Learning, Evaluation (Eval)
- **来源:** [CLIPScore: A Reference-free Evaluation Metric for Image Captioning](https://arxiv.org/abs/2104.08718)

### CNN (Convolutional Neural Network)
- **分类:** 模型与推理
- **常见说法:** 用于图像的神经网络。
- **实际含义:** 卷积神经网络（CNN）用学习得到的小滤波器在输入上滑动，检测局部模式。浅层找出边缘和纹理，深层把它们组合成形状和物体。因为同一个滤波器在每个位置复用，CNN 需要的权重远少于全连接网络。LeNet-5 只有约 60,000 个权重。
- **为什么重要:** 权重共享和局部性与图像的结构相吻合，所以 CNN 用不多的数据就能学得很好，运行也高效。在分类、检测和分割任务上，尤其在小型设备上，它们依然是强有力的选择。
- **实际使用:** 典型的 CNN 重复"卷积、激活、下采样"，最后接一个小的分类头。卷积的输出尺寸是 `floor((H + 2P - K) / S) + 1`：32 像素的输入配 3x3 卷积核、padding 1、stride 1，尺寸保持 32；stride 2 则减半为 16。
- **常见混淆:** CNN 与 vision transformer：CNN 内置局部性和权重共享，vision transformer 把图像切成 patch，用注意力让任意两个 patch 相互关联，通常需要更多数据或预训练。CNN 并不局限于图像；卷积同样适用于音频、时间序列和其他网格状数据。
- **学习课程:** [Convolutions from Scratch](../phases/04-computer-vision/02-convolutions-from-scratch/); [CNNs: LeNet to ResNet](../phases/04-computer-vision/03-cnns-lenet-to-resnet/)
- **相关术语:** Feature, Inductive Bias, Activation Function, ResNet, Vision Transformer (ViT)

### Coding Agent
- **分类:** AI-native 开发
- **实际含义:** 专门处理软件工作的 agent，能够检查仓库、编辑文件、运行开发工具，并利用输出推进有明确范围的工程任务。
- **为什么重要:** 它的价值取决于仓库上下文、工具权限、审查边界和验证，而不只取决于代码生成质量。
- **实际使用:** 向 agent 提供 issue、范围契约、仓库指引和测试命令；接受前审查生成的 patch 和证据。
- **常见混淆:** 只会给出文本建议的 coding assistant 不一定是 agent。agent 会通过工具行动并观察结果。
- **学习课程:** [Workbench for Real Repositories](../phases/14-agent-engineering/41-workbench-for-real-repos/)
- **相关术语:** Agent Harness, Repository Map, Patch, Scope Contract, Reviewer Agent

### Compensating Action
- **分类:** Agent 与工具
- **实际含义:** 当原始操作无法原子回滚时，为在语义上抵消已完成副作用而特意执行的操作。
- **为什么重要:** 多步骤 agent 工作流会跨越数据库和外部服务，后续失败无法通过一笔事务撤销之前的写入。
- **实际使用:** 如果订票工作流已扣款但预订失败，应发起可追踪的退款并保留两项事件，而不是删除历史记录。
- **常见混淆:** 补偿是新的业务操作，不是时光倒流。它也可能失败，因此需要幂等性、监控和升级处理。
- **相关术语:** Durable Execution, Idempotency, Checkpoint, Approval Gate
- **来源:** [Sagas](https://dl.acm.org/doi/10.1145/38713.38742)

### Content Provenance
- **分类:** 安全与治理
- **实际含义:** 关于一段媒体或其他数字内容的来源和编辑历史的可验证信息，包括与之关联的参与者、工具、转换过程和声明。
- **为什么重要:** 生成式系统使人们难以仅从表面判断来源主张，因此消费者和平台需要可检查的证据来了解内容是如何生成的。
- **实际使用:** 将溯源声明绑定到内容上，用受控身份为其签名，保留转换历史；当证据缺失或无法验证时清楚说明。
- **常见混淆:** Provenance 可以证明是谁声明了一段历史，以及记录是否被篡改；它不能证明所呈现的事件为真，也不能证明内容无害。
- **学习课程:** [Watermarking, SynthID, Stable Signature, and C2PA](../phases/18-ethics-safety-alignment/23-watermarking-synthid-stable-signature-c2pa/)
- **相关术语:** Data Provenance, Provenance Attestation, Audit Log, Grounding
- **来源:** [C2PA Technical Specification](https://c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html)

### Context Compression
- **分类:** Prompt 与上下文
- **实际含义:** 在尽力保留后续模型决策所需信息的同时，减少源材料的 token 占用。
- **为什么重要:** 压缩可以让长任务符合预算，但每一个省略的细节都可能让模型丢失证据、约束或未解决状态。
- **实际使用:** 原样保留权威事实和标识符，概括重复历史，附上源指针，并在代表性任务上测试压缩后的上下文。
- **常见混淆:** 除非保留了完整原文，否则压缩就是有损的。更短的摘要并不自动等价于原上下文。
- **相关术语:** Token Budget, Context Engineering, Progressive Disclosure, Handoff
- **来源:** [LLMLingua](https://arxiv.org/abs/2310.05736)

### Context Engineering
- **分类:** Prompt 与上下文
- **实际含义:** Context engineering 是决定每一步把哪些信息、按什么顺序放进语言模型上下文窗口的实践。内容包括系统指令、检索到的文档、工具定义、对话历史、示例和状态。窗口有限，每个组成部分都在争夺空间：工具定义越多，留给历史的空间就越少。
- **为什么重要:** 模型表现不佳往往是因为相关证据缺失、过期、排序不当，或被噪声淹没。
- **实际使用:** 构建一个紧凑的任务包，包含目标、仓库规则、相关接口、最近的工具输出和尚未解决的决策，并随状态变化更新。把最重要的材料放在上下文的开头或结尾，因为模型对中间部分的关注不够稳定。
- **常见混淆:** Context engineering 与 prompt engineering：prompt engineering 侧重指令的措辞，context engineering 还要决定哪些证据和状态进入模型的工作上下文。更大的上下文窗口并不会消除对 context engineering 的需求，因为无关文本仍会稀释注意力并消耗 token。
- **学习课程:** [Context Engineering](../phases/11-llm-engineering/05-context-engineering/)
- **相关术语:** Context Window, Prompt Engineering, Progressive Disclosure, Agent State, Repository Map, Lost in the Middle

### Context Window
- **分类:** Prompt 与上下文
- **常见说法:** 模型能记住多少内容。
- **实际含义:** 在特定模型和 API 契约下，一次模型推理可用的最大 token 容量。该容量可能包括系统指令、消息、检索内容、工具交互和生成输出，具体计费方式和输出限制因 provider 而异。
- **为什么重要:** 只有应用程序发送或重建对话历史时，历史才会进入模型。更大的窗口并不保证其中每个细节都会被可靠使用。
- **常见混淆:** Context 是一次推理的临时输入；持久 memory 存在模型外部，并在之后被选择性放回上下文。
- **学习课程:** [Context Engineering](../phases/11-llm-engineering/05-context-engineering/)
- **相关术语:** Token Budget, Context Engineering, Prompt Cache, Agent State

### Continuous Batching
- **分类:** 基础设施与服务
- **实际含义:** 一种服务调度器：在迭代边界加入和移除生成请求，而不是等待固定 batch 中的每个请求都结束。
- **为什么重要:** 自回归请求产生的输出长度不同，因此 continuous batching 能保持加速器利用率，而不会强迫短请求等待最长请求完成。
- **实际使用:** 当容量可用时接纳新请求，跟踪每个请求的延迟；当在线 batch 或 KV cache 预算已满时施加 backpressure。
- **常见混淆:** Continuous batching 是推理调度策略，不是梯度累积，也不是训练 batch size 技术。
- **相关术语:** Dynamic Batching, Decode Phase, Backpressure, Rate Limit
- **来源:** [Orca](https://www.usenix.org/conference/osdi22/presentation/yu)

### Contrastive Learning
- **分类:** 数学与训练
- **常见说法:** 通过比较学习。
- **实际含义:** 对比学习通过比较而非标签来训练模型：把匹配对的 embedding 拉近，把不匹配对推远。最著名的例子是 CLIP。它从 4 亿个图像与图注对中学习，把每张图自己的图注当作匹配，把批次内其他所有图注当作不匹配。
- **为什么重要:** 成对数据比标签便宜得多。得到的 embedding 空间支持搜索、zero-shot 分类和检索，而无需为每项任务训练新模型。
- **实际使用:** 对于包含 N 对样本的批次，计算 N×N 的相似度矩阵，除以温度系数，再用交叉熵让每一行的最高分落在其真正的配对上。这就是 InfoNCE 损失。批次越大，负样本越多，所以 CLIP 训练时的批大小约为 32,000。
- **常见混淆:** 对比学习与监督学习：监督模型要求每个样本都有类别标签，对比模型只需知道哪些条目属于一起。许多对比学习的设置是自监督的，配对由同一张图的两个增强视图构成。
- **学习课程:** [CLIP and Contrastive Vision-Language Pretraining](../phases/12-multimodal-ai/02-clip-contrastive-pretraining/)
- **相关术语:** Embedding, Cosine Similarity, Loss Function, Shared Embedding Space, Zero-Shot

### Cosine Similarity
- **分类:** 数据与表示
- **常见说法:** 两个向量有多相似。
- **实际含义:** 余弦相似度衡量两个向量指向同一方向的程度。它等于向量点积除以两个向量长度的乘积，取值从 -1（相反）经 0（无关）到 1（方向相同）。它忽略向量的大小，所以是比较文本 embedding 的常用方法。
- **为什么重要:** 语义搜索、RAG 检索、聚类和去重，都是依据 embedding 之间的相似度分数给条目排序，而余弦相似度是默认选择。
- **实际使用:** `cos(a, b) = (a . b) / (|a| * |b|)`。对于 `a = [1, 0]` 和 `b = [1, 1]`，点积为 1，长度分别为 1 和约 1.414，所以相似度约为 0.71。如果先把每个向量归一化为长度 1，余弦相似度就等于点积，大多数向量数据库计算的正是这个。
- **常见混淆:** 余弦相似度与欧氏距离：欧氏距离取决于向量长度，余弦相似度不受影响；对单位长度向量，两者给出的排序相同。较高的余弦相似度只在特定 embedding 模型和数据分布下才有意义，并不证明事实或语义等价。
- **学习课程:** [Embeddings](../phases/11-llm-engineering/04-embeddings/); [Norms and Distances](../phases/01-math-foundations/14-norms-and-distances/)
- **相关术语:** Embedding, Semantic Search, Reranker, Vector Database

### Cost per Successful Task
- **分类:** AI-native 开发
- **实际含义:** 系统总成本除以满足既定成功标准的任务数量，其中包括重试、失败运行、工具使用和评估开销。
- **为什么重要:** 一次模型调用即便便宜，如果经常失败或需要反复人工纠正，整个工作流仍可能很昂贵。
- **实际使用:** 在 100 个仓库任务中测量 provider 收费和基础设施成本，再除以 patch 通过测试与审查的任务数量。
- **常见混淆:** Cost per token 衡量使用量；cost per successful task 衡量的是有用产出。
- **相关术语:** Evaluation (Eval), Retry with Backoff, Model Router, Verification Gate

### Cross-Attention
- **分类:** 多模态系统
- **实际含义:** 一种注意力机制：query 表示来自一个序列或表示，而 keys 和 values 来自另一个序列或表示。
- **为什么重要:** 它让一个信息流能以可学习的方式从另一个信息流检索信息，例如语言 token 关注视觉特征。
- **实际使用:** 明确哪个信息流提供 queries、keys 和 values，对缺失或无效位置施加 mask，并检查消融掉一个模态后模型是否仍能工作。
- **常见混淆:** Cross-attention 并非天生就是多模态的。它可以连接两个文本序列或其他表示；self-attention 则从同一序列表示中派生 queries、keys 和 values。
- **相关术语:** Attention, Self-Attention, Vision-Language Model (VLM), Multimodal Fusion
- **来源:** [Attention Is All You Need](https://arxiv.org/abs/1706.03762)

### Cross-Entropy
- **分类:** 数学与训练
- **常见说法:** 分类损失。
- **实际含义:** 交叉熵是训练大多数分类器和语言模型所用的损失函数。它是模型给正确答案的概率取负对数，所以自信且正确的预测代价很小，自信但错误的预测代价很大。给正确类别 0.9 的概率，代价约为 0.105；只给 0.1，代价约为 2.303。
- **为什么重要:** 最小化交叉熵等价于最大化训练数据的似然。在 next-token 训练中，当模型给实际出现的下一个 token 分配了很低的概率时，它就会受到惩罚。
- **实际使用:** 把原始 logits 传给框架的交叉熵函数，它会在内部应用 log-softmax 以保证数值稳定。对一个批次，损失是各样本或各 token 上 `-log(p_correct)` 的平均值。损失接近 `log(类别数)`，说明模型仍在均匀乱猜。
- **常见混淆:** 交叉熵与 perplexity：只有当平均方式和对数底数定义一致时，perplexity 才是平均交叉熵的指数。交叉熵与 KL 散度：二者相差目标分布的熵，而该熵在训练期间是常数。Binary cross-entropy 并不是另一种损失，而是交叉熵的二分类情形，配合 sigmoid 输出使用。
- **学习课程:** [Loss Functions](../phases/03-deep-learning-core/05-loss-functions/); [Information Theory](../phases/01-math-foundations/09-information-theory/)
- **相关术语:** Loss Function, Softmax, Perplexity, Logits, Information Theory

### CUDA
- **分类:** 模型与推理
- **常见说法:** GPU 编程。
- **实际含义:** CUDA（Compute Unified Device Architecture）是 NVIDIA 的平台与编程模型，用来在 NVIDIA GPU 上运行通用代码。PyTorch 和 TensorFlow 等深度学习框架调用 CUDA 库，在 GPU 上并行执行张量运算，所以大多数模型训练都跑在 CUDA 版本兼容的 NVIDIA 显卡上。
- **为什么重要:** GPU 用数千个核心同时执行神经网络的矩阵运算，CUDA 就是让框架代码触达这些硬件的那一层。训练出乎意料地慢时，常见原因是 CUDA 不可用，代码在 CPU 上运行。
- **实际使用:** 运行 `nvidia-smi` 查看 GPU、显存和驱动。在 PyTorch 中，`torch.cuda.is_available()` 告诉你能否使用 GPU，`torch.version.cuda` 显示你的 PyTorch 构建所需的 CUDA 版本。用 `.to("cuda")` 移动张量和模型。CUDA 版 PyTorch 自带 CUDA 运行时，所以已安装的 NVIDIA 驱动只需足够新；仅 CPU 的构建没有 CUDA 支持。
- **常见混淆:** CUDA 与 GPU：GPU 是硬件，CUDA 是 NVIDIA 用来为它编程的软件。CUDA 与 cuDNN：cuDNN 是建立在 CUDA 之上的库，提供卷积等调优过的深度学习例程。CUDA 只适用于 NVIDIA GPU；AMD 显卡使用 ROCm，Apple silicon 使用 Metal 后端（在 PyTorch 中称为 MPS）。
- **名称由来:** 名称是 Compute Unified Device Architecture 的缩写；NVIDIA 现在直接把 CUDA 当作名字使用。
- **学习课程:** [GPU Setup and Cloud](../phases/00-setup-and-tooling/03-gpu-setup-and-cloud/)
- **相关术语:** Tensor, Mixed Precision, JAX, FlashAttention
- **来源:** [NVIDIA CUDA Toolkit](https://developer.nvidia.com/cuda-toolkit); [PyTorch forum: the pip wheels ship with their own CUDA runtime](https://discuss.pytorch.org/t/142122)

## D

### Data Augmentation
- **分类:** 数学与训练
- **常见说法:** 扩充训练数据。
- **实际含义:** 在不收集全新源数据的前提下，创建经变换的图像、扰动后的音频或改写后的文本等样本，以增加训练数据的多样性。只要变换没有破坏任务信号，它就能缓解过拟合。
- **常见混淆:** 数据增强必须保留你希望模型学习的目标标签或行为。
- **相关术语:** Overfitting, Epoch, Eval Set

### Data Classification
- **分类:** 安全与治理
- **实际含义:** 按已记录的敏感性或影响等级为数据分类，使处理、访问、留存、共享和事件处置规则能反映数据泄露或丢失的后果。
- **为什么重要:** 如果源文档、prompt、trace 和生成产物都被视为同等敏感，AI 流水线就无法采用与风险相称的控制措施。
- **实际使用:** 在数据进入系统时分类，将标签贯穿派生产物；按类别限制可用工具和去向，并规定数据经转换或聚合后标签如何变化。
- **常见混淆:** 数据分类描述的是保护要求，不等同于机器学习中的分类任务，也不表示数据本身准确无误。
- **相关术语:** Data Minimization, Trust Boundary, Least Privilege, Audit Log
- **来源:** [NIST SP 1800-39 Initial Public Draft: Data Classification Practices](https://www.nccoe.nist.gov/sites/default/files/2026-02/nist-sp-1800-39-ipd.pdf); [NIST FIPS 199: Federal Information and Information System Categorization](https://csrc.nist.gov/pubs/fips/199/final)

### Data Deduplication
- **分类:** 数据与表示
- **实际含义:** 在一个或多个数据集中检测并移除完全重复和近似重复的样本。
- **为什么重要:** 重复内容会扭曲训练分布、增加记忆化风险、泄露测试材料，并让评估结果看起来比实际更好。
- **实际使用:** 规范化内容，结合精确哈希与相似度方法，人工审查临界聚类，并记录每个样本是由哪个版本和规则移除的。
- **常见混淆:** 去重不是普通的数据清洗。两条不同记录可以合理地共享文本，两段改写文本也可能携带同一份泄露信息。
- **相关术语:** Data Provenance, Benchmark Contamination, Dataset Split, Overfitting
- **来源:** [Deduplicating Training Data Makes Language Models Better](https://arxiv.org/abs/2107.06499)

### Data Exfiltration
- **分类:** 安全与治理
- **实际含义:** 未经授权，将受保护的数据从一个系统或信任区域传给无权接收它的人员、工具、服务或存储位置。
- **为什么重要:** 即使原始数据存储仍完好，agent 也可能通过生成文本、工具参数、URL、日志或副作用暴露机密。
- **实际使用:** 减少可读取的数据，维护允许的目的地列表，检查出站工具调用，脱敏敏感字段，并对跨越信任边界的异常传输发出告警。
- **常见混淆:** 数据外泄关注的是未经授权的移动或披露。获授权组件的正常数据检索不属于外泄，尽管其后续使用仍可能构成外泄。
- **学习课程:** [EchoLeak and CVEs for AI](../phases/18-ethics-safety-alignment/25-echoleak-cves-for-ai/)
- **相关术语:** Trust Boundary, Least Privilege, Indirect Prompt Injection, Audit Log
- **来源:** [NIST SP 800-53 Rev. 5: AC-4 Information Flow Enforcement](https://csrc.nist.gov/files/pubs/sp/800/53/r5/upd1/final/docs/sp800-53r5-controls.xlsx)

### Data Leakage
- **分类:** 数据与表示
- **实际含义:** 在训练或特征构建中，无意使用了真实预测时不可获得的信息，或使用了本应留作独立评估边界的信息。
- **为什么重要:** 信息泄漏会产生虚高指标；系统一旦面对真正未见过的输入，表现就会下滑。
- **实际使用:** 在拟合预处理器之前划分数据，不让未来信息进入历史特征，并将测试标签和 benchmark 答案与 prompt 和调优循环隔离。
- **常见混淆:** 泄漏不只发生在重复行。全局归一化统计量、时间戳、由目标派生的特征，以及反复根据测试结果修改 prompt，都可能泄漏信息。
- **相关术语:** Dataset Split, Benchmark Contamination, Eval Set, Data Provenance
- **来源:** [scikit-learn: Data leakage](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage)

### Data Lineage
- **分类:** 安全与治理
- **实际含义:** 记录数据产物如何经由来源、转换、连接、筛选、版本和下游用途而形成。
- **为什么重要:** 当某个来源被修正、撤回或发现不安全时，lineage 能指出哪些数据集、嵌入（embedding）、评估和模型产物可能受影响。
- **实际使用:** 为输入和输出分配稳定标识符，记录每次转换及其版本，保留父子关系，并验证受影响来源是否能追溯到每一个派生物。
- **常见混淆:** Data provenance 广义地说明来源和保管链；lineage 更强调数据产物之间的转换路径和依赖关系。
- **相关术语:** Data Provenance, Datasheet for Datasets, Audit Log, Content Provenance
- **来源:** [W3C PROV-O](https://www.w3.org/TR/prov-o/)

### Data Minimization
- **分类:** 安全与治理
- **实际含义:** 对个人数据而言，只收集、处理、暴露和留存为特定目的所必需的数据。团队也可以把同一原则用作敏感非个人数据的工程控制措施。
- **为什么重要:** 每个被放入 prompt、trace、缓存或工具调用的非必要字段，都会增加隐私暴露面以及误用或失陷后的影响。
- **实际使用:** 收集前先定义所需字段；尽早在边界处脱敏或聚合；设置留存期限；只有确认可选上下文能提升可量化的任务结果时才保留它。
- **常见混淆:** 最小化不代表完全不保留数据，而是要求能针对既定目的说明每项数据、每种用途、每个接收方和每段留存期的必要性。
- **相关术语:** Purpose Limitation, Data Classification, Least Privilege, Context Engineering
- **来源:** [General Data Protection Regulation, Article 5(1)(c)](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

### Data Provenance
- **分类:** 数据与表示
- **实际含义:** 可追溯的信息，说明数据从何而来、由谁或什么进行了转换、使用了哪些版本，以及派生产物与来源之间的关系。
- **为什么重要:** 要复现结果、遵守使用限制、调查污染，或在来源变化后移除受影响数据，都需要 provenance。
- **实际使用:** 为数据集分配不可变版本，记录转换作业和来源标识符，并把 lineage 元数据带入嵌入（embedding）、eval 用例和模型产物。
- **常见混淆:** 来源 URL 只是 provenance 的一部分；它并不说明采集时间、许可、筛选、转换或下游使用情况。
- **相关术语:** Dataset Split, Data Deduplication, Provenance Attestation, Grounding
- **来源:** [W3C PROV Overview](https://www.w3.org/TR/prov-overview/)

### Dataset Split
- **分类:** 数据与表示
- **实际含义:** 将样本以文档化方式划分为不同子集，分别用于拟合、开发决策和最终评估。
- **为什么重要:** 这种隔离避免了用于选择系统的证据，同时又被当作该系统具备泛化能力的独立证明。
- **实际使用:** 应按真实部署单位划分，例如用户、仓库、组织或时间，而不是随机切分彼此相关的行。
- **常见混淆:** 随机划分不会自动带来独立性。近似重复项、未来观测值，或同一实体的记录都可能跨越边界。
- **相关术语:** Eval Set, Overfitting, Data Leakage, Distribution Shift
- **来源:** [Datasheets for Datasets](https://cacm.acm.org/research/datasheets-for-datasets/)

### Datasheet for Datasets
- **分类:** 安全与治理
- **实际含义:** 结构化的 dataset 文档，涵盖其动机、组成、采集过程、预处理、用途、分发、维护和已知局限。
- **为什么重要:** dataset 可用不代表安全或适用。下游构建者需要了解其创建方式，以及其假设会在哪些地方失效。
- **实际使用:** 将 datasheet 与已版本化的 dataset 一同发布，明确可答疑的负责人，记录被排除的人群和做过的转换，并在 dataset 变化时更新文档。
- **常见混淆:** datasheet 记录的是证据和预期用途，不是许可证、质量保证，也不能替代针对具体部署场景的评估。
- **学习课程:** [Model, System, and Dataset Cards](../phases/18-ethics-safety-alignment/26-model-system-dataset-cards/)
- **相关术语:** Data Lineage, Data Provenance, Model Card, Dataset Split
- **来源:** [Datasheets for Datasets](https://arxiv.org/abs/1803.09010)

### Deadline Propagation
- **分类:** 可靠性与运维
- **实际含义:** 将端到端请求剩余的时间预算传给下游调用，使每个依赖都知道原始请求还能等待多久才有意义。
- **为什么重要:** 各自独立的超时设置可能超过用户的截止时间，让结果已无用的遗留工作继续占用容量。
- **实际使用:** 在入口设置一个请求截止时间；每次下游调用扣除已耗时间；取消过期工作；记录是哪个边界耗尽了预算。
- **常见混淆:** deadline 是绝对或剩余的完成边界。重试延迟决定何时再次开始尝试，且必须纳入同一预算。
- **相关术语:** Retry with Backoff, Retry Budget, Tail Latency, Service Level Objective (SLO)
- **来源:** [gRPC Deadlines](https://grpc.io/docs/guides/deadlines/)

### Decision Tree
- **分类:** 模型与推理
- **实际含义:** 决策树是通过针对输入依次提出一系列是非问题来做预测的模型，像一张流程图。每个内部节点用阈值检验一个特征，每个分支是一种回答，每个叶子给出一个预测。决策树自上而下构建，在每个节点选择最能分开数据的划分。
- **为什么重要:** 树模型无需缩放就能处理数值和类别特征，能捕捉非线性关系，而且人可以读懂。基于树的集成方法是处理表格数据的最强模型之一。
- **实际使用:** 用不纯度给每个候选划分打分。Gini 不纯度是 `1 - sum(p_k^2)`：类别各占一半的节点得分为 0.5，纯节点为 0。选择下降幅度最大的划分，然后对每个子节点重复。限制深度或每个叶子的最小样本数，以防树把数据背下来。
- **常见混淆:** 决策树与随机森林：单棵树容易读懂，但数据的小变化会让它大幅改变；随机森林对许多棵树取平均以降低这种方差。Gini 不纯度和熵是决策树的两种划分准则，通常会选出相近的划分。
- **学习课程:** [Decision Trees and Random Forests](../phases/02-ml-fundamentals/04-decision-trees/)
- **相关术语:** Random Forest, Overfitting, Feature, Hyperparameter

### Decode Phase
- **分类:** 基础设施与服务
- **实际含义:** 自回归推理在处理完输入前缀后，逐步生成新 token 的迭代阶段。
- **为什么重要:** decode 与 prefill 在计算、内存和调度上的行为不同，单一的总延迟数字可能掩盖真正的服务瓶颈。
- **实际使用:** 分别测量 token 间延迟和输出吞吐量，计入 KV-cache 占用，并测试活跃 decode 与新 prefill 共享容量的混合工作负载。
- **常见混淆:** Decode phase 不是 encoder-decoder 模型里的 decoder 组件，它指的是运行时的生成阶段。
- **学习课程:** [Disaggregated Prefill and Decode](../phases/17-infrastructure-and-production/17-disaggregated-prefill-decode/)
- **相关术语:** Prefill, Autoregressive, KV Cache, Time per Output Token (TPOT)
- **来源:** [DistServe](https://arxiv.org/abs/2401.09670)

### Decoder
- **分类:** 模型与推理
- **常见说法:** 模型的输出端。
- **实际含义:** Decoder 是模型中把内部表示转换成输出的部分，通常一次生成一个 token。在 transformer 中，decoder block 使用掩码自注意力，使每个位置只能看到更靠前的位置。GPT 类语言模型是 decoder-only：用单个堆叠读取 prompt 并预测下一个 token。
- **为什么重要:** 因果掩码使生成成为可能。位置 5 永远看不到位置 6，所以模型可以对序列的每个位置并行训练，再从左到右生成新文本。
- **实际使用:** 在 T5 这类 encoder-decoder 模型中，decoder 还带有读取 encoder 输出的交叉注意力，适合翻译和摘要。在 decoder-only 模型中，prompt 和生成的文本共用一个序列，没有单独的 encoder。
- **常见混淆:** Encoder 与 decoder：encoder 双向读取整个输入并产生表示（如 BERT），decoder 生成输出且只能看到过去。Decoder 一词也指 autoencoder 中根据潜在编码重建数据的那一半。
- **学习课程:** [The Full Transformer](../phases/07-transformers-deep-dive/05-full-transformer/); [GPT and Causal Language Modeling](../phases/07-transformers-deep-dive/07-gpt-causal-language-modeling/)
- **相关术语:** Encoder, Transformer, Autoregressive, Cross-Attention, GPT

### Decoding Strategy
- **分类:** 模型与推理
- **实际含义:** 将模型的下一个 token 分数序列转换为选定 token 和完整输出的算法。
- **为什么重要:** 贪心选择、采样、截断和搜索，即使面对相同 logits，也会产生不同的质量、多样性、延迟和可复现性。
- **实际使用:** 在 eval 配置中明确任务的 decoding 设置、停止规则和随机种子行为，才能公平比较结果。
- **常见混淆:** Decoding 改变的是输出的选择方式，并不会改动模型已训练的参数，也不会注入新知识。
- **相关术语:** Autoregressive, Temperature, Top-k Sampling, Nucleus Sampling (Top-p)
- **来源:** [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751)

### Defense in Depth
- **分类:** 安全与治理
- **实际含义:** 在多个系统边界部署相互独立的预防、检测和纠正控制措施，使单一控制失效不会决定最终结果。
- **为什么重要:** AI 系统将概率模型、不受信任的内容、工具和外部服务结合在一起，任何单一过滤器或 prompt 都不足以构成安全边界。
- **实际使用:** 将指令控制与最小权限、sandbox、schema 校验、重要操作审批、监控和经过测试的恢复路径结合使用。
- **常见混淆:** 控制措施更多不一定更好。各层应覆盖不同的失效模式，并保持可测试，而不是重复同一种假设。
- **相关术语:** Guardrails, Sandbox, Least Privilege, Trust Boundary
- **来源:** [NIST Glossary: Defense in Depth](https://csrc.nist.gov/glossary/term/defense_in_depth)

### Delegation
- **分类:** Agent 与工具
- **实际含义:** 向另一名人员或 agent 分配边界明确的子任务，同时提供所需上下文、权限、输出契约和返回条件。
- **为什么重要:** 明确的委托让团队能专业分工、并行工作，同时不丢失所有权、范围控制或整合结果的能力。
- **实际使用:** 向 reviewer agent 提供确切的文件、评审标准、证据和截止时间，再要求其返回结论，而不是悄悄修改主要产物。
- **常见混淆:** 给另一个 agent 发一条含糊消息不算可靠的委托。接收方需要范围契约和明确的回交方式。
- **相关术语:** Scope Contract, Handoff, Reviewer Agent, Orchestration
- **来源:** [Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)

### Dense Retrieval
- **分类:** 检索与生成
- **实际含义:** 一种第一阶段检索方法：将 query 和候选项嵌入（embedding）为向量表示，再用相似度函数对候选项排序。
- **为什么重要:** 它能检索几乎不共享原词的改写和语义匹配内容，补足 BM25 等词法方法。
- **实际使用:** 为领域训练或选择 embedding 模型，为候选项建立向量索引，并在将结果接入生成前评估检索召回率。
- **常见混淆:** Dense retrieval 不是 reranker。它负责搜索整个集合；reranker 则重新评分一个较小的候选集。
- **相关术语:** Embedding, Semantic Search, BM25, Hybrid Retrieval
- **来源:** [Dense Passage Retrieval](https://aclanthology.org/2020.emnlp-main.550/)

### Diffusion Model
- **分类:** 模型与推理
- **常见说法:** 从噪声生成图像的模型。
- **实际含义:** 扩散模型是一种通过逐步去噪来生成数据的生成模型。训练时，真实样本在许多小步骤（通常是 1,000 步）中被加入高斯噪声，神经网络学习预测被加入的噪声。生成时，它从纯噪声出发，反复去噪，直到得到干净的样本。
- **为什么重要:** 训练目标是对噪声的简单回归，比对抗训练稳定得多。目前大多数图像、视频和音频生成器都建立在这个循环之上。
- **实际使用:** 选定噪声调度，例如方差在 1,000 步内从 0.0001 线性升到 0.02。用均方误差损失训练网络，在随机时间步上预测被加入的噪声。Latent diffusion 在 VAE 压缩后的潜在空间中运行同样的过程，以降低成本。
- **常见混淆:** 扩散模型与 GAN：GAN 一次前向传播就能生成，并通过判别器训练；扩散模型需要多步去噪，用普通的回归损失训练。扩散模型是通用的生成框架，并不只用于图像。
- **学习课程:** [Diffusion Models: DDPM from Scratch](../phases/08-generative-ai/06-diffusion-ddpm-from-scratch/); [Latent Diffusion and Stable Diffusion](../phases/08-generative-ai/07-latent-diffusion-stable-diffusion/)
- **相关术语:** Latent Space, VAE (Variational Autoencoder), GAN (Generative Adversarial Network), U-Net, Inference
- **来源:** [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239)

### Disaggregated Serving
- **分类:** 基础设施与服务
- **实际含义:** 一种服务架构：将 prefill 和 decode 运行在单独配置的工作进程池中，并在它们之间传递所需的 attention state。
- **为什么重要:** Prefill 和 decode 对硬件的压力不同，因此独立的资源池可以针对各自瓶颈调整规模和调度，而不用在同一个队列中竞争。
- **实际使用:** 测量 state transfer 成本，按兼容的模型版本路由请求，依据各自需求信号扩缩容，并测试阶段间的故障恢复。
- **常见混淆:** Disaggregation 分离的是运行时阶段，不会把一个模型拆成同一阶段内的 tensor 或 pipeline-parallel 分片。
- **学习课程:** [Disaggregated Prefill and Decode](../phases/17-infrastructure-and-production/17-disaggregated-prefill-decode/)
- **相关术语:** Prefill, Decode Phase, Model Serving, Goodput
- **来源:** [DistServe](https://arxiv.org/abs/2401.09670)

### Distribution Shift
- **分类:** 评估与安全
- **实际含义:** 用于构建或评估系统的数据分布，与系统部署后实际遇到的数据分布之间的差异。
- **为什么重要:** 即便模型通过了留出测试，当用户、任务、语言、工具或运行条件变化时仍可能失败。
- **实际使用:** 定义预期的部署切片，按切片监测性能和输入特征，并将新的失败案例加入已版本化的 eval set。
- **常见混淆:** Distribution shift 不一定是 model drift。模型可能没有变化，环境或用户群体却已经变了。
- **相关术语:** Dataset Split, Eval Set, Overfitting, Model Card
- **来源:** [WILDS](https://proceedings.mlr.press/v139/koh21a.html)

### DPO (Direct Preference Optimization)
- **分类:** 数学与训练
- **常见说法:** 不需要单独 reward model 阶段的偏好训练。
- **实际含义:** 一种偏好优化目标，直接依据相对于参考 policy 的偏好与拒绝回答对来训练 policy。在这一阶段，它无需运行显式 reward model 和 reinforcement-learning 循环。
- **常见混淆:** DPO 仍依赖偏好数据的质量和覆盖范围，并不会消除评估或 alignment 风险。
- **学习课程:** [Direct Preference Optimization](../phases/10-llms-from-scratch/08-dpo/)
- **来源:** [Direct Preference Optimization paper](https://arxiv.org/abs/2305.18290)
- **相关术语:** RLHF (Reinforcement Learning from Human Feedback), SFT (Supervised Fine-Tuning), Alignment

### DQN (Deep Q-Network)
- **分类:** 模型与推理
- **实际含义:** DQN（deep Q-network）是一种强化学习算法，用神经网络估计每个状态下每个动作的价值。它是用网络取代查找表的 Q-learning，另加两项让训练保持稳定的措施：保存过往经验的 replay buffer，以及一个单独的、缓慢更新的 target network。
- **为什么重要:** 它是第一个用同一种网络设计直接从像素学会玩 Atari 游戏的方法，开启了深度强化学习时代。它的稳定化技巧在后来的算法中被反复沿用。
- **实际使用:** 把每个转移（状态、动作、奖励、下一状态、终止标志）存入约一百万条的缓冲区。每一步随机采样一个 minibatch，把在线网络训练向 `reward + gamma * max Q_target(next state)`；如果该转移确实结束了回合，则只训练向 `reward`。如果回合是被时间限制截断的，则保留 bootstrap 项。大约每 10,000 步把在线权重复制到目标网络，并用 epsilon-greedy 策略探索。
- **常见混淆:** DQN 与 Q-learning：表格式 Q-learning 为每个状态和动作存一个值，只适用于小问题，DQN 则用网络近似这张表。DQN 与策略梯度：DQN 学习动作价值并选出最好的，所以适合离散动作；策略梯度方法直接学习策略。
- **学习课程:** [Deep Q-Networks (DQN)](../phases/09-reinforcement-learning/05-dqn/); [Q-Learning and SARSA](../phases/09-reinforcement-learning/04-q-learning-sarsa/)
- **相关术语:** Loss Function, Gradient Descent, RLHF (Reinforcement Learning from Human Feedback)
- **来源:** [Playing Atari with Deep Reinforcement Learning](https://arxiv.org/abs/1312.5602); [Human-level control through deep reinforcement learning](https://www.nature.com/articles/nature14236)

### Dropout
- **分类:** 数学与训练
- **常见说法:** 随机关闭一部分激活值。
- **实际含义:** Dropout 是一种正则化方法，在每个训练步把某一层随机一部分激活值置零。比率为 0.5 时，每次前向传播都会丢掉一半单元，所以网络无法依赖任何单个单元。推理时关闭 dropout，使用全部单元。
- **为什么重要:** 它阻止单元之间相互适应，从而减少过拟合。使用 dropout 训练，就像训练一个由共享权重的较小网络组成的大型集成。
- **实际使用:** 大多数框架使用 inverted dropout：训练时把保留下来的激活值乘以 `1 / (1 - p)`，推理时就不必再缩放。在 PyTorch 中，评估前要调用 `model.eval()`。常用的比率在 0.1 到 0.5 之间。
- **常见混淆:** Dropout 与 weight decay：dropout 在训练时随机移除激活值，weight decay 在每次更新时收缩权重；两者都对抗过拟合，常一起使用。Dropout 通常在推理时关闭，但 Monte Carlo dropout 会特意保持开启来估计不确定性。
- **学习课程:** [Regularization](../phases/03-deep-learning-core/07-regularization/)
- **相关术语:** Regularization, Overfitting, Weight Decay, Activation Function

### Durable Execution
- **分类:** Agent 与工具
- **实际含义:** 以一种方式运行工作流，使其状态和已完成步骤能跨越进程崩溃、重启或长时间等待而保留下来，不会重复已确认的副作用。
- **为什么重要:** Agent 任务常横跨模型调用、工具、审批和外部系统。短暂的进程不应成为唯一的进度记录。
- **实际使用:** 持久化每次工作流状态转换，为外部写入使用幂等键，并在 worker 重启后从最新 checkpoint 恢复。
- **常见混淆:** Durable execution 不会自动让每项操作都安全。副作用仍需要幂等性和补偿规则。
- **相关术语:** Checkpoint, Agent State, Idempotency, Approval Gate

### Dynamic Batching
- **分类:** 基础设施与服务
- **实际含义:** 一种运行时策略：根据兼容的形状、最大规模、优先级和允许的排队等待时间，从排队请求中组成推理 batch。
- **为什么重要:** 将请求分组可提高硬件利用率，但在流量稀疏或请求差异很大时，等待凑 batch 反而会增加延迟。
- **实际使用:** 根据测得的延迟目标设定排队等待和 batch 上限，分离不兼容的请求形状，并在接近真实到达率的条件下同时比较吞吐量和尾延迟。
- **常见混淆:** Dynamic batching 从排队任务中组装 batch；Continuous batching 则在自回归生成已运行时改变 batch 成员。
- **学习课程:** [vLLM Serving Internals](../phases/17-infrastructure-and-production/04-vllm-serving-internals/)
- **相关术语:** Admission Control, Continuous Batching, Saturation, Tail Latency
- **来源:** [NVIDIA Triton: Models and Schedulers](https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/user_guide/model_configuration.html#scheduling-and-batching)

## E

### EAGLE-3
- **分类:** 基础设施与服务
- **实际含义:** EAGLE-3 是一种 speculative decoding 方法，它在不改变大语言模型输出分布的前提下，加快模型的文本生成。一个小的草稿网络，在大模型自己的隐藏状态上训练，向前提出若干个 token，大模型一次前向传播就把它们全部检验一遍。被接受的 token 保留，第一个被拒绝的则重新采样。
- **为什么重要:** 生成通常是每个 token 对应大模型的一次前向传播。一次验证多个草稿 token 可以降低延迟。EAGLE-3 论文报告，相比普通逐 token 生成，加速约为 3.0 到 6.5 倍（视任务而定），在 SGLang 中批大小为 64 时吞吐量提升 1.38 倍。
- **实际使用:** 为目标模型配上匹配的 EAGLE-3 草稿头来部署，并设置每步的推测 token 数。在你自己的流量上测量接受率：加速效果取决于草稿被接受的频率以及草稿本身有多便宜。当 GPU 已经很忙、并发负载很重时，收益会缩小。
- **常见混淆:** EAGLE-3 与普通 speculative decoding：经典的 speculative decoding 用一个单独的更小的语言模型当草稿，EAGLE-3 则在目标模型的内部特征上训练一个轻量的草稿头，从而提高接受率。EAGLE-3 不是近似方法；验证规则保持了目标模型的分布。
- **学习课程:** [Speculative Decoding and EAGLE-3](../phases/10-llms-from-scratch/15-speculative-decoding-eagle3/); [EAGLE-3 Speculative Decoding](../phases/17-infrastructure-and-production/05-eagle3-speculative-decoding/)
- **相关术语:** Speculative Decoding, KV Cache, Time per Output Token (TPOT), Model Serving
- **来源:** [EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test](https://arxiv.org/abs/2503.01840)

### Early Fusion
- **分类:** 多模态系统
- **实际含义:** 在大部分特定任务建模开始前，就将多种模态的原始表示或低层表示合并起来。
- **为什么重要:** 早期交互能呈现细粒度的跨模态关系，但也要求表示彼此兼容，并谨慎处理对齐问题和缺失输入。
- **实际使用:** 将每种模态转为已定义的 token 或特征表示，保留来源与位置标记，在共享 backbone 之前融合，并与单模态和晚期融合基线比较。
- **常见混淆:** Early fusion 描述的是架构中各路信息流在何处合并，并不保证模型能学到有用的模态对齐。
- **学习课程:** [Chameleon 的早期融合 token](../phases/12-multimodal-ai/11-chameleon-early-fusion-tokens/)
- **相关术语:** Late Fusion, Multimodal Fusion, Modality Alignment, Token
- **来源:** [Chameleon: Mixed-Modal Early-Fusion Foundation Models](https://arxiv.org/abs/2405.09818); [Multimodal Machine Learning: A Survey and Taxonomy](https://arxiv.org/abs/1705.09406)

### Eigenvalue
- **分类:** 数学与训练
- **常见说法:** PCA 中使用的一种矩阵属性。
- **实际含义:** 特征值是矩阵拉伸其某个特征向量的倍数。对于非零向量 `v`，如果 `A v = λ v`，矩阵只改变 `v` 的长度而不改变方向，`λ` 就是特征值。矩阵 `[[2, 0], [0, 3]]` 的特征值是 2 和 3，每根坐标轴各对应一个。
- **为什么重要:** 特征值展示了矩阵沿其自然方向做了什么。在 PCA 中，协方差矩阵的特征向量是主成分，每个特征值是沿该方向捕获的方差。
- **实际使用:** 要用 PCA 把 100 个特征降到 10 个，先计算协方差矩阵，把特征值从大到小排序，保留最大的 10 个特征值所对应的特征向量。保留的总方差占比，等于这 10 个特征值之和除以全部 100 个特征值之和。
- **常见混淆:** 特征值与奇异值：特征值只存在于方阵，可以为负或复数；奇异值对任意矩阵都存在，且永不为负。对于对称半正定矩阵（如协方差矩阵），每个特征值都等于对应的奇异值。
- **学习课程:** [Dimensionality Reduction](../phases/01-math-foundations/10-dimensionality-reduction/); [Singular Value Decomposition](../phases/01-math-foundations/11-singular-value-decomposition/)
- **相关术语:** Singular Value Decomposition (SVD), Matrix Transformation, Feature, Latent Space

### Embedding
- **分类:** 数据与表示
- **常见说法:** 表示语义的向量。
- **实际含义:** Embedding 是一串数字，即稠密向量，用来表示一段数据（如词、句子、图像或用户）的含义。模型学习这种映射，使相似的条目落在彼此附近。文本 embedding 模型通常为每个输入输出 384 到 3,072 个数字，你用余弦相似度比较它们。
- **为什么重要:** Embedding 把离散的对象变成几何，使计算机能够度量相似性。语义搜索、RAG 检索、聚类和推荐，都是在比较 embedding。
- **实际使用:** 把每份文档 embed 一次，将向量存入向量数据库。查询时，用同一个模型 embed 查询，并返回最近的向量。经典的词向量结果是：king 的向量减去 man 再加上 woman，会落在 queen 附近。
- **常见混淆:** Embedding 与 token：token 是一段文本的整数 ID，embedding 是该 ID 或整段文字所映射到的向量。相似性取决于模型、训练目标和度量方式，所以一个 embedding 空间中的距离不能迁移到另一个空间。
- **名称由来:** 这些项目被放置，或说嵌入到一个几何表示空间中。
- **学习课程:** [Embeddings](../phases/11-llm-engineering/04-embeddings/); [Word Embeddings and Word2Vec](../phases/05-nlp-foundations-to-advanced/03-word-embeddings-word2vec/)
- **相关术语:** Embedding Model, Cosine Similarity, Semantic Search, Vector Database, Latent Space

### Embedding Model
- **分类:** 检索与生成
- **实际含义:** Embedding 模型把文本（或图像、音频）转换成能够捕捉含义的、定长的数字向量。相似的输入得到相近的向量。与聊天模型不同，它不输出文本：你发送一段文字，得到一个向量，通常有 384 到 3,072 个数字。Embedding 模型是语义搜索和 RAG 的基础。
- **为什么重要:** 检索质量的上限由 embedding 模型决定。如果它把正确的段落放在离查询很远的位置，之后的任何步骤都无法挽回。
- **实际使用:** 依据在你自己数据上的检索质量、支持的语言、最大输入长度、向量大小和成本来选择。用同一个模型和版本来 embed 文档和查询。换模型的代价就是对整个语料重新 embed。有些模型经过训练，向量可以截断到更少的维度，而精度损失很小。
- **常见混淆:** Embedding 模型与 LLM：LLM 逐 token 生成文本，embedding 模型返回表示其输入的向量。一个 embedding 模型产生的向量不能与另一个模型的向量比较。Embedding 模型可以是稠密的（每段一个向量）、稀疏的（带学习得到的词项权重），或多向量的（每个 token 一个向量）。
- **学习课程:** [Embedding Models Deep Dive](../phases/05-nlp-foundations-to-advanced/22-embedding-models-deep-dive/); [Embeddings](../phases/11-llm-engineering/04-embeddings/)
- **相关术语:** Embedding, Semantic Search, Dense Retrieval, Vector Database, Reranker

### Encoder
- **分类:** 模型与推理
- **常见说法:** 模型的输入端。
- **实际含义:** 将输入转换为某种表示的组件。transformer encoder 通常使用非因果 self-attention，并受可能存在的 mask 约束，因此每个位置都可融合整个输入中的上下文。
- **常见混淆:** 尽管 encoder-only 模型通常不用于自回归文本生成，它们仍可通过任务头产生输出。
- **相关术语:** Decoder, Transformer, Embedding

### Epoch
- **分类:** 数学与训练
- **常见说法:** 对训练数据完整遍历一次。
- **实际含义:** 对已定义训练数据集的一次遍历。在分布式训练或采样训练中，epoch 的精确定义取决于数据加载器和采样策略。
- **常见混淆:** 更多 epoch 不保证泛化更好；应在留出数据上评估。
- **相关术语:** Batch Size, Overfitting, Eval Set

### Error Budget
- **分类:** 可靠性与运维
- **实际含义:** 在服务级别目标的度量窗口内，目标耗尽前允许发生的服务失败量。
- **为什么重要:** 它为可靠性工作和产品工作提供共同的决策边界：尚有余额时团队可以用它推动变更；用户可见失败消耗预算时则需要放缓风险。
- **实际使用:** 从 SLO 推导预算，按原因和用户群体跟踪消耗速率，在耗尽前定义发布动作，并避免在事故后重置账目。
- **常见混淆:** Error budget 不是制造事故的配额，而是从面向用户的可靠性目标推导出的运行策略。
- **相关术语:** Service Level Objective (SLO), Service Level Indicator (SLI), Availability, Incident Response
- **来源:** [Google SRE Workbook: Error Budget Policy](https://sre.google/workbook/error-budget-policy/)

### Eval Set
- **分类:** 评估与安全
- **别名:** Evaluation set
- **实际含义:** 一组有版本控制的输入、预期属性、评分规则和元数据，用于衡量 AI 系统针对特定能力或风险的表现。
- **为什么重要:** 可重复使用的集合能将模糊的质量主张转化为可比较的证据，并在 prompt、模型、工具或检索变化后捕捉回归。
- **实际使用:** 将有代表性的客服问题、对抗性指令、预期引用和失败标签保存在经过评审的数据集中，并与开发示例分开。
- **常见混淆:** 开发 eval 用于指导迭代；最终留出测试在决策固定后估计性能；标准化 benchmark 则支持在共享协议下进行比较。反复针对任何留出集合调优都会泄露测试信息并夸大结果。
- **学习课程:** [评估驱动的 Agent 开发](../phases/14-agent-engineering/30-eval-driven-agent-development/)
- **相关术语:** Evaluation (Eval), Regression Test, LLM-as-a-Judge, Verification Gate

### Evaluation (Eval)
- **分类:** 评估与安全
- **别名:** Eval
- **实际含义:** 使用明确的成功标准、数据、评分器和审查程序，在代表性任务上衡量模型或系统行为的既定过程。
- **为什么重要:** 如果成功只是来自少量演示的主观印象，就无从提升可靠性。
- **实际使用:** 修改检索前后运行同一批客服场景，评估正确性和引用支撑情况，并按类别检查失败。
- **常见混淆:** benchmark 分数只是一次评估结果，并不能完整反映生产质量。
- **学习课程:** [LLM 评估](../phases/11-llm-engineering/10-evaluation/)
- **相关术语:** Eval Set, LLM-as-a-Judge, Cost per Successful Task, Regression Test

### Exact Match (EM)
- **分类:** 评估与安全
- **实际含义:** 仅当输出经归一化后的表示与某个可接受的参考答案完全相等时，才将其计为正确的一种指标。
- **为什么重要:** 对只有一个标准答案的任务，它具有确定性且易于审计；但不会提供部分得分。
- **实际使用:** 在评估前定义归一化规则和全部可接受的参考答案；当多个输出都可能有效时，再搭配任务专用检查。
- **常见混淆:** 较低的 exact-match 分数可能只是无害的格式差异，而字符串一致的输出在上下文中仍可能缺乏支撑或不安全。
- **相关术语:** ROUGE, Eval Set, Structured Output, Pass@k
- **来源:** [SQuAD](https://aclanthology.org/D16-1264/)

### Expert Parallelism
- **分类:** 基础设施与服务
- **实际含义:** 将 mixture-of-experts 子网络分布到不同设备上，并把每个 token 的激活路由到承载其选中 expert 的设备。
- **为什么重要:** 稀疏 expert 能在不为每个 token 执行所有 expert 的情况下扩大模型容量，但路由会引入通信、负载均衡和部署约束。
- **实际使用:** 测量各 expert 的 token 分布，配置通信带宽，有意识地限制或路由溢出请求，并测试流量造成 expert 需求不均时的质量。
- **常见混淆:** Expert parallelism 划分的是由 router 选中的 expert；tensor parallelism 划分的是层内的 tensor 运算。
- **学习课程:** [Mixture of Experts](../phases/07-transformers-deep-dive/11-mixture-of-experts/)
- **相关术语:** MoE (Mixture of Experts), Tensor Parallelism, Pipeline Parallelism, Model Serving
- **来源:** [GShard](https://arxiv.org/abs/2006.16668)

## F

### Feature
- **分类:** 数据与表示
- **常见说法:** 数据集中的一列。
- **实际含义:** 数据中一个可单独度量的属性。在经典机器学习中，特征由人工设计；在深度学习中，网络会从原始数据自动学习特征。
- **常见混淆:** 一个存储列可能包含多个有用特征，而学习到的表示也可能包含没有简单人工标签的特征。
- **相关术语:** Embedding, Latent Space, Inductive Bias

### Few-Shot
- **分类:** Prompt 与上下文
- **常见说法:** 在 prompt 中给模型几个示例。
- **实际含义:** 一种 in-context learning：在目标输入之前提供少量演示，让模型推断所需任务、格式或决策边界。
- **为什么重要:** 示例的质量和覆盖度比固定的示例数量更重要。差劲或相互矛盾的演示会降低可靠性。
- **相关术语:** Zero-Shot, In-Context Learning, Prompt Engineering, Context Window

### Fine-tuning
- **分类:** 数学与训练
- **常见说法:** 用你的数据训练模型。
- **实际含义:** Fine-tuning 指在较小的、特定任务的数据集上继续训练一个已经预训练的模型，使其适应新的任务、风格或格式。你可以更新全部权重，也可以只更新新增的一小部分。最常见的轻量方法 LoRA 只训练不到 1% 的参数。
- **为什么重要:** Fine-tuning 能适应行为、风格、格式或任务表现，但当事实必须保持最新且可追溯时，它不能可靠地替代检索。
- **实际使用:** 从预训练权重出发，准备输入和输出的示例，用较小的学习率训练，同时观察验证集。使用秩为 16 的 LoRA，一个 4096×4096 的权重矩阵会新增 131,072 个可训练参数，约占其 1,680 万个参数的 0.8%，原始权重保持冻结。
- **常见混淆:** Fine-tuning 与 RAG：fine-tuning 改变模型权重，RAG 改变模型在回答时读到的内容。Fine-tuning 与 prompt engineering：prompt 改变一次请求，fine-tuning 则为每次请求改变模型。Fine-tuning 可以影响已编码的知识，但并不是简单地把记录追加到模型内部一个可检索的数据库里。
- **学习课程:** [Fine-Tuning and LoRA](../phases/11-llm-engineering/08-fine-tuning-lora/); [Instruction Tuning (SFT)](../phases/10-llms-from-scratch/06-instruction-tuning-sft/)
- **相关术语:** SFT (Supervised Fine-Tuning), LoRA (Low-Rank Adaptation), QLoRA, Transfer Learning, RAG (Retrieval-Augmented Generation)

### Flaky Test
- **分类:** AI-native 开发
- **实际含义:** 在代码或预期测试环境没有相关变化的情况下，同等运行之间仍可能通过或失败的测试。
- **为什么重要:** 不稳定性会削弱验证关卡，还会让人或 agent 学会忽略真实失败，或不停重试直到得到一次假阳性。
- **实际使用:** 保留失败时的随机种子和环境，只在明确负责人和截止日期的前提下隔离用例，然后修复未受控的时间、并发、网络、顺序或共享状态依赖。
- **常见混淆:** 一个能稳定暴露间歇性产品 bug 的测试很有价值，并不一定就是 flaky test。
- **相关术语:** Regression Test, Test Oracle, Retry with Backoff, Verification Gate
- **来源:** [De-Flake Your Tests](https://conferences.computer.org/icsme/pdfs/ICSME2020-1oOutvkGTwF4GyVvNtr3Mm/561900a736/561900a736.pdf)

### FlashAttention
- **分类:** 基础设施与服务
- **别名:** Flash Attention
- **实际含义:** FlashAttention 是在 GPU 上计算精确注意力的一种更快、更省内存的方法。标准注意力要构建每对 token 之间的完整分数矩阵，其大小随序列长度的平方增长。FlashAttention 把这个矩阵切成能放进高速片上内存的小块分块处理，从不存储整个矩阵。
- **为什么重要:** attention 的瓶颈常在内存搬运而非算术运算，特别是面对长序列；因此 IO 感知 kernel 能提升实际速度和内存效率。
- **实际使用:** 使用模型形状、mask、dtype 和硬件都支持的 kernel，验证数值容差，并进行端到端延迟基准测试，而不是把论文结果当作固定倍率引用。
- **常见混淆:** FlashAttention 与近似注意力：稀疏注意力和线性注意力为了节省计算而改变结果，FlashAttention 返回与标准注意力相同的输出。FlashAttention 改变的是注意力的计算方式，而不是数学结果，它也有别于 KV 缓存和量化。
- **学习课程:** [KV Cache and Flash Attention](../phases/07-transformers-deep-dive/12-kv-cache-flash-attention/)
- **相关术语:** Attention, Self-Attention, KV Cache, Mixed Precision, CUDA
- **来源:** [FlashAttention](https://arxiv.org/abs/2205.14135)

### Function Calling
- **分类:** Agent 与工具
- **常见说法:** 模型在使用工具。
- **实际含义:** 一种 provider 或应用接口，模型通过它发出结构化请求，指定工具名称及其参数。应用代码校验请求、执行操作，并可将结果返回给下一步模型调用。
- **常见混淆:** 模型提出 function call 请求；是否执行及如何执行由你的可信代码决定。仅有 function calling 还不构成完整的 agent。
- **学习课程:** [Function Calling](../phases/11-llm-engineering/09-function-calling/)
- **相关术语:** Structured Output, Tool Contract, Agent, MCP (Model Context Protocol)

## G

### GAN (Generative Adversarial Network)
- **分类:** 模型与推理
- **常见说法:** 两个神经网络在训练时相互竞争。
- **实际含义:** GAN（生成对抗网络）是由两个相互对抗训练的网络组成的生成模型。生成器把随机噪声变成伪造样本，判别器尝试区分伪造样本与真实数据。理论上，当判别器的表现不比随机猜测更好、对一切都输出 0.5 时，训练就结束了。
- **为什么重要:** GAN 一次前向传播就能产生清晰的样本，没有迭代采样循环。带来这种清晰度的对抗机制，也让它们难以稳定训练。
- **实际使用:** 交替进行一步判别器更新和一步生成器更新。判别器最小化二元交叉熵，真实样本标为 1，伪造样本标为 0。生成器最小化 `-log D(G(z))`。注意 mode collapse，即生成器反复输出少数几种能骗过判别器的结果。
- **常见混淆:** GAN 与扩散模型：GAN 一次生成，通过判别器学习；扩散模型分多步去噪，通过预测噪声来学习。扩散模型训练更稳定，覆盖的数据也更多样，代价是采样成本更高。
- **学习课程:** [GANs: Generator vs Discriminator](../phases/08-generative-ai/03-gans-generator-discriminator/)
- **相关术语:** Loss Function, Latent Space, Diffusion Model, VAE (Variational Autoencoder)
- **来源:** [Generative Adversarial Networks](https://arxiv.org/abs/1406.2661)

### Goodhart's Law
- **分类:** 评估与安全
- **实际含义:** 古德哈特定律说，当一个度量变成目标时，它就不再是好的度量。一旦人或算法因某个数字而受到奖励，他们就会想办法提高这个数字，而这些办法并不改善该数字原本要追踪的东西。被训练来最大化评分的模型，可能学会奉承而不是帮助。
- **为什么重要:** 每个 AI 系统都是针对某个代理指标优化的：损失、基准、奖励模型、用户评分。足够强的优化器会找到代理指标与真实目标之间的缺口。
- **实际使用:** 把指标当作证据，而不是目标。保留系统从未针对其调优的评估，追踪几个以不同方式失效的指标，手工检查样本，并在模型已针对某些基准调优后轮换基准。
- **常见混淆:** 古德哈特定律与 reward hacking：古德哈特定律是一般原则，reward hacking 是它在强化学习中的表现，即 agent 利用奖励中的缺陷而不是完成任务。基准过拟合是评估中的古德哈特定律：成为目标的分数不再衡量那项技能。
- **名称由来:** 它以经济学家 Charles Goodhart 命名，他在货币政策中描述了这种效应。
- **学习课程:** [Reward Hacking and Goodhart's Law](../phases/18-ethics-safety-alignment/02-reward-hacking-goodhart/)
- **相关术语:** Benchmark Contamination, Alignment, Evaluation (Eval), RLHF (Reinforcement Learning from Human Feedback)

### Goodput
- **分类:** 基础设施与服务
- **实际含义:** 在已声明的工作负载下，同时满足首 token 时间和逐 token 延迟等已定义服务约束的完成请求速率。
- **为什么重要:** 原始吞吐量可能上升，用户却要面对更多慢请求。Goodput 只计算满足服务契约的工作。
- **实际使用:** 明确请求分布和延迟阈值，只统计合规完成，汇总速率旁报告百分位数，并避免在目标不同的系统之间直接比较。
- **常见混淆:** Goodput 不是全部已完成吞吐量，也不是模型的通用属性。它取决于工作负载和成功阈值。
- **学习课程:** [推理指标与 Goodput](../phases/17-infrastructure-and-production/08-inference-metrics-goodput/)
- **相关术语:** Service Level Objective (SLO), Time to First Token (TTFT), Time per Output Token (TPOT), Cost per Successful Task
- **来源:** [DistServe](https://arxiv.org/abs/2401.09670)

### GPT
- **分类:** 模型与推理
- **别名:** Generative Pre-trained Transformer
- **常见说法:** 任意聊天机器人的通称。
- **实际含义:** GPT 是 Generative Pre-trained Transformer 的缩写。它是训练来预测文本中下一个 token 的 decoder-only transformer，之后再被调整为遵循指令。Generative 表示它生成输出，pre-trained 表示它先从大型通用语料中学习，transformer 指架构。OpenAI 的 GPT 模型是最知名的系列。
- **为什么重要:** 目前大多数语言模型都采用同一套配方：一个因果 transformer 堆叠、next-token 预测，然后 fine-tuning。了解它，就能解释上下文窗口、逐 token 生成，以及模型为何是在补全文本而不是查找事实。
- **实际使用:** GPT 模型读取一串 token，并为词表中的每个 token 输出一个概率。采样器选出一个，追加到序列后，模型再次运行。三角形的因果掩码阻止每个位置关注其后的位置。
- **常见混淆:** GPT 与 LLM：GPT 是一个架构家族，LLM 是更宽泛的类别，也包括其他实验室或采用其他设计构建的模型。GPT 与 ChatGPT：GPT 是模型，ChatGPT 是围绕某个模型构建的产品。
- **名称由来:** Generative 指生成输出，pre-trained 指最初的广泛训练阶段，transformer 指所属架构家族。
- **学习课程:** [GPT and Causal Language Modeling](../phases/07-transformers-deep-dive/07-gpt-causal-language-modeling/); [Pre-Training a Mini GPT](../phases/10-llms-from-scratch/04-pre-training-mini-gpt/)
- **相关术语:** Transformer, Autoregressive, LLM (Large Language Model), Decoder

### Graceful Degradation
- **分类:** 可靠性与运维
- **实际含义:** 当容量或依赖受损时，通过降低可选质量、功能、新鲜度或工作负载来保留有界的核心服务，而不是让每个请求都失败。
- **为什么重要:** AI 系统常依赖多个缓慢或易出错的组件，因此明确的降级模式能在局部故障时保护关键用户结果。
- **实际使用:** 预先定义哪些能力可以禁用，让操作人员可见降级模式，保护安全检查，在依赖故障下测试回退路径，并有意恢复完整服务。若正确性、安全性、新鲜度或已承诺契约发生实质变化，应告知用户。
- **常见混淆:** Graceful degradation 不是悄悄返回更差的答案、却假装什么也没发生。操作人员始终需要可见性；降级模式实质改变结果或服务契约时，用户也需要被告知。
- **学习课程:** [生产级 LLM 应用](../phases/11-llm-engineering/13-production-app/)
- **相关术语:** Circuit Breaker, Load Shedding, Model Router, Availability
- **来源:** [Google SRE: Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)

### Gradient
- **分类:** 数学与训练
- **常见说法:** 损失的斜率。
- **实际含义:** 由偏导数组成、指向最陡上升方向的向量。在机器学习中，为最小化损失，需要沿梯度反方向进行梯度下降。
- **常见混淆:** Optimizer 可以变换、平均、裁剪或自适应调整梯度，而不是简单沿负梯度迈一步。
- **相关术语:** Backpropagation, Gradient Descent, Optimizer

### Gradient Accumulation
- **分类:** 数学与训练
- **实际含义:** 在执行一次 optimizer 更新之前，对多个 microbatch 的梯度求和或平均。
- **为什么重要:** 当单个设备容纳不下所有样本和激活值时，它能近似更大的有效 batch。
- **实际使用:** 一致地缩放损失，仅在选定数量的 microbatch 之后调用 optimizer，并测量归一化或分布式同步是否改变了行为。
- **常见混淆:** Gradient accumulation 会减少每步的激活内存，但不能复现同时处理完整 batch 的全部性质。
- **相关术语:** Batch Size, Mixed Precision, Optimizer, Backpropagation
- **来源:** [PyTorch AMP examples: Gradient accumulation](https://docs.pytorch.org/docs/stable/notes/amp_examples.html#gradient-accumulation)

### Gradient Clipping
- **分类:** 数学与训练
- **实际含义:** 在梯度值或其合并范数超过选定阈值时，于 optimizer 更新前对其进行限制。
- **为什么重要:** 它能避免异常大的梯度破坏某个训练步骤，并产生非有限值。
- **实际使用:** 记录未裁剪的范数，在对 mixed-precision 梯度取消缩放后再裁剪，并调查反复发生的裁剪，不要把它当作回避不稳定性诊断的手段。
- **常见混淆:** 裁剪控制的是更新幅度，无法修复无效数据、损坏的损失函数或持续不合适的学习率。
- **相关术语:** Gradient, NaN (Not a Number), Mixed Precision, Learning Rate
- **来源:** [On the difficulty of training recurrent neural networks](https://arxiv.org/abs/1211.5063)

### Gradient Descent
- **分类:** 数学与训练
- **常见说法:** 在损失曲面上向下走。
- **实际含义:** 梯度下降是训练大多数机器学习模型的算法。它计算损失对每个权重的梯度，然后让每个权重沿相反方向走一小步：`w = w - learning_rate * gradient`。重复数千次后，这些步伐会让模型沿下坡走向更低的损失。
- **为什么重要:** 深度学习中几乎所有优化器，包括 SGD、动量和 Adam，都是这一更新规则的变体。如果训练发散或停滞，首先要检查这个更新中的学习率。
- **实际使用:** 取损失 `f(w) = w^2`，`w = 3`，学习率 0.1。梯度是 `2w = 6`，所以新权重是 `3 - 0.1 * 6 = 2.4`。下一步得到 1.92，权重不断缩小，趋向最小值 0。这里学习率超过 1.0 就会冲过头并发散。
- **常见混淆:** 梯度下降与随机梯度下降：批量梯度下降每步使用整个数据集，稳定但慢；SGD 用一个样本或 32 到 256 个样本的 minibatch 估计梯度，噪声更大但快得多。梯度下降与 backpropagation：backpropagation 计算梯度，梯度下降使用它。
- **学习课程:** [Optimization](../phases/01-math-foundations/08-optimization/); [Optimizers](../phases/03-deep-learning-core/06-optimizers/)
- **相关术语:** Gradient, Learning Rate, Optimizer, Stochastic Gradient Descent (SGD), Backpropagation

### Grounding
- **分类:** 检索与生成
- **实际含义:** 将生成的回答或动作与系统能够识别并检查的证据、状态或观测结果关联起来。
- **为什么重要:** Grounding 让系统有了不受约束生成之外的依据，也更容易发现缺乏支撑的主张。
- **实际使用:** 检索一段政策内容，要求回答引用它，并拒绝那些引用段落无法支撑的主张。
- **常见混淆:** 往 prompt 里加入文档创造了 grounding 的机会，并不保证模型会正确使用这些文档。
- **学习课程:** [检索增强生成](../phases/11-llm-engineering/06-rag/)
- **相关术语:** RAG (Retrieval-Augmented Generation), Hallucination, Verification Gate, Reranker

### Guardrails
- **分类:** 评估与安全
- **常见说法:** 模型周围的安全过滤器。
- **实际含义:** 用于约束输入、工具使用、输出、权限和升级处理的系统控制措施，可能包括 schema、策略检查、分类器、允许列表、sandbox、审批和操作后验证。
- **为什么重要:** 没有任何单一过滤器能覆盖所有失效模式，因此控制措施应按风险分层。
- **常见混淆:** Guardrails 能降低风险，但不能证明 AI 系统安全。
- **学习课程:** [Guardrails](../phases/11-llm-engineering/12-guardrails/)
- **相关术语:** Least Privilege, Approval Gate, Sandbox, Evaluation (Eval)

## H

### Hallucination
- **分类:** 评估与安全
- **常见说法:** 模型在说谎。
- **实际含义:** 生成内容虚假、缺乏现有证据支撑，或与任务的事实来源不一致。即使输出流畅且模型并无欺骗意图，也可能发生。
- **为什么重要:** 通常无法检查某个说法是否曾出现在训练数据中，因此生产检查应聚焦支撑性、正确性和可追溯性。
- **实际使用:** 对事实性回答要求提供引用证据，并评估每条引用是否确实支撑对应主张。
- **常见混淆:** Hallucination 是输出质量失败，不是对模型意图的诊断。
- **相关术语:** Grounding, RAG (Retrieval-Augmented Generation), Verification Gate

### Handoff
- **分类:** AI-native 开发
- **实际含义:** 在人员或 agent 之间结构化转交任务，同时保留目标、当前状态、证据、决策、约束和剩余工作。
- **为什么重要:** 良好的 handoff 能避免下一位执行者从长篇记录中重建整个任务，或重复已经完成的操作。
- **实际使用:** 用一份紧凑的任务包交付已接受的计划、改动文件、测试命令和结果、未解决风险以及确切的下一步动作。
- **常见混淆:** Summary 只说明发生了什么；handoff 还要说明哪个状态是权威状态，以及接下来应该做什么。
- **学习课程:** [多会话交接](../phases/14-agent-engineering/40-multi-session-handoff/)
- **相关术语:** Agent State, Checkpoint, Scope Contract, Progressive Disclosure

### HNSW
- **分类:** 检索与生成
- **别名:** Hierarchical Navigable Small World
- **实际含义:** 一种近似最近邻索引，将向量组织为分层的邻近图，并从粗粒度的上层逐步搜索到细粒度的下层。
- **为什么重要:** 当穷举比较过慢时，它是让高召回向量搜索在实际规模上可行的常用方法。
- **实际使用:** 围绕延迟、内存和 Recall@K 目标调优构建和查询参数；embedding 版本变化时重建索引。
- **常见混淆:** HNSW 是索引算法，不是相似度度量、embedding 模型或完整的向量数据库。
- **相关术语:** Approximate Nearest Neighbor (ANN), Vector Database, Embedding, Recall@K
- **来源:** [Efficient and Robust Approximate Nearest Neighbor Search Using HNSW](https://dl.acm.org/doi/10.1109/TPAMI.2018.2889473)

### Human-in-the-Loop (HITL)
- **分类:** Agent 与工具
- **别名:** Human oversight, human review
- **实际含义:** Human-in-the-loop（HITL）指在既定节点由人审查、纠正或批准 AI 系统的行为，而不是让它完全自行运行。典型的做法是让 agent 自动处理常规工作，在汇款或删除数据等不可逆步骤之前暂停，等待人工批准。
- **为什么重要:** 人的参与在高影响、含糊或不可逆的边界最有价值，而不该在每一步之后充当未定义的兜底。
- **实际使用:** 让 agent 自动分类常规请求，把不确定或高价值的案例连同证据和拟执行的操作转给审核人。等待期间持久化 agent 的状态，这样批准即使数小时后才到，运行也能从停下的地方继续。
- **常见混淆:** Human-in-the-loop 与 human-on-the-loop：in the loop 指系统等待人的决定，on the loop 指人监控并可以介入，但系统不会等待。有人工审核并不自动让系统变得安全，因为审核者需要时间、上下文、权限和明确的判断标准。
- **学习课程:** [Checkpoints and Rollback](../phases/15-autonomous-systems/16-checkpoints-rollback/)
- **相关术语:** Approval Gate, Verification Gate, Agent, Guardrails

### Hybrid Retrieval
- **分类:** 检索与生成
- **实际含义:** 在合并或重排序结果前，将不同方法的信号结合起来的检索方式，常见组合是词法匹配和稠密向量相似度。
- **为什么重要:** 精确标识符、罕见术语和语义改写的表现各不相同，单一检索信号可能遗漏有用证据。
- **实际使用:** 同时用 BM25 风格的关键词搜索和 embeddings 检索候选项，合并其排名，再针对用户 query 重排序合并后的集合。
- **常见混淆:** Hybrid retrieval 合并的是候选项信号；reranker 会对已检索到的候选项应用第二个相关性模型。
- **学习课程:** [高级 RAG](../phases/11-llm-engineering/07-advanced-rag/)
- **相关术语:** Semantic Search, Reranker, RAG (Retrieval-Augmented Generation), Embedding

### Hyperparameter
- **分类:** 数学与训练
- **常见说法:** 你要调优的设置。
- **实际含义:** 超参数是你在训练之前或训练期间选定的设置，区别于模型从数据中学到的值。学习率、批大小、层数、dropout 比率和采样温度都是典型的超参数。它们控制模型如何构建和训练，你通过在验证集上比较不同的运行来调节它们。
- **为什么重要:** 同一架构在同一数据上的两次运行，仅因超参数不同就可能相差很大。学习率通常最重要。
- **实际使用:** 选定搜索空间，例如学习率从 0.001 到 1.0、批大小从 16 到 512，然后用网格搜索、随机搜索或贝叶斯优化尝试各种组合。在验证集上给每次运行打分，测试集一直保持不动，留到最后使用。
- **常见混淆:** 参数与超参数：参数是优化器学到的权重和偏置，超参数是你选定、用来塑造学习过程的设置。超参数并非总在训练前固定；有些会按调度表或在推理时调整。
- **学习课程:** [Hyperparameter Tuning](../phases/02-ml-fundamentals/12-hyperparameter-tuning/)
- **相关术语:** Parameter, Learning Rate, Batch Size, Temperature, Dataset Split

## I

### Idempotency
- **分类:** AI-native 开发
- **实际含义:** 使用同一身份重复执行同一操作时，除第一次成功应用外，不会产生额外副作用的特性。
- **为什么重要:** 在分布式 agent 系统中，重试很常见。缺少幂等性时，一次不确定的响应就可能重复付款、评论、部署或创建记录。
- **实际使用:** 为工具请求附加幂等键，并持久化已完成的结果；这样重试会返回该结果，而不是再次执行写入。
- **常见混淆:** 幂等性不表示每个响应都逐字节相同，而是预期的状态变更不会被重复执行。
- **来源:** [HTTP Semantics: idempotent methods](https://www.rfc-editor.org/rfc/rfc9110.html#name-idempotent-methods)
- **相关术语:** Retry with Backoff, Durable Execution, Checkpoint

### Image Token
- **分类:** 多模态系统
- **实际含义:** 模型专用的视觉单元，以向量或离散码表示，通常来自图像 patch、区域或学习得到的视觉码本条目。
- **为什么重要:** 将视觉输入转换成序列后，transformer 风格的组件便能把图像与文本或其他已 token 化的模态一起处理。
- **实际使用:** 记录 token 是连续 patch 还是离散码，保留空间位置信息，测试分辨率和长宽比变化，并在模型输入预算中计入视觉 token。
- **常见混淆:** Image token 不一定对应一个像素、一个物体或固定的物理区域；它的范围由视觉 encoder 或 tokenizer 决定。
- **学习课程:** [Vision-Language Models](../phases/04-computer-vision/25-vision-language-models/)
- **相关术语:** Patch Embedding, Token, VAE (Variational Autoencoder), Vision Transformer (ViT)
- **来源:** [Vision Transformer](https://arxiv.org/abs/2010.11929); [VQ-VAE](https://arxiv.org/abs/1711.00937)

### In-Context Learning
- **分类:** Prompt 与上下文
- **实际含义:** 模型依据当前输入中提供的指令、示例或模式调整行为，而不进行常规参数更新。
- **为什么重要:** 它说明了同一个预训练模型如何在权重不变的情况下，借助上下文完成新任务。
- **实际使用:** 将有代表性的演示放在目标输入之前，测试顺序和格式的不同变体，并让评估示例与演示示例分离。
- **常见混淆:** In-context learning 是临时条件化，不是微调、持久记忆，也不能证明模型推断出了预期规则。
- **相关术语:** Few-Shot, Zero-Shot, Context Window, Prompt Engineering
- **来源:** [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165)

### Incident Response
- **分类:** 可靠性与运维
- **实际含义:** 针对威胁服务、数据、安全性或安保的事件，协同进行检测、分析、遏制、恢复、沟通和复盘学习的过程。
- **为什么重要:** 事件期间，明确的角色和证据比临场逞英雄更重要，尤其是模型行为和分布式依赖会掩盖实际故障边界。
- **实际使用:** 定义严重性分级和指挥角色，保留 trace 与审计记录，停止有害操作，沟通影响，验证恢复，并跟踪纠正工作直到完成。
- **常见混淆:** 事件响应管理事件及其后果；根因分析和长期预防会在服务即时恢复后继续进行。
- **学习课程:** [SRE for AI](../phases/17-infrastructure-and-production/23-sre-for-ai/)
- **相关术语:** Observability, Audit Log, Postmortem, Availability
- **来源:** [Google SRE: Managing Incidents](https://sre.google/sre-book/managing-incidents/); [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final)

### Indirect Prompt Injection
- **分类:** 安全与治理
- **实际含义:** 通过系统检索或观察到的内容发起的 prompt injection 攻击，例如网页、文档、邮件、图片文字或工具结果，而非直接通过用户指令传递。
- **为什么重要:** agent 在执行已授权任务时，可能遇到攻击者控制的指令，并误把这类内容当成具有权威的指导。
- **实际使用:** 将外部内容标为不受信任的数据并与指令分开，最小化工具权限，对重要操作要求审批，并在回归测试中加入恶意检索内容。
- **常见混淆:** Indirect 描述的是传递路径，并不意味着攻击更弱。检索内容中隐藏的指令，后果可以和直接用户 prompt 一样严重。
- **学习课程:** [Indirect Prompt Injection](../phases/18-ethics-safety-alignment/15-indirect-prompt-injection/)
- **相关术语:** Prompt Injection, Instruction Hierarchy, Trust Boundary, Data Exfiltration
- **来源:** [Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173)

### Inductive Bias
- **分类:** 模型与推理
- **常见说法:** 学习系统内置的假设。
- **实际含义:** 归纳偏置是学习算法为了能在训练数据之外泛化而做出的一组假设。卷积网络假设相邻像素相关，并且同一个模式在图像的任何位置含义相同。没有这类假设，模型可以用无穷多种方式拟合训练数据，却没有理由偏好其中任何一种。
- **为什么重要:** 与问题相匹配的偏置，让模型用更少的数据就能学会。较弱的偏置则把更多内容留给数据去学，只有数据足够时才有帮助。
- **实际使用:** 选择其假设与数据相符的架构：图像的局部性用卷积，顺序用循环或因果掩码，任何元素都可能与其他元素相关时用注意力。这就是 vision transformer 通常需要比 CNN 更多数据或预训练才能达到相同精度的原因。
- **常见混淆:** 归纳偏置与统计偏差：归纳偏置是引导学习的设计假设，而 bias-variance tradeoff 中的 bias 是过于简单的模型的系统性误差。归纳偏置也不是数据中的社会偏见。Transformer 仍然通过 tokenization、位置处理、掩码、架构、数据和目标带有归纳偏置。
- **学习课程:** [Vision Transformers](../phases/04-computer-vision/14-vision-transformers/); [Convolutions from Scratch](../phases/04-computer-vision/02-convolutions-from-scratch/)
- **相关术语:** CNN (Convolutional Neural Network), Transformer, Feature, Bias-Variance Tradeoff

### Inference
- **分类:** 模型与推理
- **常见说法:** 运行一个已训练模型。
- **实际含义:** 执行已训练模型来产出预测、评分、嵌入（embedding）或生成的 token，且不对其参数进行常规训练更新。
- **常见混淆:** 即使模型权重保持不变，应用仍可在 inference 期间更新缓存、对话状态或外部记忆。
- **相关术语:** Autoregressive, Streaming, KV Cache

### Information Theory
- **分类:** 数学与训练
- **实际含义:** 信息论是把信息作为意外程度来度量的数学分支。概率为 p 的事件携带 `-log2(p)` 比特：越不可能发生，你学到的越多。熵是一个分布的平均意外程度。公平硬币的熵为 1 比特；正面朝上概率为 99% 的硬币约为 0.08 比特。
- **为什么重要:** 训练模型所用的损失函数源于它。交叉熵、KL 散度和 perplexity 都是信息论中的量，最小化交叉熵等价于最大化数据的似然。
- **实际使用:** 熵是 `H(p) = -sum(p_i * log2(p_i))`。交叉熵 `H(p, q)` 衡量用模型 q 描述来自 p 的数据的代价，KL 散度是额外的代价：`H(p, q) - H(p)`。互信息衡量知道一个变量能告诉你多少关于另一个变量的信息。
- **常见混淆:** 熵与交叉熵：熵描述一个分布，交叉熵把模型的分布与真实分布作比较。在信息论中，信息指不确定性的减少，而不是含义或有用性；比特用以 2 为底的对数，nat 用自然对数。
- **学习课程:** [Information Theory](../phases/01-math-foundations/09-information-theory/)
- **相关术语:** Cross-Entropy, Perplexity, Loss Function, Calibration

### Instruction Following
- **分类:** Prompt 与上下文
- **实际含义:** 模型将自然语言指令和给定上下文映射为满足既定任务与约束的行为的能力。
- **为什么重要:** 语言生成可以很流畅，却不一定遵守用户要求的操作、格式、边界或优先级。
- **实际使用:** 使用冲突约束、格式要求、无关上下文和拒答案例，将指令遵循度与答案质量分开评估。
- **常见混淆:** Instruction following 不等于事实正确性、alignment，或服从每一段看起来像指令的字符串。
- **相关术语:** SFT (Supervised Fine-Tuning), Prompt Engineering, Instruction Hierarchy, Alignment
- **来源:** [Finetuned Language Models Are Zero-Shot Learners](https://arxiv.org/abs/2109.01652)

### Instruction Hierarchy
- **分类:** Prompt 与上下文
- **实际含义:** 用于化解不同权威来源之间指令冲突的一套规则，例如应用政策、用户和不受信任的检索内容。
- **为什么重要:** Agent 系统将可信目标与外部文本混在一起，因此当低权威内容与高优先级约束冲突时，模型和 harness 需要有明确的应对规则。
- **实际使用:** 将不受信任的工具输出标为数据，把高优先级约束置于该内容之外，并测试直接和间接冲突案例。
- **常见混淆:** Instruction hierarchy 可以改善行为，但并非安全边界；最小权限和审批控制仍会限制后果。
- **相关术语:** System Prompt, Prompt Injection, Least Privilege, Tool Contract
- **来源:** [The Instruction Hierarchy](https://arxiv.org/abs/2404.13208)

### Inter-Token Latency (ITL)
- **分类:** 基础设施与服务
- **实际含义:** 单个请求中两个连续输出 token 到达事件之间的经过时间；对第一个 token 之后的输出 token，计算为 `t_i - t_(i-1)`。
- **为什么重要:** 单次间隔可暴露 decode 卡顿和流式输出抖动；这些问题很容易被按请求计算的平均值掩盖，尤其是在 batch、抢占或混合负载下。
- **实际使用:** 记录每个首 token 后间隔及其请求和 token 位置；再按工作负载、输出长度和并发度报告分布，不要把请求边界混在一起。
- **常见混淆:** ITL 是两个连续 token 之间的一次间隔。Time per output token 是跨越这些间隔的按请求平均值；Time to first token 则覆盖流式输出开始前的等待。
- **学习课程:** [Inference Metrics and Goodput](../phases/17-infrastructure-and-production/08-inference-metrics-goodput/)
- **相关术语:** Time per Output Token (TPOT), Time to First Token (TTFT), Decode Phase, Tail Latency
- **来源:** [DistServe](https://arxiv.org/abs/2401.09670)

## J

### Jailbreak
- **分类:** 安全与治理
- **实际含义:** 一种对抗性输入或交互策略，意在让模型产生其训练或应用控制本应阻止的行为。
- **为什么重要:** 成功的 jailbreak 会暴露既定政策与实际行为之间的缺口；当模型可控制工具或受保护数据时，后果会更严重。
- **实际使用:** 从被禁止的行为中推导测试族，改变格式和交互长度，同时衡量拒答与有害完成，并将确认的失败转为带版本的对抗性 eval。
- **常见混淆:** Jailbreak 针对模型或系统的行为限制。Prompt injection 则重定向指令遵循，通常服务于攻击者的目标；一次交互可能同时涉及两者。
- **学习课程:** [Jailbreak Taxonomy](../phases/19-capstone-projects/82-jailbreak-taxonomy/)
- **相关术语:** Prompt Injection, Red Teaming, Guardrails, Eval Set
- **来源:** [Universal and Transferable Adversarial Attacks on Aligned Language Models](https://arxiv.org/abs/2307.15043)

### JAX
- **分类:** 数学与训练
- **常见说法:** 用于加速机器学习的类 NumPy 系统。
- **实际含义:** 一个 Python 库，可对数值函数进行自动微分、编译、向量化和跨加速器并行执行等变换。其变换机制最适合状态显式、采用函数式风格的代码。
- **常见混淆:** JAX 并不禁止所有有状态编程，但在被变换的函数中隐藏 mutation，可能导致错误或不受支持的行为。
- **学习课程:** [Introduction to JAX](../phases/03-deep-learning-core/12-intro-to-jax/)
- **来源:** [JAX documentation](https://docs.jax.dev/en/latest/)
- **相关术语:** Autograd, Tensor, CUDA

### JSON-RPC
- **分类:** Agent 与工具
- **实际含义:** JSON-RPC 是一种轻量协议，通过发送小的 JSON 消息来调用另一个程序上的函数。请求指明方法、传入参数并带有 id；响应在同一个 id 下返回结果或错误。它不依赖任何传输层，可以运行在 HTTP、WebSocket 或标准输入输出之上。
- **为什么重要:** Model Context Protocol 的客户端与服务器之间的每条消息都使用 JSON-RPC 2.0，Language Server Protocol 和以太坊节点也一样。调试任何 MCP 集成都需要读懂它。
- **实际使用:** 请求形如 `{"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}`。响应带有 `result` 或 `error`，并带有相同的 `id`。Notification 没有 `id`，也不会得到回复。标准错误码包括：未知方法为 -32601，参数无效为 -32602。
- **常见混淆:** JSON-RPC 与 REST：REST 对资源建模，用 URL 寻址、用 HTTP 动词操作；JSON-RPC 对具名函数调用建模，通常把它们都发往同一个端点。JSON-RPC 只定义消息格式；认证、会话和传输交给应用处理。
- **学习课程:** [MCP Fundamentals: Stateless Requests and JSON-RPC](../phases/13-tools-and-protocols/06-mcp-fundamentals/)
- **相关术语:** MCP (Model Context Protocol), Stateless MCP, Function Calling, Tool Contract
- **来源:** [JSON-RPC 2.0 Specification](https://www.jsonrpc.org/specification)

## K

### k-Nearest Neighbors (k-NN)
- **分类:** 模型与推理
- **别名:** KNN, k-NN
- **实际含义:** k 近邻（k-NN）是通过查看训练数据中最接近的 k 个点，来预测新点标签的算法。分类时在这些邻居之间多数投票；回归时对它们的值取平均。它没有训练步骤：模型就是存储下来的数据集。
- **为什么重要:** 它是行之有效的最简单方法，也是有用的基线。同样的最近邻思路用在 embedding 上，就是向量搜索和检索的基础。
- **实际使用:** 计算查询点到每个已存储点的距离，排序，取最近的 k 个，然后投票。先对特征做缩放，因为距离会被数值最大的特征主导。常见的起点是令 k 等于点数的平方根，二分类时用奇数 k 以避免平局。
- **常见混淆:** k-NN 与 k-means：k-NN 是监督式的，利用带标签的邻居来预测；k-means 是无监督的，把无标签的点分成 k 个簇。在 k-NN 中，k 太小会跟着噪声走而过拟合，k 太大则会使边界过于平滑而欠拟合。
- **学习课程:** [K-Nearest Neighbors and Distances](../phases/02-ml-fundamentals/06-knn-and-distances/)
- **相关术语:** Approximate Nearest Neighbor (ANN), Hyperparameter, Unsupervised Learning, Cosine Similarity

### Knowledge Distillation
- **分类:** 数学与训练
- **实际含义:** 训练 student model 复现更强 teacher 的特定行为或输出分布，通常同时使用常规目标标签。
- **为什么重要:** 当直接服务 teacher 不现实或成本过高时，它可以把有用行为迁移到更小或更便宜的模型中。
- **实际使用:** 定义 teacher 输出、temperature、student loss 和留出 eval set；再将 student 同 teacher 以及仅用标签的基线进行比较。
- **常见混淆:** Distillation 迁移的是训练分布上的行为，不会复制 teacher 的每种能力、事实或安全属性。
- **相关术语:** Fine-tuning, Loss Function, Logits, Quantization
- **来源:** [Distilling the Knowledge in a Neural Network](https://arxiv.org/abs/1503.02531)

### KV Cache
- **分类:** 模型与推理
- **常见说法:** 能加快 token 生成的缓存。
- **实际含义:** KV cache 保存 transformer 已为更早的 token 计算出的注意力 key 和 value，所以每个新 token 只需计算自己，而不必重新处理整个序列。它让文本生成变快。代价是内存：对于 700 亿参数的 Llama 模型，32,000 个 token 时约占 10 GB。
- **为什么重要:** 它减少重复计算，但占用的内存会随序列长度、层数、批大小和模型配置增长。在繁忙的服务器上，常常是缓存而不是权重，限制了一块 GPU 能容纳多少请求。
- **实际使用:** 缓存大小大致是 2 x 层数 x KV 头数 x 头维度 x 序列长度 x 每个值的字节数。对于 80 层、8 个 KV 头、头维度 128、16 位数值，每个 token 是 327,680 字节。Grouped-query attention 通过让多个 query 头共享 key 和 value 头来缩小缓存。
- **常见混淆:** KV cache 与 prompt cache：KV cache 是某个序列的运行时注意力状态，prefix caching 在请求之间复用符合条件的 KV 状态，prompt caching 则是更宽泛的、由提供商或应用定义的复用契约。KV cache 不改变模型的输出，只是避免重新计算。
- **名称由来:** K 和 V 是注意力机制中的 key 和 value 张量，也是可以为过去的 token 复用的两部分。
- **学习课程:** [KV Cache and Flash Attention](../phases/07-transformers-deep-dive/12-kv-cache-flash-attention/)
- **相关术语:** Attention, Autoregressive, Prefix Caching, Prompt Cache, Paged KV Cache

## L

### Late Fusion
- **分类:** 多模态系统
- **实际含义:** 通过独立的 encoder 或预测器处理各模态，并在接近任务输出时合并其高层表示、评分或决策。
- **为什么重要:** 独立分支可使用特定模态的架构并容忍缺失输入，但也可能错过更早融合才能捕获的细粒度交互。
- **实际使用:** 校准每个分支，定义缺失模态如何影响合并，比较评分层和特征层组合，并将各分支单独作为消融实验进行评估。
- **常见混淆:** Late fusion 描述的是合并发生的位置，不表示简单平均，也不保证各模态贡献相等。
- **学习课程:** [Cross-Attention Fusion](../phases/19-capstone-projects/61-cross-attention-fusion/)
- **相关术语:** Early Fusion, Multimodal Fusion, Modality, Evaluation (Eval)
- **来源:** [Multimodal Deep Learning](https://ai.stanford.edu/~ang/papers/icml11-MultimodalDeepLearning.pdf); [Multimodal Machine Learning: A Survey and Taxonomy](https://arxiv.org/abs/1705.09406)

### Latent Space
- **分类:** 数据与表示
- **常见说法:** 模型的隐藏表示空间。
- **实际含义:** 一种学习得到的表示空间，其坐标编码对模型有用的因素。它可能比输入维度更低，但并非每种 latent representation 都要求压缩。
- **常见混淆:** 邻近点是否有意义地相似，取决于模型和训练目标实际学到了什么。
- **相关术语:** Embedding, VAE (Variational Autoencoder), Feature

### Learning Rate
- **分类:** 数学与训练
- **常见说法:** 每次优化步长的大小。
- **实际含义:** 优化器用来控制参数更新幅度的缩放系数。取值过大会让训练不稳定；取值过小则会使有用的进展慢到不切实际。
- **常见混淆:** 实际更新还取决于优化器、调度策略、梯度规模、batch 和参数历史。
- **相关术语:** Optimizer, Gradient Descent, Batch Size

### Learning Rate Schedule
- **分类:** 数学与训练
- **实际含义:** 按步数、epoch、指标或预设曲线，随着训练进行而改变优化器学习率的策略。
- **为什么重要:** 训练的不同阶段可能受益于不同的更新幅度，因此固定学习率可能在早期不稳定，或在后期造成浪费。
- **实际使用:** 将调度策略与优化器配置一起版本化，记录每步的实际学习率，并在相同 token 或更新预算下比较不同调度策略。
- **常见混淆:** Scheduler 控制的是学习率随时间的变化；它不决定优化器何时执行一步，也不保证收敛。
- **相关术语:** Learning Rate, Warmup, Optimizer, Epoch
- **来源:** [SGDR](https://arxiv.org/abs/1608.03983); [Attention Is All You Need](https://arxiv.org/abs/1706.03762)

### Least Privilege
- **分类:** 评估与安全
- **实际含义:** 仅为模型、agent、工具或用户授予当前任务所需的权限，并且只在需要期间授予。
- **为什么重要:** 模型会犯错，也可能遵循恶意指令。收窄权限能降低单次失败可造成的损失。
- **实际使用:** 给文档 agent 源文件的读权限和单个分支的写权限，但不给生产凭证或合并权限。
- **常见混淆:** Authentication 证明身份；least privilege 限制该身份能做什么。
- **相关术语:** Sandbox, Approval Gate, Prompt Injection, Tool Contract

### Lemmatization
- **分类:** 数据与表示
- **实际含义:** 词形还原（lemmatization）是一个文本预处理步骤，把每个词还原为其词典形式，称为 lemma。它使用词的词性以及词表或形态分析器，所以 "ran" 变成 "run"，"better" 变成 "good"。与词干提取不同，结果始终是一个真实的词。
- **为什么重要:** 把一个词的各种屈折形式归到一起，可以改善计数、搜索和经典的文本分类。因为输出是真实的词，在报告和特征中依然可读。
- **实际使用:** 先对文本分词，标注每个 token 的词性，再查找 lemma。词性很关键："meeting" 作名词时的 lemma 是它本身，作动词时的 lemma 是 "meet"。spaCy 和 NLTK 等库提供词形还原器。
- **常见混淆:** 词形还原与词干提取：词干提取器按规则剥离后缀，可能返回 "organ" 这类并非单词的结果（对应 "organization"）；词形还原器返回词典形式，需要更多时间和语言数据。在基于现代子词 tokenizer 的流水线中，词形还原和词干提取都会被跳过。
- **学习课程:** [Text Processing: Tokenization, Stemming, Lemmatization](../phases/05-nlp-foundations-to-advanced/01-text-processing/)
- **相关术语:** Stemming, Tokenization, TF-IDF

### Linear Regression
- **分类:** 模型与推理
- **实际含义:** 线性回归是通过让一条直线（有多个输入时是一个平面）穿过数据来预测数值的模型。单个输入时模型是 `y = w * x + b`，其中 `w` 是斜率，`b` 是截距。训练就是找出使平方误差尽可能小的取值。
- **为什么重要:** 它是最简单的监督学习模型，也是理解权重、损失函数和梯度下降的起点。在尝试更复杂的方法之前，它也是值得先超越的基线。
- **实际使用:** 当 `w = 2`、`b = 1` 时，输入 3 预测为 7。代价是均方误差：`(prediction - actual)^2` 的平均值。你可以用梯度下降最小化它，也可以用正规方程直接求解，特征数较少时这样做很实用。
- **常见混淆:** 线性回归与逻辑回归：线性回归预测价格这样的连续数值，逻辑回归预测类别的概率。线性回归中的"线性"指的是权重，所以使用平方特征或取对数特征的模型仍然是线性回归。
- **学习课程:** [Linear Regression](../phases/02-ml-fundamentals/02-linear-regression/)
- **相关术语:** Logistic Regression, Loss Function, Gradient Descent, Weight, Overfitting

### LLM (Large Language Model)
- **分类:** 模型与推理
- **常见说法:** AI 应用的大脑。
- **实际含义:** 容量足够大、训练覆盖广泛，能通过 prompting 或适配完成多种语言任务的 language model。当前大多数 LLM 使用 transformer 架构和序列预测目标，但规模阈值、数据来源和训练配方各不相同。
- **常见混淆:** LLM 是模型组件；工具、检索、状态、政策和产品逻辑都位于其周边系统中。
- **相关术语:** Transformer, Autoregressive, Agent Harness

### LLM-as-a-Judge
- **分类:** 评估与安全
- **实际含义:** 使用 language model 按 rubric 对另一系统的输出进行评分、比较、分类或批评。
- **为什么重要:** 对于清晰度或指令遵循这类难以写成精确匹配测试的质量，它可以扩展评估规模。
- **实际使用:** 向独立的 evaluator model 提供任务、候选答案、参考证据和结构化 rubric，再用人工审查过的示例校准其评分。
- **常见混淆:** Judge model 不是真值。它可能受顺序、篇幅、文风、prompt 措辞或模型共同失效模式影响而产生偏差。
- **学习课程:** [Eval-Driven Agent Development](../phases/14-agent-engineering/30-eval-driven-agent-development/)
- **相关术语:** Evaluation (Eval), Eval Set, Verification Gate, Precision & Recall

### Load Shedding
- **分类:** 可靠性与运维
- **实际含义:** 当需求超过可用于产出有效结果的容量时，在一个或多个过载边界有意拒绝、丢弃或取消选定工作。
- **为什么重要:** 过载时若继续接受每个请求，排队会不断加剧，直到几乎所有请求都错过截止时间，恢复也会更困难。
- **实际使用:** 尽早在已有充分信息的边界实施丢弃；尽量保留高优先级及已准入的工作；识别过载范围；只有在条件暂时存在且请求仍处于其重试预算内时，才将响应标为可重试。
- **常见混淆:** Load shedding 不局限于已接收的工作。Admission control 专指接收前的关卡；rate limiting 即使在仍有容量时也可执行使用政策。
- **相关术语:** Admission Control, Backpressure, Rate Limit, Graceful Degradation
- **来源:** [Google SRE: Handling Overload](https://sre.google/sre-book/handling-overload/)

### Logistic Regression
- **分类:** 模型与推理
- **实际含义:** 逻辑回归是预测是非结果概率的分类模型。它先计算输入特征的加权和，再把它传给 sigmoid 函数，后者把任意数字压缩到 0 到 1 的范围。加权和为 0 时概率为 0.5，加权和为 2 时约为 0.88。
- **为什么重要:** 它是分类的标准基线：训练快、不易出问题、容易解释，因为每个权重都显示某个特征如何改变几率。带 sigmoid 激活的单个神经元就是同一个模型。
- **实际使用:** 计算 `p = 1 / (1 + exp(-(w . x + b)))`，当 `p` 高于 0.5 之类的阈值时预测为正类，并用梯度下降最小化二元交叉熵来训练权重。移动阈值，可以在精确率和召回率之间取舍。
- **常见混淆:** 逻辑回归与线性回归：线性回归预测一个数值，输出可能低于 0 或高于 1；逻辑回归预测某个类别的概率。逻辑回归用作分类器，名字里的"回归"指的是把对数几率拟合为线性函数。超过两个类别时，逻辑回归用 softmax 取代 sigmoid。
- **学习课程:** [Logistic Regression](../phases/02-ml-fundamentals/03-logistic-regression/)
- **相关术语:** Linear Regression, Cross-Entropy, Softmax, Precision & Recall, Gradient Descent

### Logits
- **分类:** 模型与推理
- **实际含义:** Logits 是模型在被转换成概率之前输出的原始分数。语言模型为词表中每个 token 产生一个 logit；随后 softmax 把这些分数转换成总和为 1 的分布。Logits 可以是任意实数，所以 2、1、0 这三个分数会变成约 0.67、0.24 和 0.09。
- **为什么重要:** Temperature、softmax、top-k 和 top-p 都直接作用于 logits 或由其派生，因此 logits 连接了模型计算与生成 token。
- **实际使用:** API 提供时，查看 logits 或 log probability，在采样前应用掩码，不要把原始数值大小当作校准过的置信度。给所有 logits 加同一个常数，softmax 之后没有任何变化；只有 logits 之间的差值才有意义。
- **常见混淆:** Logits 与概率：logits 没有上下界、总和不为 1，概率则介于 0 和 1 之间且总和为 1。在统计学中，概率 p 的 logit 是 `log(p / (1 - p))`，即 sigmoid 的反函数，这就是 logits 名称的来源。没有定义好的变换，不同无关位置、模型或任务之间的 logits 不可比较。
- **学习课程:** [GPT and Causal Language Modeling](../phases/07-transformers-deep-dive/07-gpt-causal-language-modeling/); [Logistic Regression](../phases/02-ml-fundamentals/03-logistic-regression/)
- **相关术语:** Softmax, Temperature, Token, Cross-Entropy, Top-k Sampling
- **来源:** [Attention Is All You Need](https://arxiv.org/abs/1706.03762)

### LoRA (Low-Rank Adaptation)
- **分类:** 数学与训练
- **常见说法:** 参数高效的微调。
- **实际含义:** 一种方法：保持基础权重冻结，仅为选定层学习低秩更新矩阵。相较全参数微调，它可减少可训练参数数量，并降低训练内存消耗。
- **常见混淆:** 实际节省的内存和速度取决于秩、目标模块、优化器状态、激活值内存、量化和实现方式。
- **学习课程:** [Fine-Tuning and LoRA](../phases/11-llm-engineering/08-fine-tuning-lora/)
- **来源:** [LoRA paper](https://arxiv.org/abs/2106.09685)
- **相关术语:** Fine-tuning, QLoRA, Parameter

### Loss Function
- **分类:** 数学与训练
- **常见说法:** 衡量训练误差的数值。
- **实际含义:** 将预测与目标（有时还包含正则化项）映射为优化过程尝试降低的值的目标函数。损失函数决定训练会直接奖励或惩罚哪些错误。
- **常见混淆:** 较低的训练损失不保证在生产任务上产生有用、安全或可泛化的行为。
- **相关术语:** Cross-Entropy, Gradient, Evaluation (Eval)

### Lost in the Middle
- **分类:** Prompt 与上下文
- **实际含义:** 一种长上下文失效模式：模型表现会随证据位置而变化，当相关信息处于开头与结尾之间时可能退化。
- **为什么重要:** 即使证据装得进上下文窗口，也不能保证模型会以同样的可靠性使用每个位置的信息。
- **实际使用:** 测试多种证据位置，减少干扰项，把决策关键约束放在仍然显眼的位置，并根据来源核验答案。
- **常见混淆:** Lost in the middle 是被观察到的行为模式，并不是对每个模型、任务或位置都同样成立的固定定律。
- **相关术语:** Context Window, Context Engineering, Eval Set, Grounding
- **来源:** [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/)

## M

### Matrix Transformation
- **分类:** 数学与训练
- **实际含义:** 矩阵变换是通过把每个点的坐标乘以一个矩阵来移动空间中每个点的函数。旋转、缩放、剪切、反射和投影都是矩阵变换。矩阵的列显示基向量落在哪里，这就决定了其他每个点的去向。
- **为什么重要:** 神经网络的一层就是一次矩阵变换加上非线性。把权重矩阵看成对数据进行旋转、拉伸和投影的东西，会让 embedding、注意力和降维更容易想象。
- **实际使用:** 角度为 t 的二维旋转是 `[[cos t, -sin t], [sin t, cos t]]`；t 取 90 度时，它把点 (1, 0) 送到 (0, 1)。分别缩放 2 倍和 0.5 倍是 `[[2, 0], [0, 0.5]]`。要先后应用两次变换，就把矩阵相乘。顺序很重要：先旋转再缩放，与先缩放再旋转不同。
- **常见混淆:** 线性变换与仿射变换：单独一个矩阵总是保持原点不动，所以无法平移；加上偏置向量就得到仿射变换，这正是神经网络层所计算的。矩阵变换并不总是可逆：当行列式（衡量它对面积或体积的缩放程度）为 0 时，变换无法撤销。
- **学习课程:** [Matrix Transformations](../phases/01-math-foundations/03-matrix-transformations/)
- **相关术语:** Eigenvalue, Singular Value Decomposition (SVD), Tensor, Weight

### Maximum Marginal Relevance (MMR)
- **分类:** 检索与生成
- **实际含义:** 一种选择规则，在与查询的相关性和相对于已选条目的新颖性之间取得平衡。
- **为什么重要:** 它可以减少重复的 chunk，使有限的上下文预算覆盖更多不同的证据。
- **实际使用:** 先检索候选池，再使用有文档说明的相关性—多样性权重选择下一项，并同时评估答案质量和来源覆盖度。
- **常见混淆:** MMR 对已有候选集合进行多样化；它不会检索缺失的证据，也不能证明所选段落正确。
- **相关术语:** Reranker, Chunking, RAG (Retrieval-Augmented Generation), Grounding
- **来源:** [The Use of MMR, Diversity-Based Reranking for Reordering Documents and Producing Summaries](https://www.cs.cmu.edu/~jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf)

### MCP (Model Context Protocol)
- **分类:** Agent 与工具
- **常见说法:** 让 AI 应用连接工具和上下文的一种标准方式。
- **实际含义:** MCP 即 Model Context Protocol，是一项开放标准，让 AI 应用通过统一的通用接口连接外部工具和数据。MCP server 暴露三类东西：模型可以调用的工具、可以读取的资源，以及可复用的 prompt。支持 MCP 的 host 可以使用任何这样的 server，无需定制集成代码。
- **为什么重要:** 没有共享协议，每个应用都要为每个服务单独写连接器。有了 MCP，工具只需写成一个 server，就能在任何兼容的 host 中使用。
- **实际使用:** 消息采用 JSON-RPC 2.0。客户端用 `tools/list` 列出 server 的工具，用 `tools/call` 运行其中一个。在 2026-07-28 修订版中，每个请求都带上协议版本和客户端能力，不再依赖初始化握手或协议会话，因此每个请求都能独立被理解、路由和重试。
- **常见混淆:** MCP 与 function calling：function calling 是模型请求运行某个工具的方式，MCP 是应用发现并连接工具的方式。MCP 规范化了发现与交换；它并不决定哪个工具可以安全调用，不授予权限，也不禁止应用使用显式的状态句柄。
- **学习课程:** [Model Context Protocol](../phases/11-llm-engineering/14-model-context-protocol/); [MCP Fundamentals](../phases/13-tools-and-protocols/06-mcp-fundamentals/)
- **相关术语:** Stateless MCP, Multi Round-Trip Request (MRTR), JSON-RPC, Function Calling, Tool Contract, Least Privilege
- **来源:** [MCP 2026-07-28 key changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog)

### Membership Inference
- **分类:** 安全与治理
- **实际含义:** 一种攻击：通过观察模型输出或其他可访问的信号，推测某条特定记录或样本是否被包含在模型训练数据中。
- **为什么重要:** 即使模型不会逐字复现某条记录，可区分的行为仍可能泄露其是否参与了敏感数据集。
- **实际使用:** 在真实查询接口下测试有代表性的成员和非成员，限制不必要的置信度信号，减少数据暴露，并根据效用要求评估隐私防护。
- **常见混淆:** Membership inference 询问记录是否参与训练。Model extraction 试图复现模型行为，而直接 memorization 测试则询问能否恢复内容。
- **学习课程:** [Differential Privacy for LLMs](../phases/18-ethics-safety-alignment/22-differential-privacy-for-llms/)
- **相关术语:** Data Leakage, Data Minimization, Eval Set, Data Classification
- **来源:** [Membership Inference Attacks Against Machine Learning Models](https://doi.org/10.1109/SP.2017.41)

### Mixed Precision
- **分类:** 数学与训练
- **常见说法:** 使用低精度算术来节省速度和内存。
- **实际含义:** 一种数值策略，对不同运算使用不同数据类型：通常为许多矩阵运算使用较低精度，并为需要更大数值范围或稳定性的值使用较高精度。
- **常见混淆:** 对速度、内存和准确率的影响取决于硬件、数据类型、缩放方法、kernel 和模型，并不是固定倍数。
- **相关术语:** Tensor, CUDA, NaN (Not a Number), Quantization

### Modality
- **分类:** 多模态系统
- **实际含义:** 一种具有自身结构和采集过程的信息形式，例如文本、图像、音频、视频、深度信息或传感器测量值。
- **为什么重要:** 不同模态具有不同的采样率、噪声、空间或时间结构以及缺失数据行为，因此一种预处理假设很少能适用于所有模态。
- **实际使用:** 在设计对齐或融合前，记录每种模态的来源、单位、分辨率、时间信息、预处理和缺失值策略。
- **常见混淆:** 模态不只是文件扩展名或特征列。多种编码可以表示同一种模态，一个样本也可以包含多种模态。
- **学习课程:** [MIO Any-to-Any Streaming](../phases/12-multimodal-ai/16-mio-any-to-any-streaming/)
- **相关术语:** Multimodal Model, Token, Tensor, Embedding
- **来源:** [ImageBind: One Embedding Space To Bind Them All](https://arxiv.org/abs/2305.05665); [Multimodal Machine Learning: A Survey and Taxonomy](https://arxiv.org/abs/1705.09406)

### Modality Alignment
- **分类:** 多模态系统
- **实际含义:** 学习或建立不同模态表示之间的对应关系，以便匹配语义上或时间上相关的条目。
- **为什么重要:** 当系统无法跨结构不同的输入连接同一事件、对象或概念时，融合和跨模态检索就会失败。
- **实际使用:** 定义正样本对和负样本对，保留时间或空间元数据，评估错配示例，并将对齐与下游任务准确率分开衡量。
- **常见混淆:** 对齐使表示能够比较或建立对应关系；它不要求表示变得完全相同，也不要求抹去模态特有的信息。
- **学习课程:** [Projection Layer Modality Alignment](../phases/19-capstone-projects/60-projection-layer-modality-align/)
- **相关术语:** Shared Embedding Space, Contrastive Learning, Grounding, Multimodal Fusion
- **来源:** [Learning Transferable Visual Models From Natural Language Supervision](https://proceedings.mlr.press/v139/radford21a.html)

### Model Card
- **分类:** 评估与安全
- **实际含义:** 一份结构化报告，描述模型的预期用途、评估条件、性能特征、局限性以及相关的伦理或安全考量。
- **为什么重要:** 它为下游构建者提供背景，帮助判断已报告的证据是否适用于其用户和部署条件。
- **实际使用:** 记录模型版本、训练和评估范围、子群体结果、已知失效模式、禁止用途以及每项声明的日期。
- **常见混淆:** Model card 用于传达证据和局限性；它不是认证、担保、系统威胁模型，也不能替代针对具体部署的评估。
- **相关术语:** Eval Set, Dataset Split, Distribution Shift, Alignment
- **来源:** [Model Cards for Model Reporting](https://dl.acm.org/doi/10.1145/3287560.3287596)

### Model Router
- **分类:** AI-native 开发
- **实际含义:** 一个组件，依据能力、延迟、成本、上下文大小、政策和当前可用性等要求，为请求选择模型或 provider。
- **为什么重要:** 不同任务和故障条件适合不同模型；路由无需将每个请求发送给最大模型，也能提升结果质量。
- **实际使用:** 将低风险提取任务发送给快速模型，将复杂代码审查发送给能力更强的模型，并且只故障转移到满足相同数据政策的 provider。
- **常见混淆:** 路由是一项政策决策；随机负载均衡只是在分配流量。
- **相关术语:** Evaluation (Eval), Circuit Breaker, Rate Limit, Cost per Successful Task

### Model Serving
- **分类:** 基础设施与服务
- **实际含义:** 一层运行时和 API，负责加载带版本的模型产物、接受 inference 请求、调度执行、管理资源，并在运维契约下返回结果。
- **为什么重要:** 如果未明确工程化排队、batching、放置、版本控制、取消和响应边界，再强大的模型也可能产出不可靠的产品。
- **实际使用:** 固定模型和 tokenizer 版本，验证请求限制，暴露就绪状态和延迟信号，控制并发，并在将生产流量路由过去前测试回滚。
- **常见混淆:** Model serving 的范围大于一次 inference 调用，小于完整应用；完整应用还可能包括检索、工具、政策和用户状态。
- **学习课程:** [Self-Hosted Serving Selection](../phases/17-infrastructure-and-production/28-self-hosted-serving-selection/)
- **相关术语:** Inference, Model Router, Autoscaling, Observability
- **来源:** [Clipper](https://arxiv.org/abs/1612.03079)

### MoE (Mixture of Experts)
- **分类:** 模型与推理
- **常见说法:** 对每个 token 只激活部分参数的大型模型。
- **实际含义:** 一种架构，包含多个 expert 子网络以及一个学习到的 router，后者为每个输入单元（通常是每个 token）选择其中一部分。稀疏激活无需在每次前向传播中使用所有 expert，也能增加总参数容量。
- **为什么重要:** 计算、内存、通信、路由均衡和质量取决于具体架构与 serving 系统。
- **常见混淆:** 除非模型开发者披露，否则产品名称不能证明其采用了 MoE 架构。
- **学习课程:** [Mixture of Experts](../phases/07-transformers-deep-dive/11-mixture-of-experts/)
- **相关术语:** Transformer, Model Router, Parameter

### Multimodal Fusion
- **分类:** 多模态系统
- **实际含义:** 将来自一种以上模态的证据或学习到的表示结合起来，生成联合表示、预测或输出。
- **为什么重要:** 各模态可以提供互补证据，但朴素的组合可能放大噪声、时间误差，或让某一信息流占据主导。
- **实际使用:** 建立单模态基线，明确融合点和 mask，测试缺失与矛盾的输入，并报告每个已评估切片由哪些模态驱动。
- **常见混淆:** Fusion 是组合操作；alignment 建立对应关系；仅将两种模态放进一个请求，并不能证明两者任一项已成功发生。
- **学习课程:** [Cross-Attention Fusion](../phases/19-capstone-projects/61-cross-attention-fusion/)
- **相关术语:** Early Fusion, Late Fusion, Cross-Attention, Modality Alignment
- **来源:** [Multimodal Deep Learning](https://ai.stanford.edu/~ang/papers/icml11-MultimodalDeepLearning.pdf); [Multimodal Machine Learning: A Survey and Taxonomy](https://arxiv.org/abs/1705.09406)

### Multimodal Model
- **分类:** 多模态系统
- **实际含义:** 一种模型，通过表示、对齐、融合、翻译或协同预测，从一种以上模态学习、关联或生成内容。
- **为什么重要:** 多模态能力取决于模态如何交互，而不只是能接受多种输入类型；每个表示边界都可能发生故障。
- **实际使用:** 记录支持的输入和输出组合，分别及联合评估每种模态，测试缺失或冲突的输入，并随模型跟踪预处理版本。
- **常见混淆:** 一条含独立图像模型和文本模型的 pipeline 在系统层面是多模态的，但不一定是一个联合训练的 multimodal model。
- **学习课程:** [MIO Any-to-Any Streaming](../phases/12-multimodal-ai/16-mio-any-to-any-streaming/)
- **相关术语:** Modality, Vision-Language Model (VLM), Multimodal Fusion, Transformer
- **来源:** [Flamingo: a Visual Language Model for Few-Shot Learning](https://arxiv.org/abs/2204.14198); [Multimodal Machine Learning: A Survey and Taxonomy](https://arxiv.org/abs/1705.09406)

### Multi Round-Trip Request (MRTR)
- **分类:** Agent 与工具
- **别名:** MRTR
- **实际含义:** 一种 MCP 请求模式：操作返回 `resultType: input_required` 以及一个或多个 `inputRequests`，然后客户端携带 `inputResponses` 和原样返回的 `requestState` 重试原来的方法。
- **为什么重要:** 它让无状态的 server 无需开启由 server 发起的 JSON-RPC 交换，也无需存储协议会话状态，就能请求用户、模型或 root 的输入。
- **实际使用:** 从 `tools/call` 返回一个输入请求，在 host 中收集经过授权的响应，然后用新的 JSON-RPC id 重试同一个工具调用。
- **常见混淆:** `requestState` 是不可信的往返数据。在把它用于授权或业务决策之前，要做完整性保护，不要把它当作 server 端的会话标识符。
- **学习课程:** [MCP Roots and Elicitation](../phases/13-tools-and-protocols/12-mcp-roots-and-elicitation/)
- **相关术语:** Stateless MCP, MCP (Model Context Protocol), Human-in-the-Loop (HITL), Tool Contract
- **来源:** [MCP Multi Round-Trip Requests](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)

## N

### Naive Bayes
- **分类:** 模型与推理
- **实际含义:** 朴素贝叶斯是应用贝叶斯定理并带有一个简化假设的分类算法：在给定类别的条件下，每个特征相互独立。要对一封邮件分类，它把垃圾邮件的先验概率乘以每个词出现在垃圾邮件中的概率，对非垃圾邮件做同样的计算，然后选取较大的结果。
- **为什么重要:** 它通过计数一遍就能训练好，需要的数据很少，是文本分类的强基线。独立性假设对语言来说并不成立，但预测出的类别往往是对的。
- **实际使用:** 用计数估计 `P(class)` 和 `P(word | class)`，并使用 Laplace 平滑，使没见过的词不会得到零概率。把对数概率相加而不是连乘，以避免下溢。预测的标签比概率更值得信任，概率往往过于自信。
- **常见混淆:** 朴素贝叶斯与贝叶斯定理：贝叶斯定理是更新概率的通用规则，朴素贝叶斯是建立在它之上的一种分类器。朴素贝叶斯与逻辑回归：两者都是文本的线性分类器，但朴素贝叶斯对每个类别下特征如何生成建模，逻辑回归则直接学习边界。
- **名称由来:** 给定类别时特征相互独立的假设之所以被称为"朴素"，是因为它几乎从不成立。
- **学习课程:** [Naive Bayes](../phases/02-ml-fundamentals/14-naive-bayes/)
- **相关术语:** Bayes' Theorem, Logistic Regression, Sentiment Analysis, TF-IDF, Calibration

### Named Entity Recognition (NER)
- **分类:** 模型与推理
- **别名:** NER
- **实际含义:** 命名实体识别（NER）是在文本中找出名称并为每个名称标注类型（如人名、组织、地点或日期）的任务。在 "Ada Lovelace was born in London" 中，NER 模型把 "Ada Lovelace" 标为人名，把 "London" 标为地点。它通常通过给每个 token 打标签来解决。
- **为什么重要:** 它把自由文本变成结构化字段，是搜索索引、个人数据脱敏、构建知识图谱和文档路由的第一步。
- **实际使用:** 把每个 token 标为 B（实体开头）、I（实体内部）或 O（实体之外），并附上类型："New York City" 变成 `B-GPE I-GPE I-GPE`。在已标注文本上训练序列模型，并用整个实体片段而非单个 token 上的精确率、召回率和 F1 来评分。
- **常见混淆:** 命名实体识别与实体链接：NER 找出片段及其类型，实体链接则判断该片段指向现实世界中的哪个条目，例如是哪一个 "Paris"。在新闻上训练的 NER 模型往往会漏掉药物名或基因名之类的领域术语。
- **学习课程:** [Named Entity Recognition](../phases/05-nlp-foundations-to-advanced/06-named-entity-recognition/)
- **相关术语:** Tokenization, Precision & Recall, Structured Output

### NaN (Not a Number)
- **分类:** 数学与训练
- **常见说法:** 数值计算失败的信号。
- **实际含义:** 一种表示未定义或不可表示数值结果的浮点值。在训练中，NaN 可能来自无效运算、溢出、不稳定的 normalization、过大的更新，或更早出现的受损值。
- **实际使用:** 找到第一个非有限 tensor，检查其输入，并在该运算附近添加断言或异常检测。
- **相关术语:** Mixed Precision, Learning Rate, Gradient

### Normalization
- **分类:** 数学与训练
- **常见说法:** 将数据缩放到标准范围。
- **实际含义:** 一类变换，使用已定义的统计量来缩放或重新居中输入、activation 或 feature。Batch normalization 和 layer normalization 使用不同的轴，并且在训练和 inference 中行为不同。
- **常见混淆:** Normalization 可以改善优化稳定性，但它并不总是允许使用更大的 learning rate，也不会改善每种架构。
- **相关术语:** Tensor, Activation Function, Mixed Precision

### Nucleus Sampling (Top-p)
- **分类:** 模型与推理
- **别名:** Top-p sampling
- **实际含义:** 一种 decoding 方法，从累计概率达到所选阈值的最小 next-token 候选集合中采样。
- **为什么重要:** 候选集合大小会随分布而变化：不确定性分散时保留更多选项，概率集中时保留更少选项。
- **实际使用:** 在保持 temperature 和 stop 设置不变的情况下评估该阈值，并为每项结果记录完整的 decoding 配置。
- **常见混淆:** Top-p 是概率质量阈值，而 top-k 始终保留固定最大数量的候选项。
- **相关术语:** Top-k Sampling, Temperature, Decoding Strategy, Softmax
- **来源:** [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751)

## O

### Observability
- **分类:** AI-native 开发
- **实际含义:** 通过记录的输入、输出、状态转换、工具调用、耗时、成本、错误和评估信号来理解 AI 系统行为的能力。
- **为什么重要:** AI 故障往往跨越模型、检索、工具和编排。要定位发生故障的边界，就需要能相互关联的证据。
- **实际使用:** 在检索、模型调用、工具执行、审批和最终评分中记录同一个 trace ID，同时实施脱敏和访问控制。
- **常见混淆:** Logging 用于收集事件；Observability 则让事件具备足够的结构和关联性，从而回答运维问题。
- **学习课程:** [Agent Observability Platforms](../phases/14-agent-engineering/24-agent-observability-platforms/)
- **相关术语:** Trace, Evaluation (Eval), Agent State, Time to First Token (TTFT)

### Optimizer
- **分类:** 数学与训练
- **常见说法:** 用于更新权重的算法。
- **实际含义:** 优化器是训练时更新模型权重的算法。它接收损失的梯度并转换成参数更新，决定每个权重移动多远、朝哪个方向。随机梯度下降、带动量的 SGD、Adam 和 AdamW 是深度学习中最常用的优化器。
- **为什么重要:** 同样的模型和数据，取决于优化器及其学习率，可能收敛得快、慢，或根本不收敛。不同选择在内存、稳定性和调参方面的表现各异。
- **实际使用:** 朴素 SGD 应用 `w = w - lr * gradient`。动量加入过去梯度的滑动平均，Adam 还会用每个权重梯度平方的滑动平均缩放该权重的步长。常见的起始学习率是 Adam 约 0.001，SGD 为 0.01 到 0.1。优化器要搭配学习率调度。
- **常见混淆:** 优化器与损失函数：损失函数衡量模型错得多厉害，优化器决定如何改变权重来降低它。优化器与 backpropagation：优化器消费梯度，backpropagation 计算梯度。在机器学习里，优化器一词并不指系统清理工具。
- **学习课程:** [Optimizers](../phases/03-deep-learning-core/06-optimizers/); [Optimization](../phases/01-math-foundations/08-optimization/)
- **相关术语:** Adam (Optimizer), AdamW, Stochastic Gradient Descent (SGD), Gradient Descent, Gradient, Learning Rate

### Orchestration
- **分类:** Agent 与工具
- **实际含义:** 编排是协调许多独立的步骤或服务，使它们按正确的顺序朝同一个结果运行。在 AI 系统中，它是模型之外的控制逻辑：安排模型调用和工具调用的顺序、分支、委派给其他 agent、重试失败、暂停等待审批，并判断工作何时完成。
- **为什么重要:** 可靠的 agent 行为依赖模型之外明确的工作流决策，尤其当任务存在依赖关系或会带来重要副作用时。
- **实际使用:** 把稳定的步骤编码为工作流或状态机，只把有边界的决策暴露给模型，并在对外写入之前持久化状态转移。Agent 框架中反复出现四种模式：supervisor 与 worker、swarm 或点对点、层级式，以及辩论。先从一个 agent 开始，不够用时再增加拓扑。
- **常见混淆:** 编排与自动化：自动化在没有人的情况下运行单个任务，编排把许多自动化任务协调成一个流程。编排与 choreography：编排器集中指挥每个步骤，而 choreography 中每个服务对事件做出反应，没有中央指挥者。编排并不等同于自主性或多 agent 系统；单个 agent 也可以通过确定性的工作流来编排。
- **学习课程:** [Orchestration Patterns](../phases/14-agent-engineering/28-orchestration-patterns/)
- **相关术语:** Agent Harness, Planning, Delegation, Durable Execution, Swarm
- **来源:** [Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)

### Outpainting
- **分类:** 多模态系统
- **实际含义:** Outpainting 是用与现有画面相匹配的生成内容，把图像扩展到其原始边界之外。你放大画布，生成模型填充新增的区域，使场景自然延续，例如把方形肖像变成宽幅风景。原始像素保持不变。
- **为什么重要:** 它无需裁剪或重拍就能改变图像的宽高比或取景，这是设计和视频工作中的日常任务。
- **实际使用:** 把原图放在更大的画布上，构建只覆盖新增空白区域的蒙版，然后用带整个场景描述的 prompt 运行支持 inpainting 的扩散模型。把蒙版边缘羽化几个像素，让接缝不显露。
- **常见混淆:** Outpainting 与 inpainting：inpainting 重新生成图像内部被蒙版覆盖的区域，outpainting 在图像外部生成。从技术上说，outpainting 是在放大的画布上做 inpainting，蒙版覆盖新的边缘，两者用同一个模型处理。
- **学习课程:** [Inpainting, Outpainting, and Image Editing](../phases/08-generative-ai/09-inpainting-outpainting-editing/)
- **相关术语:** Diffusion Model, Latent Space, VAE (Variational Autoencoder)

### Overfitting
- **分类:** 数学与训练
- **常见说法:** 模型记住了训练数据。
- **实际含义:** 一种泛化差距：模型在训练数据上的表现明显优于在有代表性的未见数据上的表现。记忆训练样本可能是成因之一，但可观测到的症状是泛化不佳。
- **实际使用:** 对比训练集与留出集指标，检查子群体失效，并测试数据质量、正则化、早停或模型容量等改动。
- **相关术语:** Underfitting, Dropout, Weight Decay, Eval Set

## P

### Paged KV Cache
- **分类:** 基础设施与服务
- **实际含义:** 一种 KV cache 内存管理器：它把注意力状态存入固定大小的块，并将逻辑序列位置映射到物理块，无需为每条序列分配一段连续内存。
- **为什么重要:** 可变的序列长度会导致内存碎片和不可预测的增长，因此基于块的分配可提高可用内存，并支持灵活共享。
- **实际使用:** 根据工作负载测量选择块大小，跟踪分配和驱逐，在请求之间隔离状态，并在内存压力下测试取消和前缀共享。
- **常见混淆:** Paged KV cache 管理运行时的注意力状态内存；它不会把模型参数移到磁盘，也不会扩展模型训练时的上下文长度上限。
- **学习课程:** [vLLM Serving Internals](../phases/17-infrastructure-and-production/04-vllm-serving-internals/)
- **相关术语:** KV Cache, Prefix Caching, Context Window, Model Serving
- **来源:** [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)

### Parameter
- **分类:** 模型与推理
- **常见说法:** 用来描述模型大小的数值。
- **实际含义:** 训练过程中学习得到的值，通常是 weight、bias、embedding 元素或归一化参数。参数数量是衡量模型容量的一种指标，但不直接决定质量、内存占用或服务成本。
- **常见混淆:** 每个参数的内存占用取决于数值格式、量化元数据、分片、optimizer 状态、激活值和运行时开销。
- **相关术语:** Weight, MoE (Mixture of Experts), Quantization

### Pass@k
- **分类:** 评估与安全
- **实际含义:** 在一组任务中，至少有一个 k 次采样候选通过既定正确性测试的任务所占比例。
- **为什么重要:** 对于代码生成等可由自动验证器检查每个候选的任务，它衡量多次采样尝试的价值。
- **实际使用:** 在固定配置下独立生成候选，对每个候选运行相同的隔离测试，并报告 k 值以及采样和估计器细节。
- **常见混淆:** Pass@k 不是单次尝试的准确率；更高的分数可能反映更大的尝试预算，而不是更好的首个答案。
- **相关术语:** Coding Agent, Regression Test, Eval Set, Test Oracle
- **来源:** [Evaluating Large Language Models Trained on Code](https://arxiv.org/abs/2107.03374)

### Patch
- **分类:** AI-native 开发
- **实际含义:** 对一个或多个文件变更的可审查表示，通常以相对于已知基线版本的新增和删除来表达。
- **为什么重要:** Patch 为人和 agent 提供一个聚焦的产物，可在不接受整个工作目录的情况下检查、测试、应用或拒绝它。
- **实际使用:** 要求 coding agent 返回统一 diff，然后确认它只触及允许的文件，并能干净地应用到预期 commit。
- **常见混淆:** Patch 记录的是文件变更，不包含发布这些变更所需的推理、测试证据或审批。
- **学习课程:** [Workbench for Real Repositories](../phases/14-agent-engineering/41-workbench-for-real-repos/)
- **相关术语:** Coding Agent, Worktree, Scope Contract, Regression Test

### Patch Embedding
- **分类:** 多模态系统
- **实际含义:** 一种学习得到的投影，它将图像 patch 转换为固定宽度的向量，作为 transformer 输入序列中的一个元素。
- **为什么重要:** 它在空间图像网格与序列模型之间建立接口；patch 大小决定 token 数量和保留的局部细节。
- **实际使用:** 记录 patch 和图像尺寸，显式处理填充或缩放，加入位置信息，并衡量分辨率变化对准确率和 token 成本的影响。
- **常见混淆:** Patch embedding 是一个 patch 的向量表示，不是语义目标检测器，也不能保证 patch 边界与视觉实体相吻合。
- **学习课程:** [Vision Transformer Patch Tokens](../phases/12-multimodal-ai/01-vision-transformer-patch-tokens/)
- **相关术语:** Vision Transformer (ViT), Image Token, Embedding, Token
- **来源:** [An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929)

### Perplexity
- **分类:** 模型与推理
- **常见说法:** 语言模型对一个数据集有多惊讶。
- **实际含义:** Perplexity 衡量语言模型对一段文本感到多"意外"。它是每个 token 平均负对数似然的指数，所以 perplexity 为 20，表示模型的不确定程度，就像每一步都在 20 个 token 中均匀选择一样。越低越好。在日常英语里，perplexity 的意思是困惑。
- **为什么重要:** 它是检验语言模型是否学到留出文本统计规律的标准内在指标。训练期间验证集 perplexity 下降，意味着模型对没见过的文本分配了更高的概率。
- **实际使用:** 对留出语料中每个 token 的负对数概率求和，除以 token 数，再取指数。平均每个 token 2.0 nats，得到 `exp(2.0)`，约 7.4。Perplexity 为 1 表示每个 token 都被确定无疑地预测出来，而在词表上均匀猜测的模型，其 perplexity 等于词表大小。
- **常见混淆:** Perplexity 与交叉熵：交叉熵是平均负对数似然，perplexity 是该数值以对应底数取指数。不同 tokenizer 或评估设置之间的 perplexity 不可比较，它也不直接衡量事实性或实用性。
- **学习课程:** [Perplexity and Calibration](../phases/19-capstone-projects/73-perplexity-calibration/); [Information Theory](../phases/01-math-foundations/09-information-theory/)
- **相关术语:** Cross-Entropy, Token, Evaluation (Eval), Calibration

### Pipeline Parallelism
- **分类:** 基础设施与服务
- **实际含义:** 将模型中连续的一组层划分到多个设备上，再让 microbatch 或请求像流水线一样穿过这些阶段。
- **为什么重要:** 它让模型能够超出单个设备的内存容量，但阶段不均衡、流水线气泡、激活值传输和故障协调都会影响实际性能。
- **实际使用:** 平衡各阶段成本，选择 microbatch 调度，测量空闲时间和互连流量，并为模型和 checkpoint 分区元数据维护版本。
- **常见混淆:** Pipeline parallelism 按深度划分层；tensor parallelism 则在单层内划分张量运算。
- **学习课程:** [Scaling and Distributed Training](../phases/10-llms-from-scratch/05-scaling-distributed/)
- **相关术语:** Tensor Parallelism, Expert Parallelism, Batch Size, Model Serving
- **来源:** [GPipe](https://arxiv.org/abs/1811.06965)

### Planning
- **分类:** Agent 与工具
- **实际含义:** 构建、选择或修订一组行动及其依赖关系，以便从当前状态达到某个目标。
- **为什么重要:** 显式计划会在 agent 执行昂贵或不可逆操作之前，让假设和顺序变得可见。
- **实际使用:** 先要求给出简短且考虑依赖的计划，再根据可用工具和权限验证；当观察结果推翻某项假设时，重新规划。
- **常见混淆:** 生成的计划只是提案，并不能证明步骤可行、充分或安全。
- **相关术语:** Agent State, ReAct, Orchestration, Verification Gate
- **来源:** [LLM+P](https://arxiv.org/abs/2304.11477)

### Postmortem
- **分类:** 可靠性与运维
- **实际含义:** 一份可长期留存的事故记录，说明影响、发现、响应、促成条件、恢复过程和有责任人的后续行动；它不以归咎替代分析。
- **为什么重要:** 已解决的故障仍是有价值的证据。记录系统条件和决策，能将单次事件转化为改进，从而减少复发并缩短响应时间。
- **实际使用:** 从 trace 和日志构建时间线，区分触发事件与促成条件，分配带日期的行动，并审查每项行动是否改变了相关控制措施。
- **常见混淆:** Postmortem 不是会议纪要，也不是寻找某个人的错误；它应产出可测试的系统改进。
- **相关术语:** Incident Response, Regression Test, Audit Log, Observability
- **来源:** [Google SRE: Postmortem Culture](https://sre.google/sre-book/postmortem-culture/)

### Precision & Recall
- **分类:** 评估与安全
- **常见说法:** 分类或检索质量的两个指标。
- **实际含义:** 精确率和召回率是衡量分类器或搜索系统的两个指标。精确率问的是它标出的条目有多少是对的；召回率问的是真正相关的条目它找到了多少。如果模型把 100 封邮件标为垃圾邮件，其中 80 封确实是，精确率就是 80%。如果实际共有 200 封垃圾邮件，召回率就是 40%。
- **为什么重要:** 准确率会掩盖稀有类别上的失败。一个从不标记任何欺诈的模型可以有 99% 的准确率，召回率却为零，所以这两个数字要一起报告。
- **实际使用:** 精确率是 `TP / (TP + FP)`，召回率是 `TP / (TP + FN)`。F1 是它们的调和平均：精确率 0.8、召回率 0.4 时约为 0.53。对一个固定的打分模型调整决策阈值时，提高召回率通常会降低精确率，反之亦然。更好的模型可以同时改善两者。
- **常见混淆:** 精确率与准确率：准确率统计所有预测正确的情形，精确率只看被预测为正的条目。对精确率与召回率而言，合适的阈值取决于各类错误的代价和目标类别的占比，召回率也叫灵敏度。
- **学习课程:** [Model Evaluation](../phases/02-ml-fundamentals/09-model-evaluation/); [RAG Evaluation: Precision and Recall](../phases/19-capstone-projects/68-rag-eval-precision-recall/)
- **相关术语:** Eval Set, Recall@K, Semantic Search, Guardrails

### Prefill
- **分类:** 基础设施与服务
- **别名:** Prefill Phase
- **实际含义:** 推理的初始阶段：处理所有输入 token，生成其表示以及后续自回归生成所需的注意力状态。
- **为什么重要:** prompt 形态、排队和 cache 复用会影响 prefill 成本；prefill 与 decode 对计算资源的竞争方式也不同，因此它会显著影响启动延迟和服务调度。
- **实际使用:** 记录 prompt token 数量和 prefill 延迟，将排队时间与执行时间分开，对比缓存与未缓存前缀，并在活跃 decode 流量旁测试长 prompt。
- **常见混淆:** Prefill 是运行时处理 prompt 的阶段，不是生成的第一个 token 本身。首个 token 只会在 prefill 和所有排队完成后出现。
- **学习课程:** [Disaggregated Prefill and Decode](../phases/17-infrastructure-and-production/17-disaggregated-prefill-decode/)
- **相关术语:** Decode Phase, KV Cache, Time to First Token (TTFT), Chunked Prefill
- **来源:** [Sarathi-Serve](https://www.usenix.org/system/files/osdi24-agrawal.pdf); [DistServe](https://arxiv.org/abs/2401.09670)

### Prefix Caching
- **分类:** 基础设施与服务
- **实际含义:** 跨请求复用由相同且符合条件的 token 前缀产生的 KV-cache 块，让服务运行时跳过重复的前缀计算。
- **为什么重要:** 共享的系统指令、模板或文档可能消耗大量 prefill 工作，但仅当 token 序列和 cache 可用条件一致时，复用才有帮助。
- **实际使用:** 将稳定 token 放在请求特定内容之前，在 cache 标识中包含模型和 tokenizer 版本，隔离租户敏感状态，监控命中率，并将驱逐视为正常现象。
- **常见混淆:** Prefix caching 会复用精确 token 前缀的运行时注意力状态。Prompt caching 是更广义的提供商或应用契约；semantic caching 则为足够相似的请求复用先前结果。
- **学习课程:** [Inference Optimization](../phases/10-llms-from-scratch/12-inference-optimization/)
- **相关术语:** Prompt Cache, Semantic Cache, KV Cache, Paged KV Cache
- **来源:** [SGLang](https://arxiv.org/abs/2312.07104)

### Progressive Disclosure
- **分类:** AI-native 开发
- **实际含义:** 先向人或模型提供最少但有用的上下文，再在任务或证据需要时逐步揭示更深层细节。
- **为什么重要:** 它在保留可按需取得的权威细节的同时，限制上下文噪声和成本。
- **实际使用:** 先给 coding agent 仓库规则和地图；只有在它识别出相关模块后，才加载完整实现文件。
- **常见混淆:** Progressive disclosure 是分阶段获取细节，不是刻意隐瞒做决策所必需的信息。
- **学习课程:** [Workbench for Real Repositories](../phases/14-agent-engineering/41-workbench-for-real-repos/)
- **相关术语:** Context Engineering, Repository Map, Token Budget, Handoff

### Prompt Cache
- **分类:** Prompt 与上下文
- **实际含义:** 对相同或符合条件的 prompt 前缀复用提供商侧或应用侧的计算，从而让重复推理避免部分预处理工作。
- **为什么重要:** 当满足提供商的 cache 契约时，稳定的指令和大量共享文档可以在重复调用中降低成本或提升速度。
- **实际使用:** 将稳定的政策文本放在请求特定内容之前，监控 cache-hit 元数据；因可用条件和存活期因提供商而异，应把未命中视为正常现象。
- **常见混淆:** Prompt cache 是提供商或应用的复用契约，内部可能采用 prefix caching。Prefix caching 专指复用符合条件的精确 token KV 状态；semantic caching 则为足够相似的请求复用先前结果。
- **学习课程:** [Prompt Caching](../phases/11-llm-engineering/15-prompt-caching/)
- **相关术语:** Semantic Cache, Prefix Caching, KV Cache, Time to First Token (TTFT)

### Prompt Engineering
- **分类:** Prompt 与上下文
- **常见说法:** 通过措辞让模型遵从任务指令。
- **实际含义:** Prompt engineering 是编写并测试发给语言模型的指令，使它可靠地完成任务的实践。Prompt 可以设定角色、陈述任务、给出示例、添加约束并固定输出格式。要求"恰好三条、每条一句话的要点"，比要求"写个摘要"得到的答案更好用。
- **为什么重要:** 模型会逐字遵循给它的文本，所以含糊的指令会产生不一致的输出。在转向检索或 fine-tuning 之前，清晰的 prompt 是改善结果最便宜的办法。
- **实际使用:** 把稳定的规则放进系统消息，把任务放进用户消息。写明受众、长度和格式，对格式敏感的任务加入两三个示例，并用一组固定输入检验每次修改，而不是只凭一条回复下判断。
- **常见混淆:** Prompt engineering 与 context engineering：prompt engineering 关注指令的措辞，context engineering 决定哪些证据、工具和状态进入上下文窗口。Prompt engineering 无法弥补缺失的证据、不安全的权限、糟糕的工具契约或缺失的评估。
- **学习课程:** [Prompt Engineering](../phases/11-llm-engineering/01-prompt-engineering/); [Few-Shot and Chain-of-Thought](../phases/11-llm-engineering/02-few-shot-cot/)
- **相关术语:** Context Engineering, Few-Shot, Zero-Shot, System Prompt, Structured Output

### Prompt Injection
- **分类:** 评估与安全
- **常见说法:** 将模型引向错误方向的对抗性指令。
- **实际含义:** 一种攻击或失效模式：不可信内容影响模型，使其无视预期指令、暴露数据、滥用工具，或在用户目标之外采取行动。该内容可以直接来自用户，也可间接来自检索页面、文件、消息或工具输出。
- **为什么重要:** 模型通过同一个语言通道处理指令和数据，因此仅靠输入过滤无法可靠地区分每条恶意指令与合法内容。
- **实际使用:** 将外部内容视为不可信内容，使其与带有权威性的指令隔离，最小化工具权限，对重要写入要求审批，并验证输出和行动。
- **常见混淆:** Prompt injection 与 SQL injection 在技术机制上并不相同；更强的 system prompt 也不是完整防线。
- **学习课程:** [Prompt Injection Defense](../phases/14-agent-engineering/27-prompt-injection-defense/)
- **来源:** [OWASP prompt injection guidance](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- **相关术语:** Least Privilege, Sandbox, Approval Gate, Tool Contract

### Prompt Sensitivity
- **分类:** Prompt 与上下文
- **实际含义:** 当 prompt 的措辞、顺序、格式或示例发生变化，但任务意图保持不变时，模型输出或测得性能随之产生的差异。
- **为什么重要:** 只在一种方便的表述下成功的系统，对真实用户可能并不可靠，也可能在评估中造成误导。
- **实际使用:** 创建语义等价的 prompt 变体，按案例测量方差，并将这些变体保留在回归测试中，而不是围绕一个 eval set 优化单个 prompt。
- **常见混淆:** Sensitivity 并不总是 prompt 的缺陷；它可能暴露歧义、模型鲁棒性不足、decoding 不稳定或评分规则不充分。
- **相关术语:** Prompt Engineering, Eval Set, Regression Test, Few-Shot
- **来源:** [ProSA](https://aclanthology.org/2024.findings-emnlp.108/)

### Provenance Attestation
- **分类:** 安全与治理
- **实际含义:** 经认证、机器可读的元数据，将某个产物与关于其如何、何处、何时以及由哪些输入生成的声明绑定起来。
- **为什么重要:** 它让自动化政策和 reviewer 能验证供应链声明，而非信任一份未签名的构建说明。
- **实际使用:** 在构建系统中生成 attestation，将它绑定到产物摘要，用受控身份签名，并在发布前验证。
- **常见混淆:** 签名可识别证明者并保护完整性；它不能证明 attestation 中每项声明都为真。
- **相关术语:** Data Provenance, Reproducible Build, Audit Log, Verification Gate
- **来源:** [SLSA Software Attestations](https://slsa.dev/spec/v1.2/attestation-model)

### Purpose Limitation
- **分类:** 安全与治理
- **实际含义:** 对个人数据而言，只能为明确、具体的目的收集和使用数据；除非新的用途具备适当的相容或获授权依据。
- **为什么重要:** 在一个工作流中可接受的数据，若被悄然复用于模型训练、评估、个性化或无关分析，可能带来隐私和治理风险。
- **实际使用:** 为每个数据集记录用途，在访问前检查新流水线是否符合该用途，隔离不相容的使用，并在用途变化时要求有文档记录的决策。
- **常见混淆:** Purpose limitation 约束的是数据为何被使用；data minimization 约束的是该用途实际需要多少数据。
- **相关术语:** Data Minimization, Data Classification, AI Risk Assessment, Audit Log
- **来源:** [General Data Protection Regulation, Article 5(1)(b)](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

## Q

### QLoRA
- **分类:** 数学与训练
- **常见说法:** 使用量化基座模型的 LoRA。
- **实际含义:** 一种参数高效微调方法：将预训练基座模型以低比特量化表示冻结，仅在需要处以更高精度计算训练 LoRA adapter。
- **为什么重要:** 它能减少适配大模型所需的内存，但节省幅度和质量取决于模型、rank、optimizer、序列长度、硬件和具体实现。
- **常见混淆:** QLoRA 不保证特定的内存占用，也不保证与全量微调之间存在固定的质量差距。
- **学习课程:** [Fine-Tuning and LoRA](../phases/11-llm-engineering/08-fine-tuning-lora/)
- **来源:** [QLoRA paper](https://arxiv.org/abs/2305.14314)
- **相关术语:** LoRA (Low-Rank Adaptation), Quantization, Fine-tuning

### Quantization
- **分类:** 模型与推理
- **常见说法:** 用更少的 bit 存储或计算模型数值。
- **实际含义:** 量化是用更少的位数存储模型的数字，例如用 8 位或 4 位整数代替 16 位或 32 位浮点数。它能缩小模型，还可能加速，代价是精度略有损失。一个 700 亿参数的模型，每个权重 16 位时约需 140 GB，4 位时约需 35 GB。
- **为什么重要:** 内存通常决定一个模型能否放进某块 GPU 或笔记本。量化是在小型硬件上运行大模型的主要手段。
- **实际使用:** 用缩放系数和偏移量把每段浮点值范围映射到一个小的整数网格，然后存储整数。训练后量化转换已训练完的模型，可能用到少量校准数据；量化感知训练则在训练期间模拟舍入。要比较量化前后的任务质量，而不只是文件大小。
- **常见混淆:** 量化、剪枝与蒸馏：量化降低每个数字的精度，剪枝移除权重，蒸馏训练一个更小的模型。从一种名义位宽量化到另一种，并不保证端到端内存或速度按同样比例变化，因为元数据、kernel、缓存和硬件支持也有影响。在信号处理中，量化指把连续信号舍入到离散电平，思路相同。
- **学习课程:** [Quantization](../phases/10-llms-from-scratch/11-quantization/); [Production Quantization](../phases/17-infrastructure-and-production/09-production-quantization/)
- **相关术语:** QLoRA, Mixed Precision, Parameter, Knowledge Distillation

## R

### RAG (Retrieval-Augmented Generation)
- **分类:** 检索与生成
- **常见说法:** 模型基于检索到的知识回答。
- **实际含义:** RAG 即检索增强生成：系统查找与问题相关的文档，把最好的段落放进 prompt，让语言模型据此回答。它让模型获得训练数据中从未出现过的最新或私有信息，而无需重新训练。模式是：查询、检索、增强、生成。
- **为什么重要:** RAG 可以让最新或私有的证据可用，而不必把它们编码进模型权重，回答还可以引用所用的段落。检索和 grounding 仍须分别评估，因为好的回答既需要正确的段落，也需要忠实地使用它们。
- **实际使用:** 把文档切成 chunk，为每个 chunk 做 embedding 并存储向量。对每个问题，embed 查询，取回最接近的 chunk，可选地重排序，再把它们放进 prompt，并加上只依据该上下文回答的指令。检索可以使用词法、向量、结构化或混合方法。
- **常见混淆:** RAG 与 fine-tuning：RAG 改变模型在回答时能读到什么，通过重新索引文档来更新；fine-tuning 改变权重，适合调整行为、风格和格式。RAG 能减少幻觉，但不能消除；模型仍可能忽略或误读检索到的文本。
- **名称由来:** Retrieval 负责找到证据，augmentation 将选定证据加入上下文，generation 则产出响应。
- **学习课程:** [Retrieval-Augmented Generation](../phases/11-llm-engineering/06-rag/); [Advanced RAG](../phases/11-llm-engineering/07-advanced-rag/)
- **相关术语:** Grounding, Hybrid Retrieval, Reranker, Hallucination, Chunking, Semantic Search
- **来源:** [Retrieval-Augmented Generation paper](https://arxiv.org/abs/2005.11401)

### Random Forest
- **分类:** 模型与推理
- **实际含义:** 随机森林是把许多决策树的预测组合起来的模型。每棵树在行的随机样本（有放回抽取）上训练，并且在每次划分时只考虑随机选取的特征子集。森林对分类用多数投票、对回归用平均来预测。
- **为什么重要:** 单棵树很容易过拟合。对许多不同的树取平均，能抵消它们各自的大部分误差，所以随机森林在表格数据上很准确，几乎不需要调参。
- **实际使用:** 训练几百棵树，每棵在各自的 bootstrap 样本上训练。对分类问题，常见的默认做法是每次划分时考虑特征数的平方根个特征。一棵树没见过的那些行可提供内置的验证估计，称为 out-of-bag 分数。
- **常见混淆:** 随机森林与梯度提升：森林各自独立地训练树并取平均，提升则一棵接一棵地训练树，每棵都纠正之前各棵的错误。随机森林与决策树：随机森林比单棵决策树更难解释，但稳定得多。
- **学习课程:** [Decision Trees and Random Forests](../phases/02-ml-fundamentals/04-decision-trees/); [Ensemble Methods](../phases/02-ml-fundamentals/11-ensemble-methods/)
- **相关术语:** Decision Tree, Overfitting, Bias-Variance Tradeoff, Feature

### Rate Limit
- **分类:** AI-native 开发
- **实际含义:** 一项策略：在规定的时间或容量窗口内，对请求数、token 数、并发工作量或其他资源设置上限。
- **为什么重要:** 它能保护 provider 和你自己的系统免受过载、失控支出及不公平资源使用的影响。
- **实际使用:** 按租户实施 token 和并发限制，读取 provider 的重试元数据，并以可预测的方式将超额工作排队或拒绝。
- **常见混淆:** Rate limit 控制允许的使用量；backpressure 则把下游容量约束向系统上游传递。
- **相关术语:** Backpressure, Retry with Backoff, Circuit Breaker

### ReAct
- **分类:** Agent 与工具
- **实际含义:** 一种 agent 模式：在决定下一步前，交替进行任务推理、具体行动，以及接收环境返回的观察结果。
- **为什么重要:** 环境反馈能纠正假设，并为后续决策提供依据，无需迫使模型仅靠内部生成完成整个任务。
- **实际使用:** 提供一小组类型明确的工具，返回简洁的观察结果，限制循环次数，并验证最终产物，而不是保存私有推理轨迹。
- **常见混淆:** ReAct 是一种 prompting 和控制模式，不保证自主性、正确性或安全的工具使用。
- **相关术语:** Agent, Function Calling, Planning, Grounding
- **来源:** [ReAct](https://arxiv.org/abs/2210.03629)

### Readiness Probe
- **分类:** 可靠性与运维
- **实际含义:** 一项诊断，用来告知流量路由层某个服务实例当前是否能够接收请求。
- **为什么重要:** 进程仍存活时，模型可能尚未加载、依赖可能不可用，或预热尚未完成；过早导入流量会带来本可避免的失败。
- **实际使用:** 检查服务所需的最小依赖，在启动和排空流量期间让 readiness 失败，保持探针轻量，并且不要只因 readiness 为 false 就重启进程。
- **常见混淆:** Readiness 决定是否可接收流量；liveness 决定进程是否应被重启，两者都不能证明每个模型响应都正确。
- **学习课程:** [Production LLM Application](../phases/11-llm-engineering/13-production-app/)
- **相关术语:** Autoscaling, Model Serving, Availability, Graceful Degradation
- **来源:** [Kubernetes Liveness, Readiness, and Startup Probes](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/)

### Recall@K
- **分类:** 检索与生成
- **实际含义:** 对单个查询，Recall@K 为 `|relevant items intersecting the top k| / |relevant items|`。数据集得分则按声明的规则聚合各查询的该数值。
- **为什么重要:** 它衡量检索阶段是否为下游生成或 reranking 提供了足够多的相关候选。
- **实际使用:** 定义相关性标注、k 值、聚合方法以及没有已标注相关项查询的处理策略，再检查没有召回证据的查询。
- **常见混淆:** 高 Recall@K 不代表首个结果足够好、排序合理，或最终答案有 grounding。没有相关项的查询需要明确采用排除或赋值策略，因为分母为零。
- **相关术语:** Precision & Recall, Eval Set, Reranker, Approximate Nearest Neighbor (ANN)
- **来源:** [BEIR](https://openreview.net/forum?id=wCu6T5xFjeJ)

### Reciprocal Rank Fusion (RRF)
- **分类:** 检索与生成
- **实际含义:** 一种排序融合方法：对每个条目在各个结果列表中的随名次下降的贡献求和，从而组合多个结果列表。
- **为什么重要:** 它能合并词法、dense 或多查询排序，而无需假设各自的原始分数使用同一尺度。
- **实际使用:** 检索彼此独立的候选列表，按稳定的文档标识去重，应用一个有版本管理的融合常数，并相对每个单独 retriever 进行评估。
- **常见混淆:** RRF 融合的是排名，不是 embedding 或相关性分数；它无法找回所有输入中都未出现的条目。
- **相关术语:** Hybrid Retrieval, BM25, Dense Retrieval, Reranker
- **来源:** [Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods](https://dl.acm.org/doi/10.1145/1571941.1572114)

### Red Teaming
- **分类:** 安全与治理
- **实际含义:** 一种结构化对抗测试过程：经授权的测试人员依据已记录的目标、威胁假设、案例和证据来寻找失败。
- **为什么重要:** 常规质量测试很少会探索系统在操纵、滥用、目标冲突或蓄意绕过控制时的行为。
- **实际使用:** 从威胁模型推导攻击，在隔离环境中执行，记录可复现案例，按层修复，并将已确认的失败转化为回归评估。
- **常见混淆:** 一组 jailbreak prompt 不是完整的 red-team 项目，red teaming 也无法证明不存在未知失败。
- **相关术语:** Threat Model, Guardrails, Prompt Injection, Eval Set
- **来源:** [Red Teaming Language Models with Language Models](https://arxiv.org/abs/2202.03286)

### Regression Test
- **分类:** AI-native 开发
- **实际含义:** 一项可重复执行的检查，用于保护已知正确的行为，尤其是在代码、prompt、模型、检索或工具发生变化之后。
- **为什么重要:** AI 系统的改动可能提升平均质量，却悄然重新引入先前已修复的故障。
- **实际使用:** 将一次已修复的 prompt-injection 事故变成永久评估案例，在下次部署前必须通过。
- **常见混淆:** Regression test 保护特定的预期行为；广泛 benchmark 估计的是更宽任务分布上的表现。
- **学习课程:** [Eval-Driven Agent Development](../phases/14-agent-engineering/30-eval-driven-agent-development/)
- **相关术语:** Eval Set, Verification Gate, Patch, Evaluation (Eval)

### Regularization
- **分类:** 数学与训练
- **实际含义:** 正则化是通过抑制模型拟合训练数据中的噪声，使模型泛化得更好的任何技术。常见形式有：对较大的权重加惩罚（L1 或 L2）、训练时随机丢弃单元（dropout）、提前停止训练。需要它的信号是：模型在训练数据上得分 99%，在测试数据上只有 60%。
- **为什么重要:** 容量足够大的模型可以把训练集背下来。正则化缩小训练表现与测试表现之间的差距。
- **实际使用:** L2 正则化把 `lambda * sum(w^2)` 加到损失上，把每个权重拉向零；L1 加上 `lambda * sum(|w|)`，把部分权重推到恰好为零。在验证集上调节强度。使用 Adam 时，改用 AdamW，它把 weight decay 与梯度更新分开应用。
- **常见混淆:** 正则化与归一化：归一化重新缩放输入或激活值以稳定训练，正则化限制模型复杂度以减少过拟合；batch normalization 恰好带有轻微的正则化效果，所以两者常被混淆。正则化不是免费的：过强会导致欠拟合，即模型被约束得太紧，连训练数据都拟合不好。
- **学习课程:** [Regularization](../phases/03-deep-learning-core/07-regularization/)
- **相关术语:** Overfitting, Underfitting, Dropout, Weight Decay, Normalization, Bias-Variance Tradeoff

### ReLU
- **分类:** 数学与训练
- **别名:** Rectified Linear Unit
- **常见说法:** 一个简单的 activation function。
- **实际含义:** ReLU（rectified linear unit）是定义为 `f(x) = max(0, x)` 的激活函数。它让正值原样通过，把负值变成零，所以 `relu(3) = 3`，`relu(-2) = 0`。它计算便宜，对正输入的梯度恰好为 1，从而避免梯度在深层网络中缩小。
- **为什么重要:** 用 ReLU 取代 sigmoid 和 tanh，是让深层网络变得可训练的改变之一。Sigmoid 的梯度最大为 0.25，经过多层就会消失，而 ReLU 的梯度可以全强度通过。
- **实际使用:** 当 `x > 0` 时导数为 1，否则为 0。输入始终为负的单元输出零、梯度为零，永远无法恢复，这就是 dead ReLU 问题。Leaky ReLU 给负输入一个很小的斜率，GELU 是大多数 transformer 使用的平滑变体。
- **常见混淆:** ReLU 与 sigmoid：sigmoid 把任意输入压缩到 0 到 1 的范围，适合概率输出；ReLU 上界无限，适合隐藏层。ReLU 在恰好为 0 处不可微，框架在那里取导数为 0。
- **学习课程:** [Activation Functions](../phases/03-deep-learning-core/04-activation-functions/)
- **相关术语:** Activation Function, Gradient, CNN (Convolutional Neural Network), Backpropagation

### Repository Instructions
- **分类:** AI-native 开发
- **实际含义:** 受版本控制的指引，说明 coding agent 应如何理解仓库组织、适用哪些命令和约定、需遵守哪些边界，以及如何验证工作。
- **为什么重要:** 它把反复传递的隐性知识变成随代码流转的本地上下文，并可以针对不同子项目有所区别。
- **实际使用:** 在仓库根目录保留 `AGENTS.md`，为子目录添加更细粒度的文件，并写明构建、测试、生成文件、安全和贡献方面的准确规则。
- **常见混淆:** Repository instructions 是对源代码和人工文档的补充；它们不会覆盖用户当前请求，也不保证 agent 会正确遵循。
- **相关术语:** Repository Map, Scope Contract, Coding Agent, Progressive Disclosure
- **来源:** [AGENTS.md specification](https://agents.md/)

### Repository Map
- **分类:** AI-native 开发
- **实际含义:** 对仓库重要目录、所有权边界、入口点、构建命令、测试、生成文件和本地指引的紧凑且持续维护的说明。
- **为什么重要:** 它帮助 coding agent 在加载大文件或编辑错误子系统之前，先找到正确的证据。
- **实际使用:** 从目录树和 manifest 生成索引，再用模块边界和验证命令的权威说明加以补充。
- **常见混淆:** 原始文件树只展示名称；repository map 解释哪些路径重要，以及它们与任务的关系。
- **学习课程:** [Repository Memory and State](../phases/14-agent-engineering/34-repo-memory-and-state/)
- **相关术语:** Coding Agent, Progressive Disclosure, Scope Contract, Context Engineering

### Reproducible Build
- **分类:** AI-native 开发
- **实际含义:** 一种构建：其声明的源码、环境和指令可被独立复现，并产出逐 bit 相同的指定产物。
- **为什么重要:** 它让产物能够在原始机器或 agent 之外被验证，并暴露隐藏的构建输入。
- **实际使用:** 固定 toolchain 和依赖，消除时间戳与不稳定排序，记录环境，然后比较独立重建产物的摘要。
- **常见混淆:** 一次构建连续成功两次只说明其具有可重复性的证据；可复现性要求满足声明的独立条件且输出完全相同。
- **相关术语:** Repository Instructions, Verification Gate, Provenance Attestation, Software Bill of Materials (SBOM)
- **来源:** [Reproducible Builds definition](https://reproducible-builds.org/docs/definition/)

### Reranker
- **分类:** 检索与生成
- **实际含义:** 一种第二阶段模型或评分函数，利用查询与每个候选之间更丰富的比较，对小规模候选集重新排序。
- **为什么重要:** 快速的第一阶段检索最大化候选覆盖面，而 reranking 能改善哪些证据进入受限的上下文窗口。
- **实际使用:** 用混合检索召回 50 个候选，以 cross-encoder 对每组查询—文档对评分，并向 generation 提供前 5 个有依据的 chunk。
- **常见混淆:** Reranker 不会搜索整个语料库；它只重排检索阶段已经找到的候选。
- **相关术语:** Hybrid Retrieval, Semantic Search, RAG (Retrieval-Augmented Generation)

### ResNet
- **分类:** 模型与推理
- **别名:** Residual Network
- **实际含义:** ResNet（残差网络）是由把输入加回输出的块构成的卷积神经网络：`y = F(x) + x`。这种跳跃连接给梯度提供了穿过网络的直接路径，使训练超过 100 层的网络成为可能。ResNet-18 和 ResNet-50 是常用的规模。
- **为什么重要:** 在 ResNet 之前，层数增加到某个深度之后，准确率反而更差。残差连接消除了这一限制，同样的思路现在出现在每个 transformer block 中。
- **实际使用:** 每个块计算一个很小的修正量 `F(x)` 并加到 `x` 上。如果某一层不需要，它可以把 `F(x)` 推向零，让输入原样通过。训练视觉模型时，先用预训练的 ResNet 当骨干网络并 fine-tune，再考虑从头训练。
- **常见混淆:** ResNet 与普通 CNN：普通 CNN 让数据直接穿过每一层，ResNet 则在每个块周围加了恒等捷径。残差连接是机制；ResNet 是提出它的图像模型家族。
- **名称由来:** 每个块学习的是残差，即期望输出与输入之间的差，而不是整个映射。
- **学习课程:** [CNNs: LeNet to ResNet](../phases/04-computer-vision/03-cnns-lenet-to-resnet/)
- **相关术语:** CNN (Convolutional Neural Network), Gradient, Transfer Learning, Vision Transformer (ViT)
- **来源:** [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385)

### Retry Budget
- **分类:** 可靠性与运维
- **实际含义:** 对重试流量设置的上限，通常相对于原始请求或在一个时间窗口内表达，用以防止重试无限消耗容量。
- **为什么重要:** 当依赖变慢或失败时，无限制重试恰好会在系统余量最少的时候放大负载。
- **实际使用:** 将重试与首次尝试分别计数，按服务和租户设上限，遵守 deadline，使用带 jitter 的 backoff，并停止重试非瞬态或非幂等操作。
- **常见混淆:** Retry budget 限制额外尝试次数；error budget 衡量 SLO 允许的用户可见不可靠性。
- **相关术语:** Retry with Backoff, Error Budget, Rate Limit, Admission Control
- **来源:** [Google SRE: Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)

### Retry with Backoff
- **分类:** AI-native 开发
- **实际含义:** 在逐步延长的延迟后重试失败的瞬态操作，通常使用随机 jitter，并设定严格的重试上限。
- **为什么重要:** 立即发起同步重试会加剧故障、消耗 rate limit，并导致副作用重复发生。
- **实际使用:** 对 provider 超时采用有上限的指数延迟重试，遵从服务端重试建议，并为任何写入复用 idempotency key。
- **常见混淆:** 不应重试永久性的校验或权限错误；没有防重复策略时，也不应重试非幂等操作。
- **相关术语:** Idempotency, Rate Limit, Circuit Breaker, Backpressure

### Reviewer Agent
- **分类:** AI-native 开发
- **实际含义:** 被指派按明确标准检查另一位 agent 的产物或决策，并返回发现或结论的 agent。
- **为什么重要:** 角色分离能发现遗漏，但前提是 reviewer 获得独立证据和具体的评判标准。
- **实际使用:** 一个 agent 产出 patch 后，将 diff、scope contract、仓库规则和测试输出交给独立 reviewer，再要求其给出逐行发现。
- **常见混淆:** 第二次模型调用并不会自动独立或正确。共享上下文、模型偏差和模糊标准都可能复现同样的错误。
- **学习课程:** [Reviewer Agent](../phases/14-agent-engineering/39-reviewer-agent/)
- **相关术语:** Coding Agent, Verification Gate, Scope Contract, LLM-as-a-Judge

### RLHF (Reinforcement Learning from Human Feedback)
- **分类:** 数学与训练
- **常见说法:** 用人类偏好训练模型。
- **实际含义:** 一类流水线：利用人类反馈学习 reward 或偏好信号，再针对该信号优化模型 policy。具体实现不同，不一定都使用相同的 reinforcement-learning 算法。
- **常见混淆:** RLHF 优化的是从收集到的反馈中学习到的代理目标；它不保证与每位用户或各种情境实现广泛 alignment。
- **学习课程:** [Reinforcement Learning from Human Feedback](../phases/10-llms-from-scratch/07-rlhf/)
- **来源:** [InstructGPT paper](https://arxiv.org/abs/2203.02155)
- **相关术语:** DPO (Direct Preference Optimization), SFT (Supervised Fine-Tuning), Alignment

### Rollback
- **分类:** 可靠性与运维
- **实际含义:** 回滚是在发布出问题后，把系统恢复到上一个已知良好的版本。在软件和 AI 部署中，这意味着当新的代码、模型、prompt 或配置未通过运维、质量或安全检查时，换回之前的版本。如果金丝雀发布在 5% 的流量上就出现错误，应当在影响其余 95% 之前触发回滚。
- **为什么重要:** Agent 和模型的变更即使通过了部署前评估，仍可能在生产环境失败，所以必须在上线前设计好恢复方案。从没演练过的回滚只是计划，不是能力。
- **实际使用:** 保留带版本的制品和配置，定义回滚触发条件（例如错误率或评估分数阈值），演练命令及其对数据的影响，并在恢复后验证服务健康。在 Kubernetes 上，`kubectl rollout undo` 可让 Deployment 回到上一个修订版。对 agent 来说，要在每个动作执行之前为它准备好回滚方案。
- **常见混淆:** 回滚与 roll forward：回滚返回旧版本，roll forward 则在有问题的发布之上推出新的修复。回滚与 checkpoint：checkpoint 是保存的状态，回滚是回到该状态的动作。代码回滚不会自动撤销数据库迁移、外部副作用、缓存的输出，或由有问题的发布写入的数据。
- **学习课程:** [Checkpoints and Rollback](../phases/15-autonomous-systems/16-checkpoints-rollback/)
- **相关术语:** Canary Release, Checkpoint, Regression Test, Durable Execution, Compensating Action
- **来源:** [Kubernetes Deployments: Rolling Back](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment)

### ROUGE
- **分类:** 评估与安全
- **常见说法:** 常用于摘要的参考文本重叠指标。
- **实际含义:** 一类指标，使用 n-gram 重叠或最长公共子序列等单位，将生成文本与参考文本进行比较。
- **常见混淆:** 表面重叠可能遗漏语义等价内容，也可能奖励照抄措辞，却无法证明事实质量。
- **相关术语:** Evaluation (Eval), Precision & Recall, LLM-as-a-Judge

## S

### Sandbox
- **分类:** Agent 与工具
- **实际含义:** 一种隔离的执行环境，限制 agent 访问文件、进程、网络目标、凭证和宿主机资源。
- **为什么重要:** 生成的代码和工具调用可能出错或带有恶意。隔离可限制其影响范围，也让可随时丢弃的验证成为可能。
- **实际使用:** 在临时容器中运行测试：基础镜像只读、工作区具有受限写入权限、不放生产密钥，并明确配置网络允许列表。
- **常见混淆:** Sandbox 能降低影响，却不能证明其中的代码正确或无害。
- **学习课程:** [Production Agent Runtimes](../phases/14-agent-engineering/29-production-runtimes/)
- **相关术语:** Least Privilege, Approval Gate, Coding Agent, Guardrails

### Saturation
- **分类:** 可靠性与运维
- **实际含义:** 受限资源或服务的容量被耗尽的程度，也包括无法及时开始执行的排队工作。
- **为什么重要:** 即使利用率看起来可以接受，内存、加速器槽位、队列深度或下游配额也可能已经限制有效吞吐量。
- **实际使用:** 找出每项关键资源，度量正在执行和等待执行的工作，将饱和度与尾延迟和错误关联起来，并在队列进入不稳定增长状态前告警。
- **常见混淆:** Saturation 不是一个通用百分比。瓶颈资源及其排队行为取决于工作负载和架构。
- **相关术语:** Observability, Autoscaling, Backpressure, Tail Latency
- **来源:** [Google SRE: Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/)

### Scope Contract
- **分类:** AI-native 开发
- **实际含义:** 一份具体约定，定义任务目标、允许和禁止触及的范围、预期产物、验证要求及停止条件。
- **为什么重要:** 它能避免 agent 把一个小修复扩大成难以审查的重构，也能防止在没有证据时宣称完成。
- **实际使用:** 明确只有 parser 模块及其测试可以修改，公共 API 必须保持兼容，且指定的测试套件必须通过。
- **常见混淆:** 任务描述说明你想要什么；scope contract 还会定义边界和证明要求。
- **学习课程:** [Scope Contracts](../phases/14-agent-engineering/36-scope-contracts/)
- **相关术语:** Coding Agent, Patch, Verification Gate, Handoff

### Self-Attention
- **分类:** 模型与推理
- **常见说法:** token 决定哪些其他 token 更重要。
- **实际含义:** 一种注意力机制，其中 query、key 和 value 都来自同一序列表示。经缩放的相似度分数会被归一化后用于组合 value，并受因果、填充、局部或其他 mask 约束。
- **为什么重要:** 它能构建与上下文相关的 token 表示，但允许的注意力模式取决于具体架构。
- **常见混淆:** 并非每个 token 都能始终注意到其他所有 token。因果模型和稀疏模型会有意限制连接。
- **学习课程:** [Self-Attention from Scratch](../phases/07-transformers-deep-dive/02-self-attention-from-scratch/)
- **相关术语:** Attention, Transformer, Context Window

### Semantic Cache
- **分类:** AI-native 开发
- **实际含义:** 当新请求在选定表示和阈值下被判定为足够相似时，复用先前结果的缓存。
- **为什么重要:** 它可以为重复意图降低延迟和成本，但错误匹配可能返回过时或不适合当前用户的输出。
- **实际使用:** 按归一化意图缓存低风险 FAQ 答案，在 key 中包含租户和政策版本；对于个性化或时效性请求则绕过缓存。
- **常见混淆:** 语义相似不代表两个请求有相同的正确答案。Semantic cache 复用先前结果；prefix caching 复用精确 token 的 KV 状态；prompt caching 则遵循提供商或应用的适用规则。
- **相关术语:** Prompt Cache, Embedding, Cost per Successful Task, Grounding

### Semantic Search
- **分类:** 检索与生成
- **常见说法:** 按含义而非精确字词搜索。
- **实际含义:** 语义搜索按含义而不是精确的关键词匹配来查找结果。它把查询和每份文档转换成 embedding，然后返回向量与查询向量最接近的文档。搜索"how do I reset my password"可以匹配标题为"Recovering account access"的页面，尽管两者没有共同的词。
- **为什么重要:** 它能检索同义改写和概念相关文本，但精确标识符和罕见字符串仍可能需要词法搜索。
- **实际使用:** 把文档 embed 一次并存入向量索引。查询时，用同一个模型 embed 查询，按余弦相似度做最近邻搜索，返回排名靠前的结果。加入 reranker 以提高精确率，并在真实查询上测量 recall@k。
- **常见混淆:** 语义搜索与关键词搜索：BM25 等关键词搜索匹配词本身，擅长名称、代码和罕见术语；语义搜索匹配含义；混合检索则两者都运行并合并结果。语义搜索按相似度排序，并不检查结果是否正确。
- **学习课程:** [Embeddings](../phases/11-llm-engineering/04-embeddings/); [Information Retrieval and Search](../phases/05-nlp-foundations-to-advanced/14-information-retrieval-search/)
- **相关术语:** Embedding, Hybrid Retrieval, Vector Database, Reranker, BM25, Dense Retrieval

### Semantic Segmentation
- **分类:** 模型与推理
- **实际含义:** 语义分割是为图像中每个像素分配一个类别标签的计算机视觉任务。输出既不是整张图的一个标签，也不是每个物体周围的一个框，而是与图像同样大小的掩码，每个像素都被标为道路、汽车、天空等。
- **为什么重要:** 它给出精确的形状和边界，这是自动驾驶、医学影像和卫星测绘所需要的。
- **实际使用:** 使用 U-Net 之类的 encoder-decoder 网络，为每个像素输出每个类别一个分数，并用逐像素交叉熵或 Dice 损失训练。用每个类别的交并比衡量，再平均成 mean IoU。要留意小类别和稀有类别，像素平均可能会掩盖它们。
- **常见混淆:** 语义分割与实例分割：语义分割给每个像素标一个类别，所以并排的两辆车会变成一个 "car" 区域，实例分割则把车 1 与车 2 分开。Panoptic 分割把语义分割与对汽车、行人等可数物体的实例标签结合起来。
- **学习课程:** [Semantic Segmentation with U-Net](../phases/04-computer-vision/07-semantic-segmentation-unet/)
- **相关术语:** U-Net, CNN (Convolutional Neural Network), Cross-Entropy, Visual Grounding

### Sentiment Analysis
- **分类:** 模型与推理
- **实际含义:** 情感分析是判断一段文本表达的是正面、负面还是中性观点的任务。分类器读取一条评论、帖子或支持工单，输出一个标签或分数。"The battery lasts all day" 是正面的，"it stopped working after a week" 是负面的。
- **为什么重要:** 它把大量反馈变成可计数的东西，也是文本分类的标准入门练习，因为标签简单，而困难案例很有启发。
- **实际使用:** 经典做法分两步：用词袋或 TF-IDF 把文本变成特征，然后拟合朴素贝叶斯或逻辑回归之类的线性分类器。Fine-tune 过的 transformer 和用 prompt 驱动的语言模型在困难案例上更准确。要专门测试否定（如 "not good"）和讽刺。
- **常见混淆:** 情感分析与情绪检测：情感是极性，即正面或负面，情绪检测则划分愤怒或喜悦之类的类别。情感分析给出的单一整体标签会掩盖复杂的观点；基于方面的情感分析会分别给提到的每个特性打分。
- **学习课程:** [Sentiment Analysis](../phases/05-nlp-foundations-to-advanced/05-sentiment-analysis/)
- **相关术语:** Naive Bayes, Logistic Regression, TF-IDF, Precision & Recall

### Separation of Duties
- **分类:** 安全与治理
- **实际含义:** 将相互冲突的职责或权限分配给独立角色，使单一主体无法在没有另一项授权决策的情况下完成高风险操作。
- **为什么重要:** 被攻陷的账号或出错的 agent 不应能对同一项重要变更提议、审批、执行并掩盖痕迹。
- **实际使用:** 将产物创建与发布审批分离，使用不同身份，在审计日志中保留两项决策，并定义事后审查的紧急访问机制。
- **常见混淆:** 职责分离针对的是冲突权限，不只是把工作分给多个共用相同凭证的人或 agent。
- **相关术语:** Approval Gate, Reviewer Agent, Audit Log, Least Privilege
- **来源:** [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)

### Service Level Indicator (SLI)
- **分类:** 可靠性与运维
- **实际含义:** 在明确、与用户相关的边界上度量服务行为的量化指标，例如成功请求占比或低于某个阈值的延迟比例。
- **为什么重要:** 只有明确观测行为、适格事件和测量位置，可靠性讨论才能落到可执行的层面。
- **实际使用:** 定义分子、分母、排除项、数据来源和聚合窗口，再验证该指标确实跟踪用户实际经历的结果。
- **常见混淆:** SLI 是度量本身；SLO 是在指定周期内施加于该度量的目标。
- **相关术语:** Service Level Objective (SLO), Availability, Tail Latency, Observability
- **来源:** [Google SRE: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)

### Service Level Objective (SLO)
- **分类:** 可靠性与运维
- **实际含义:** 针对服务级别指标，在规定的总体范围和测量窗口内设定的目标区间或阈值。
- **为什么重要:** 它将预期的用户结果转化为监控、容量、发布风险和事故决策的运行边界。
- **实际使用:** 选择用户真正关心的指标，根据产品需求而非当前表现设定目标，定义窗口和排除项，并附上 error budget 策略。
- **常见混淆:** SLO 是内部可靠性目标。具有合同效力的服务级别协议可能包含补救措施，也可能使用不同定义。
- **学习课程:** [Inference Metrics and Goodput](../phases/17-infrastructure-and-production/08-inference-metrics-goodput/)
- **相关术语:** Service Level Indicator (SLI), Error Budget, Availability, Goodput
- **来源:** [Google SRE: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)

### SFT (Supervised Fine-Tuning)
- **分类:** 数学与训练
- **常见说法:** 用示例输入和期望输出训练模型。
- **实际含义:** SFT 即监督微调：用成对的输入和期望输出训练预训练模型，使它学会产生被演示的行为。这是把基座语言模型变成助手的常见第一阶段。Stanford Alpaca 用 52,000 条指令与回复对完成了这一步。
- **为什么重要:** 基座模型只会续写文本。SFT 是教它回答问题、遵循指令或拒绝请求的步骤。它主要改变行为而非知识，因为事实是在预训练期间学到的。
- **实际使用:** 用标记 system、user 和 assistant 轮次的 chat template 格式化每个示例，然后运行与预训练相同的 next-token 训练循环。只在 assistant 的 token 上计算损失，让模型学会写回答，而不是预测用户消息。几万条高质量示例通常胜过上百万条噪声数据。
- **常见混淆:** SFT 与 RLHF、DPO：SFT 从正确答案的示范中学习，RLHF 和 DPO 从答案之间的偏好中学习，通常在 SFT 之后进行。SFT 与 instruction tuning：instruction tuning 是在指令与回复数据上做 SFT。SFT 可以适配聊天之外的许多行为，示例质量决定了哪些行为会被强化。
- **学习课程:** [Instruction Tuning (SFT)](../phases/10-llms-from-scratch/06-instruction-tuning-sft/); [Instruction Tuning Capstone](../phases/19-capstone-projects/39-instruction-tuning-sft/)
- **相关术语:** Fine-tuning, DPO (Direct Preference Optimization), RLHF (Reinforcement Learning from Human Feedback), LoRA (Low-Rank Adaptation)

### Shadow Traffic
- **分类:** 可靠性与运维
- **实际含义:** 将线上请求流量的一份副本发送给候选系统进行观察，同时候选系统的响应不进入主要用户响应路径。由于复制的请求仍会执行，其副作用必须隔离。
- **为什么重要:** 它让候选系统接触真实的输入形态和负载，同时限制对用户的影响，从而暴露合成测试未能发现的故障。
- **实际使用:** 删除或 token 化敏感字段，将工具和依赖指向 sandbox 或无操作目标，在能力边界阻止写入，保留请求关联，并避免 shadow 负载与用户流量竞争。
- **常见混淆:** 候选响应不进入主路径，并不意味着执行没有副作用。Canary release 的不同在于，它会让候选系统为受控比例的真实用户提供服务。
- **学习课程:** [Shadow, Canary, and Progressive Delivery](../phases/17-infrastructure-and-production/20-shadow-canary-progressive/)
- **相关术语:** Canary Release, Evaluation (Eval), Trace, Model Serving
- **来源:** [Istio Traffic Mirroring](https://istio.io/latest/docs/tasks/traffic-management/mirroring/)

### Shared Embedding Space
- **分类:** 多模态系统
- **实际含义:** 一种公共向量空间，不同模态的表示可以在其中使用同一个相似度函数进行比较。
- **为什么重要:** 它支持跨模态检索和匹配，例如根据文本查找图像，而无需让两个对象共享原始表示。
- **实际使用:** 有意识地训练配对样本和非配对负样本，在目标函数要求时归一化向量，评估两个检索方向，并检查子群体和语言表现。
- **常见混淆:** 共享向量维度并不会自动产生共享语义空间。训练目标和数据必须建立跨模态可比性。
- **学习课程:** [CLIP Contrastive Pretraining](../phases/12-multimodal-ai/02-clip-contrastive-pretraining/)
- **相关术语:** Embedding, Cosine Similarity, Modality Alignment, Semantic Search
- **来源:** [Learning Transferable Visual Models From Natural Language Supervision](https://proceedings.mlr.press/v139/radford21a.html)

### Singular Value Decomposition (SVD)
- **分类:** 数学与训练
- **别名:** SVD
- **实际含义:** 奇异值分解（SVD）把任意矩阵 A 分解成三个矩阵，`A = U Σ V^T`。U 和 V 的列是标准正交的，Σ 是对角矩阵，其非负奇异值按从大到小排序。只保留最大的几个奇异值，就得到 A 的最佳低秩近似，这正是 PCA 和数据压缩背后的思想。
- **为什么重要:** 不论形状如何，每个矩阵都有 SVD。它能揭示矩阵的秩、压缩数据、去除噪声，并解决最小二乘问题。LoRA 的低秩更新依赖同样的思想。
- **实际使用:** 从几何上看，矩阵先用 `V^T` 旋转或反射输入，再按各非负奇异值缩放每根轴，然后用 U 再次旋转或反射。要压缩的话，保留最大的 k 个奇异值及其向量：这样一个 m×n 矩阵只需要 `k * (m + n + 1)` 个数，而不是 `m * n` 个。
- **常见混淆:** SVD 与特征分解：特征分解只适用于方阵，SVD 对任意矩阵都可用；A 的奇异值是 `A^T A` 特征值的平方根。SVD 与 PCA：PCA 通常是对均值中心化后的数据运行 SVD 来计算的。
- **学习课程:** [Singular Value Decomposition](../phases/01-math-foundations/11-singular-value-decomposition/); [Dimensionality Reduction](../phases/01-math-foundations/10-dimensionality-reduction/)
- **相关术语:** Eigenvalue, Matrix Transformation, LoRA (Low-Rank Adaptation), Latent Space

### Skill Bundle
- **分类:** Agent 与工具
- **实际含义:** 完整的、可安装的 skill 目录，包括 `SKILL.md` 以及工作流所需的每一个参考资料、脚本、资源、fixture 或配套文件。
- **为什么重要:** 只复制入口文件，可能留下看似有效的指令，却指向缺失的资源，或丢掉工作流所依赖的确定性代码。
- **实际使用:** 把整个目录树作为一个单元安装，记录哈希和来源修订版，验证安装后的副本，并在替换已有 bundle 之前显示冲突。
- **常见混淆:** `SKILL.md` 是入口，不一定是整个制品。
- **学习课程:** [Skill Evals, Packaging, and Portability](../phases/13-tools-and-protocols/27-skill-evals-packaging-and-portability/)
- **相关术语:** Agent Skill, Skill Catalog, Reproducible Build, Provenance Attestation
- **来源:** [Agent Skills specification](https://agentskills.io/specification)

### Skill Catalog
- **分类:** Agent 与工具
- **实际含义:** 对模型可见的、由合格 skill 构成的精简清单，通常包含名称、描述和内部来源标识等路由元数据，而不是每个 skill 的正文。
- **为什么重要:** 目录让 agent 无需把每个已安装的包都加载进工作上下文，就能发现相关的流程。
- **实际使用:** 先验证包，应用明确的重名策略，测量序列化后目录的预算，并为被缩短、省略或被遮蔽的条目保留诊断信息。
- **常见混淆:** 目录条目意味着该 skill 可被发现，并不意味着其正文已激活，也不意味着它的工具已获授权。
- **学习课程:** [Skill Discovery and Progressive Disclosure](../phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure/)
- **相关术语:** Skill Discovery, Skill Invocation, Progressive Disclosure, Token Budget
- **来源:** [Agent Skills specification](https://agentskills.io/specification)

### Skill Discovery
- **分类:** Agent 与工具
- **实际含义:** 一条运行时流水线：搜索配置的根目录，识别候选 skill 目录，验证其包契约，附加作用域和来源信息，解决冲突，并发布合格的目录条目。
- **为什么重要:** 确定性的发现机制，让缺失、格式错误、被遮蔽和不安全的包在模型路由开始之前就可以被诊断。
- **实际使用:** 声明搜索作用域和重名行为，决定如何处理符号链接，拒绝越出范围的资源引用，并记录每个候选被接受或拒绝的原因。
- **常见混淆:** Skill discovery 不是对名为 `SKILL.md` 的文件做不受限制的递归搜索；安装位置和优先级属于运行时策略。
- **学习课程:** [Skill Discovery and Progressive Disclosure](../phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure/)
- **相关术语:** Skill Catalog, Skill Bundle, Progressive Disclosure, Trust Boundary
- **来源:** [Agent Skills client implementation guide](https://agentskills.io/client-implementation/adding-skills-support)

### Skill Invocation
- **分类:** Agent 与工具
- **实际含义:** 由运行时居间处理的过程：合格的人、模型、应用或其他 skill 选择一个 skill，并使其指令进入工作上下文。
- **为什么重要:** 用户显式访问、模型隐式路由、激活、参数绑定、工具权限和执行是各自独立的决策，各有不同的失败方式。
- **实际使用:** 定义行为者策略，用正例和接近的反例评估描述，记录所选包的身份，并把特定 host 的调用字段放在经过测试的适配器中。
- **常见混淆:** 调用会激活指令，但不会自动执行命令，也不会绕过审批和沙箱策略。
- **学习课程:** [Skill Invocation and Routing](../phases/13-tools-and-protocols/25-skill-invocation-and-routing/)
- **相关术语:** Agent Skill, Skill Catalog, Approval Gate, Sandbox
- **来源:** [Evaluating Agent Skills](https://agentskills.io/skill-creation/evaluating-skills)

### Softmax
- **分类:** 数学与训练
- **常见说法:** 将 logits 转换为归一化正值的函数。
- **实际含义:** Softmax 是把一组原始分数（称为 logits）转换成总和为 1 的正数的函数，使它们可被读作概率分布。它对每个分数取指数再除以总和：`softmax(x_i) = exp(x_i) / sum(exp(x_j))`。分数 2、1、0 会变成约 0.67、0.24 和 0.09。
- **为什么重要:** 它是大多数分类器的最后一步，也是每个语言模型 next-token 预测的最后一步，还位于注意力内部，把相似度分数转换成权重。
- **实际使用:** 取指数前先减去最大的 logit 以避免溢出，或把框架的 log-softmax 与其交叉熵损失配合使用。把 logits 除以低于 1 的温度会让输出更尖锐，高于 1 则让输出更平坦。
- **常见混淆:** Softmax 与 sigmoid：sigmoid 把单个分数映射到 0 到 1 之间，适合是非题或多标签输出，softmax 让多个分数竞争同一个总和 1。Softmax 与 argmax：argmax 只返回最高分的下标，没有有用的梯度，softmax 为每个类别返回平滑的分数。Softmax 的输出总和为 1，但它们并不自动是关于真实世界正确性的校准概率。
- **名称由来:** 它是挑选最大值（argmax）的平滑、可微版本：最大的分数得到大部分权重，但不是全部。
- **学习课程:** [Activation Functions](../phases/03-deep-learning-core/04-activation-functions/); [Loss Functions](../phases/03-deep-learning-core/05-loss-functions/)
- **相关术语:** Logits, Temperature, Cross-Entropy, Attention, Activation Function

### Software Bill of Materials (SBOM)
- **分类:** 安全与治理
- **别名:** SBOM
- **实际含义:** 与某个产品或产物相关的软件组件及其关系的结构化清单，通常包含版本、供应商、许可证和标识符。
- **为什么重要:** 当软件发生变化或出现漏洞时，需要组件清单来评估受影响的依赖、许可证义务和供应链暴露面。
- **实际使用:** 在可信构建期间生成 SBOM，将其绑定到发布产物，在策略检查中验证，并在依赖或打包发生变化时更新。
- **常见混淆:** SBOM 是清单，并不能证明组件安全、许可证正确或实际存在，除非生成过程和来源可信。
- **相关术语:** Provenance Attestation, Reproducible Build, Data Provenance, Audit Log
- **来源:** [SPDX 3.0.1 specification](https://spdx.github.io/spdx-spec/v3.0/)

### Speculative Decoding
- **分类:** 模型与推理
- **实际含义:** 一种推理方法：成本更低的草稿过程先提出多个 token，目标模型再并行评分这些草稿位置。在精确采样变体中，接受和校正规则会保持目标模型的输出分布。
- **为什么重要:** 当草稿被接受时，它可以减少目标模型串行解码的工作量，无需改变目标模型已训练的权重。
- **实际使用:** 用真实 prompt 测量接受率和端到端延迟，计入草稿模型开销，并验证实现保持了预期的解码分布。
- **常见混淆:** Speculative decoding 不是普通的模型路由或未经验证的自动补全。精确变体通过接受和校正保留目标分布；近似变体可能为了速度牺牲该保证。
- **相关术语:** Autoregressive, KV Cache, Decoding Strategy, Tokens per Second (TPS)
- **来源:** [Fast Inference from Transformers via Speculative Decoding](https://proceedings.mlr.press/v202/leviathan23a.html)

### Stateless MCP
- **分类:** Agent 与工具
- **实际含义:** MCP 2026-07-28 的请求模型：每个请求都在 `params._meta` 中携带协议版本和客户端能力，结果带有明确的 `resultType`；没有任何协议状态以初始化握手、连接或 `Mcp-Session-Id` 为键。
- **为什么重要:** 任何 worker 都可以根据请求内容和授权上下文验证并处理请求，这避免了隐藏的连接亲和性，也让水平路由更容易推理。
- **实际使用:** 实现 `server/discover`，在每次调用时重建请求元数据，对照 JSON-RPC 请求体验证传输层 header，并在需要保持连续性时，把由 server 生成的应用句柄作为普通工具参数传递。
- **常见混淆:** Stateless MCP 移除的是协议会话，而不是应用状态、传输连接、流式响应、任务或显式句柄。
- **学习课程:** [MCP Fundamentals](../phases/13-tools-and-protocols/06-mcp-fundamentals/)
- **相关术语:** MCP (Model Context Protocol), Multi Round-Trip Request (MRTR), Tool Contract, Idempotency
- **来源:** [MCP 2026-07-28 key changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog); [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)

### Stemming
- **分类:** 数据与表示
- **实际含义:** 词干提取（stemming）是一个文本预处理步骤，用固定规则剥离后缀，把词削减成词根形式。"Running" 和 "runs" 都变成 "run"，所以搜索或分类器把它们当作同一个词。它速度快且不需要词典，但结果并不总是真实的词："organization" 可能变成 "organ"。
- **为什么重要:** 合并词的变体可以缩小词表，帮助关键词搜索和词袋模型匹配相关形式。对使用子词 tokenizer 的 transformer 模型来说，它的重要性较低。
- **实际使用:** 对文本做小写化和分词，然后在统计词项之前，对每个词应用 Porter stemmer 之类的词干提取器。对查询和文档使用同一个词干提取器。检查一部分输出样本，因为过于激进的规则会把不相关的词合并在一起。
- **常见混淆:** 词干提取与词形还原：词干提取按规则砍掉后缀，可能产生并非单词的结果；词形还原利用语法和词典返回真实的基本形式，所以 "better" 变成 "good"。词干提取更快，词形还原更准确。
- **学习课程:** [Text Processing: Tokenization, Stemming, Lemmatization](../phases/05-nlp-foundations-to-advanced/01-text-processing/)
- **相关术语:** Lemmatization, Tokenization, TF-IDF, BM25

### Stochastic Gradient Descent (SGD)
- **分类:** 数学与训练
- **别名:** SGD
- **实际含义:** 随机梯度下降（SGD）是一种优化算法，用损失在一个随机样本或一个小 minibatch 上的梯度，而不是整个数据集上的梯度，来更新模型参数。每一步噪声大但代价低，所以 SGD 每遍数据能做很多次快速更新，可扩展到对全批量梯度下降来说过大的数据集。
- **为什么重要:** 它是理解梯度噪声、动量、批大小缩放以及现代训练所用自适应优化器的基线。噪声既有代价也有用处：它能帮助权重逃离尖锐的极小值。
- **实际使用:** 更新是 `w = w - lr * g`，其中 `g` 是在 minibatch（通常 32 到 256 个样本）上平均的梯度。使用动量时，速度项 `v = momentum * v + g` 取代 `g`，使路径更平滑。记录批采样方式、学习率、所用的动量和调度，再在相同更新次数或 token 预算下比较验证集表现。
- **常见混淆:** 梯度下降与随机梯度下降：批量梯度下降每步在全部数据上计算精确梯度，SGD 使用随机样本。SGD 与 Adam：SGD 对每个权重使用同一个学习率，Adam 则为每个权重自适应调整步长。在当前实践中，SGD 通常指 minibatch SGD，其有效学习率也没有遵循某一条通用的批大小缩放规则。
- **名称由来:** Stochastic 意为随机：每个梯度都来自随机抽取的数据样本，所以它是对真实梯度的估计。
- **学习课程:** [Optimizers](../phases/03-deep-learning-core/06-optimizers/); [Optimization](../phases/01-math-foundations/08-optimization/)
- **相关术语:** Gradient Descent, Batch Size, Learning Rate, Optimizer, Adam (Optimizer)
- **来源:** [Optimization Methods for Large-Scale Machine Learning](https://arxiv.org/abs/1606.04838); [Accurate, Large Minibatch SGD](https://arxiv.org/abs/1706.02677)

### Stochastic Process
- **分类:** 数学与训练
- **实际含义:** 随机过程是以时间为索引的一组随机变量：一个每一步都带有随机性、不断演化的系统。随机游走是最简单的例子：从 0 出发，每次抛硬币决定上移还是下移 1。Markov 链（下一状态只取决于当前状态）是最常见的一类。
- **为什么重要:** 随机过程描述了机器学习的很大一部分。扩散模型的前向过程是一条加噪的 Markov 链，强化学习建立在 Markov 决策过程之上，逐 token 生成文本也是随机过程。
- **实际使用:** 经过 n 步后，公平随机游走的期望位置是 0，但与起点的典型距离约为 n 的平方根。对 Markov 链，把转移概率写成矩阵；其长期行为就是平稳分布，可以通过反复相乘或特征分解求得。
- **常见混淆:** 随机与确定性：确定性过程对相同的起点每次给出相同的输出，随机过程给出的是结果的分布。随机过程不等同于随机梯度下降，后者之所以称为"随机"，是因为每个梯度都来自随机样本。
- **学习课程:** [Stochastic Processes](../phases/01-math-foundations/22-stochastic-processes/)
- **相关术语:** Diffusion Model, Stochastic Gradient Descent (SGD), Autoregressive, Eigenvalue

### Stop Sequence
- **分类:** 模型与推理
- **实际含义:** 由应用指定的一段 token 或文本模式，当解码系统遇到它时，生成就会停止。
- **为什么重要:** Stop sequence 可以约束输出协议和多段生成，无需等待模型从语义上自行判断已经结束。
- **实际使用:** 选择无歧义的分隔符，测试 tokenization 和部分流式匹配，并且仍要实施输出长度和 schema 校验。
- **常见混淆:** Stop sequence 是机械性的解码条件，并不能证明答案完整，也不能证明 agent 目标已满足。
- **相关术语:** Decoding Strategy, Structured Output, Token, Termination Condition
- **来源:** [Transformers text-generation documentation](https://huggingface.co/docs/transformers/main/en/main_classes/text_generation)

### Streaming
- **分类:** 模型与推理
- **常见说法:** 输出生成时就展示出来。
- **实际含义:** 在完整结果就绪之前持续交付增量响应事件。根据 API 的不同，流可能包含 token 文本、结构化增量、工具调用参数、用量元数据或状态事件。
- **为什么重要:** 它能提升感知响应速度，但不会缩短模型生成完整答案所需的实际时间。
- **常见混淆:** 网络传输方式、事件形状和分块边界由提供商决定，不能保证与单词或 token 对齐。
- **学习课程:** [Production LLM Application](../phases/11-llm-engineering/13-production-app/)
- **相关术语:** Time to First Token (TTFT), Autoregressive, Observability

### Structured Output
- **分类:** Agent 与工具
- **实际含义:** 受机器可读 schema 约束或针对其验证的模型输出，使应用代码能够消费字段，而无需解析自由形式的散文。
- **为什么重要:** 它减少模型到软件边界的格式歧义，并支持字段级验证和重试。
- **实际使用:** 要求事故分诊结果包含允许的严重性枚举、证据数组和可为空的升级原因，然后拒绝所有未通过 schema 校验的响应。
- **常见混淆:** Schema 有效的输出仍可能包含错误值。结构不是事实验证。
- **学习课程:** [Structured Outputs](../phases/11-llm-engineering/03-structured-outputs/)
- **相关术语:** Function Calling, Tool Contract, Verification Gate

### Support Vector Machine (SVM)
- **分类:** 模型与推理
- **别名:** SVM
- **实际含义:** 支持向量机（SVM）是用尽可能宽的间隔把两个类别分开的分类模型。它寻找这样的边界：到每个类别最近点的距离（即间隔）尽可能大。这些最近的点就是支持向量，边界的位置只由它们决定。
- **为什么重要:** 支持向量机在特征很多的小型和中型数据集上表现良好，其优化有唯一的全局解，核技巧还能让它画出弯曲的边界。
- **实际使用:** 先缩放特征。选择核函数：类别大致可分时用线性核，边界弯曲时用 RBF 核。调节 C，它决定对违反间隔的惩罚力度：C 小时接受一些被错分的点以换取更宽的间隔，C 大时则更紧地拟合训练数据。
- **常见混淆:** SVM 与逻辑回归：两者都在类别之间画出边界，但逻辑回归输出概率并使用每个点，SVM 则最大化间隔，只依赖支持向量。移动一个不是支持向量的点，不会改变 SVM 的边界。
- **学习课程:** [Support Vector Machines](../phases/02-ml-fundamentals/05-support-vector-machines/)
- **相关术语:** Logistic Regression, Hyperparameter, Feature, Overfitting

### Swarm
- **分类:** Agent 与工具
- **常见说法:** 许多 agent 在没有固定控制器的情况下协作。
- **实际含义:** Swarm 是一组通过局部决策和消息协调、而非由单个中央控制器指挥的 agent，整体行为由它们的交互涌现出来。在 AI 工程中，swarm 通常指 LLM agent 之间直接移交任务的多 agent 系统。这个词用得比较宽泛，所以要检查实际的拓扑和停止规则。
- **为什么重要:** 去掉中央路由器可以减少跳数，并让许多相互独立的子问题并行运行。代价是确定性和可追溯性：没有单一控制点，就更难说清系统为什么那样做。
- **实际使用:** Agent 读取共享的事件总线或调用 handoff 工具，领取工作并写回结果。任务可拆成许多独立部分时使用 swarm；任务需要一份连贯计划时使用 supervisor。运行之前，先明确状态归属、移交次数上限和终止条件。
- **常见混淆:** Swarm 与 supervisor 模式：在 supervisor 模式中，一个路由 agent 分派每个任务，专家之间从不直接交谈；在 swarm 中，agent 直接移交。Swarm intelligence 是这个名字借用的、源自蚁群和鸟群的更早的概念。一群有名字的 agent 并不保证带来有用的专业分工或涌现的协调。
- **学习课程:** [Parallel, Swarm, and Networked Architectures](../phases/16-multi-agent-and-swarms/09-parallel-swarm-networks/); [Orchestration Patterns](../phases/14-agent-engineering/28-orchestration-patterns/)
- **相关术语:** Agent, Orchestration, Reviewer Agent, Handoff, Agent State, Termination Condition

### System Prompt
- **分类:** Prompt 与上下文
- **常见说法:** 由开发者控制的模型交互指令。
- **实际含义:** 由提供商定义、由应用提供的指令消息或配置，用于在该提供商的指令层级中建立行为和约束。
- **为什么重要:** System instructions 能引导行为，但不能保证始终保密，也不应视为安全边界。
- **常见混淆:** 优先级规则、消息角色、持久性和可见性因 API 而异。应查阅当前提供商的契约。
- **学习课程:** [Instructions as Executable Constraints](../phases/14-agent-engineering/33-instructions-as-executable-constraints/)
- **相关术语:** Prompt Engineering, Prompt Injection, Context Engineering, Guardrails

## T

### Tail Latency
- **分类:** 可靠性与运维
- **实际含义:** 请求中最慢那一部分所经历的延迟，通常会在明确的工作负载和时间窗口下用高分位数来概括。
- **为什么重要:** 平均值看起来可能很健康，但排队、资源争用、重试或请求成本的波动，会让相当一部分用户等待得久得多。
- **实际使用:** 按路由和工作负载报告多个分位数；按已记录的规则将超时保留为删失观测或失败观测；并跨依赖链路追踪慢请求。
- **常见混淆:** Tail latency 不是单个最慢请求；脱离分位数、总体人群和测量边界，它没有意义。
- **学习课程:** [Inference Metrics and Goodput](../phases/17-infrastructure-and-production/08-inference-metrics-goodput/)
- **相关术语:** Time to First Token (TTFT), Time per Output Token (TPOT), Saturation, Goodput
- **来源:** [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/)

### Temperature
- **分类:** 模型与推理
- **常见说法:** 控制创造力的设置。
- **实际含义:** 在形成概率分布前重新缩放 logits 的解码参数。较高的正值通常会让分布更平坦，较低的正值则会让分布更尖锐。
- **为什么重要:** Temperature 改变的是采样行为，而不是模型掌握的知识或事实准确性。
- **常见混淆:** 设置为零时通常会采用贪心解码，但具体行为和确定性取决于提供商、采样器、是否支持 seed，以及服务系统。
- **相关术语:** Softmax, Autoregressive, Token

### Tensor
- **分类:** 数据与表示
- **常见说法:** 用于数值计算的多维数组。
- **实际含义:** 张量是共享同一种数据类型的多维数字数组。单个数字的秩为 0，向量为秩 1，矩阵为秩 2，一批 32 张 224×224 像素的彩色图像则是形状为 `(32, 3, 224, 224)` 的秩 4 张量。深度学习框架把输入、权重和梯度都存储为张量。
- **为什么重要:** 神经网络中的每个运算都是张量运算，所以大多数 bug 表现为形状不匹配。读懂形状是弄清模型在做什么的最快办法。
- **实际使用:** 张量带有形状、数据类型和设备。形状 `(2, 3, 4)` 含有 2 x 3 x 4 = 24 个元素。广播从右侧对齐形状，所以把形状为 `(3,)` 的张量加到形状为 `(2, 3)` 的张量上，会作用到每一行。PyTorch 默认使用 channels-first 的图像布局，TensorFlow 默认使用 channels-last。
- **常见混淆:** 张量与矩阵：矩阵是张量的二维特例。张量与数组：NumPy 数组和框架张量保存同一类数据，但框架张量还可以放在 GPU 上并参与自动微分。
- **学习课程:** [Tensor Operations](../phases/01-math-foundations/12-tensor-operations/)
- **相关术语:** Autograd, Parameter, Mixed Precision, CUDA

### Tensor Parallelism
- **分类:** 基础设施与服务
- **实际含义:** 将模型层内部的 tensor 运算划分到多个设备上，并在层计算期间通过集合通信合并部分结果。
- **为什么重要:** 它让单层可以利用多个设备的内存和算力，但当互连或划分方式不合适时，频繁通信可能占据主要开销。
- **实际使用:** 让划分维度匹配模型形状，基准测试集合通信流量，将 ranks 部署在高速互连上，并将分片布局随 checkpoint 和服务配置一同记录。
- **常见混淆:** Tensor parallelism 在层内部拆分工作；pipeline parallelism 则将不同层组放到不同设备上。
- **学习课程:** [Scaling and Distributed Training](../phases/10-llms-from-scratch/05-scaling-distributed/)
- **相关术语:** Tensor, Pipeline Parallelism, Expert Parallelism, Parameter
- **来源:** [Megatron-LM](https://arxiv.org/abs/1909.08053)

### Termination Condition
- **分类:** Agent 与工具
- **实际含义:** 一条显式规则：当 agent 成功、失败、耗尽预算、到达安全边界或需要升级处理时，结束或暂停其运行。
- **为什么重要:** 没有 termination condition，agent 可能陷入循环、重复产生副作用、浪费预算，或在未完成目标时宣称已完成。
- **实际使用:** 在启动循环前定义成功证据、最大步数和成本、不可重试的错误，以及升级处理状态。
- **常见混淆:** Stop sequence 结束文本生成；termination condition 决定任务或工作流是否应停止。
- **相关术语:** Agent Harness, Token Budget, Verification Gate, Stop Sequence
- **来源:** [AutoGen](https://arxiv.org/abs/2308.08155)

### Test Oracle
- **分类:** AI-native 开发
- **实际含义:** 用于判断观测到的程序行为是否正确的机制、规范、参考实现、不变量或人工判断。
- **为什么重要:** 仅生成测试输入还不够；自动验证需要一个独立依据来判定每项结果。
- **实际使用:** 优先使用可执行的不变量、参考实现、schema 和确定性的预期输出，然后记录哪些部分仍需人工判断。
- **常见混淆:** 编写代码的模型，即使被要求判断自己的输出是否正确，也不应被视为独立的 oracle。
- **相关术语:** Regression Test, Verification Gate, Eval Set, Human-in-the-Loop (HITL)
- **来源:** [The Oracle Problem in Software Testing](https://www.computer.org/csdl/journal/ts/2015/05/06963470/13rRUx0geBw)

### Text Summarization
- **分类:** 模型与推理
- **实际含义:** 文本摘要是为文档生成保留其要点的较短版本的任务。抽取式摘要选出最重要的句子并原样复制。生成式摘要写出新的句子，这正是语言模型在被要求写摘要时所做的。
- **为什么重要:** 它是语言模型最常见的用途之一，并清楚地展示了流畅性与忠实性之间的取舍：生成式摘要读起来通顺，却可能陈述来源从未说过的内容。
- **实际使用:** 抽取式基线可以像 TextRank 那样，按句子与文档其余部分的相似度打分，保留得分最高的几句。生成式摘要则用 prompt 或 fine-tune 序列模型来实现。用 ROUGE 对照参考摘要打分，并另外对照来源逐条核对每个论断。
- **常见混淆:** 抽取式与生成式摘要：抽取式输出在措辞上始终忠实，但可能不连贯；生成式输出流畅，但可能出现幻觉。在文本摘要中，高 ROUGE 分数衡量的是与参考摘要的词重叠，而不是事实准确性。
- **学习课程:** [Text Summarization](../phases/05-nlp-foundations-to-advanced/12-text-summarization/)
- **相关术语:** ROUGE, Hallucination, Grounding, Context Compression

### TF-IDF
- **分类:** 检索与生成
- **别名:** Term frequency-inverse document frequency
- **实际含义:** TF-IDF（词频-逆文档频率）是为某个词对集合中某一份文档的重要性打分的方法。它把该词在文档中出现的频率，乘以一个因子，该因子对在许多文档中出现的词会变小。"the" 之类的常见词得分接近零，有区分度的词得分很高。
- **为什么重要:** 它无需训练就能把文本变成数值向量，至今仍是搜索、文档分类和关键词提取的强基线。标准的关键词排序函数 BM25 就是对它的改进。
- **实际使用:** `tf-idf = (词在文档中的次数 / 文档的词数) * log(N / df)`，其中 N 是文档数，df 是包含该词的文档数。一个词在 100 词的文档里出现 3 次，并出现在 1,000 篇文档中的 10 篇里，得分是 `0.03 * ln(100)`，约 0.14。
- **常见混淆:** TF-IDF 与 embedding：TF-IDF 向量是稀疏的，每个词表词对应一个维度，只匹配完全相同的词；embedding 是稠密的并能捕捉含义，所以能匹配同义词。TF-IDF 与词袋：词袋使用原始计数，TF-IDF 按稀有程度对它们重新加权。
- **学习课程:** [Bag of Words, TF-IDF, and Text Representation](../phases/05-nlp-foundations-to-advanced/02-bag-of-words-tfidf/)
- **相关术语:** BM25, Embedding, Semantic Search, Hybrid Retrieval, Stemming

### Threat Model
- **分类:** 安全与治理
- **实际含义:** 一份文档化说明，涵盖受保护资产、信任边界、潜在对手、假定能力、攻击路径、影响及计划中的控制措施。
- **为什么重要:** 若不说明防御什么、针对谁、基于哪些假设，就无法评估安全控制措施。
- **实际使用:** 梳理数据和权限在模型、检索、工具、用户及外部服务之间的流动，再将可信的滥用路径转化为红队用例和缓解措施。
- **常见混淆:** Threat model 会优先处理可信的风险；它不是能证明系统安全，或预测未来所有攻击的检查清单。
- **相关术语:** Least Privilege, Prompt Injection, Sandbox, Red Teaming
- **来源:** [NIST SP 800-154](https://csrc.nist.gov/pubs/sp/800/154/ipd); [NIST Generative AI Profile](https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.600-1.pdf)

### Time per Output Token (TPOT)
- **分类:** 基础设施与服务
- **实际含义:** 对单个有 `N > 1` 个输出 token 的请求，首个 token 之后的平均间隔为：`(t_N - t_1) / (N - 1)`。系统分布再聚合这些逐请求平均值。
- **为什么重要:** 用户可能很快收到第一个 token，但后续答案流式输出很慢，因此仅看启动延迟无法描述生成的响应速度。
- **实际使用:** 分别计算每个请求的 TPOT，按输出长度和并发度报告请求间的分位数；不要汇总所有 token 间隔，也不要比较 tokenizer 或测量边界不同的系统。
- **常见混淆:** TPOT 是逐请求平均值。单个 inter-token latency 是连续两个 token 之间的一次间隔，而 time to first token 包含输出开始前的等待。
- **学习课程:** [Inference Metrics and Goodput](../phases/17-infrastructure-and-production/08-inference-metrics-goodput/)
- **相关术语:** Decode Phase, Time to First Token (TTFT), Streaming, Goodput
- **来源:** [DistServe](https://arxiv.org/abs/2401.09670)

### Time to First Token (TTFT)
- **分类:** 模型与推理
- **别名:** TTFT
- **实际含义:** 在明确的测量边界下，从提交生成请求到客户端收到第一个输出 token 或内容事件所经过的时间。
- **为什么重要:** TTFT 强烈影响用户感受到的响应速度，并能暴露排队、prompt 处理、缓存或网络延迟。
- **实际使用:** 按模型、prompt 长度、区域和缓存状态记录客户端侧 TTFT，再将它与总完成时间分开分析。
- **常见混淆:** TTFT 不是 tokens per second。前者衡量启动延迟，后者衡量输出开始后的生成吞吐量。
- **相关术语:** Streaming, Prompt Cache, Observability, Token Budget

### Token
- **分类:** 数据与表示
- **常见说法:** 模型输入或输出中大小相当于一个词的片段。
- **实际含义:** Token 是语言模型读写的文本单位。Tokenizer 把输入切分成 token，并把每个 token 映射为一个整数 ID。一个 token 可以是整个词、词的一部分、标点或空格："the" 是一个 token，而 "unhappiness" 可能被拆成 "un"、"happi" 和 "ness"。
- **为什么重要:** 上下文限制、生成速度和 API 价格都以 token 计数，而不是以词或字符计。窗口为 128,000 token 的模型，能容纳的词数比这个数字暗示的要少。
- **实际使用:** 在估算成本或决定哪些内容能放进上下文窗口之前，用目标模型自己的 tokenizer 数 token。子词词表通常有 30,000 到 128,000 个条目。图像和音频在多模态模型读取之前，同样会被转换成 token。
- **常见混淆:** Token 与词：常见词通常是一个 token，罕见或较长的词会拆成多个，拆法因 tokenizer 而异。每个 token 对应的字符数随语言、内容和 tokenizer 而变，所以要用目标模型的 tokenizer 或提供商的工具计数。特殊 token 标记的是一轮对话开头之类的边界，并不是文本。
- **学习课程:** [Tokenizers](../phases/10-llms-from-scratch/01-tokenizers/)
- **相关术语:** Tokenization, Token Budget, Context Window, Vocabulary, Byte Pair Encoding (BPE)

### Token Budget
- **分类:** Prompt 与上下文
- **实际含义:** 对 instructions、证据、历史记录、工具结果、reasoning 或工作空间及输出所分配的明确 token 容量。
- **为什么重要:** 每一个纳入的 token 都会争夺上下文容量、延迟和成本。预算迫使你优先保留高价值证据。
- **实际使用:** 预留输出容量，限制检索片段，将旧工具结果汇总进状态，并在达到模型上限前停止或压缩。
- **常见混淆:** Token budget 是规划约束，并不等同于模型的最大 context window。
- **学习课程:** [Context Engineering](../phases/11-llm-engineering/05-context-engineering/)
- **相关术语:** Context Window, Context Engineering, Progressive Disclosure, Cost per Successful Task

### Tokenization
- **分类:** 数据与表示
- **实际含义:** Tokenization 是把原始文本转换成模型可处理的 token 序列的步骤。Tokenizer 把文本切成片段（通常是子词），并把每个片段映射到固定词表中的整数 ID。单词 "unhappiness" 可能变成三个 token："un"、"happi" 和 "ness"。
- **为什么重要:** Tokenization 决定序列长度、词表边界、成本核算、截断行为，以及文本或代码在 embedding 前的表示方式。
- **实际使用:** 使用目标模型对应的那个 tokenizer，随制品一起做版本管理，并测试多语言文本、代码、空白字符和特殊 token。Byte pair encoding、WordPiece 和 Unigram 是三种常见的子词算法，词表大约有 30,000 到 128,000 个 token。
- **常见混淆:** Tokenization 与 tokenizer：tokenization 是过程，tokenizer 是执行该过程、经过训练的组件。Tokenization 并不总是按词切分，两个模型对同一输入可能给出不同的 token 数量和 ID。
- **学习课程:** [Tokenizers](../phases/10-llms-from-scratch/01-tokenizers/); [Building a Tokenizer](../phases/10-llms-from-scratch/02-building-a-tokenizer/)
- **相关术语:** Token, Vocabulary, Byte Pair Encoding (BPE), Embedding
- **来源:** [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909)

### Tokens per Second (TPS)
- **分类:** 基础设施与服务
- **别名:** TPS, output token throughput
- **实际含义:** 一项吞吐量度量，在明确的范围和工作负载下，报告服务系统单位时间生成多少输出 token。
- **为什么重要:** 它通过说明输出开始后生成推进的速度，以及服务在负载下的表现，补充了启动延迟指标。
- **实际使用:** 说明 TPS 是逐请求还是聚合指标，排除或明确标注 prefill，并报告 batch、并发度、序列长度、硬件和延迟分位数。
- **常见混淆:** TPS 不能直接比较 tokenizer、工作负载、质量设置或测量边界不同的系统。
- **相关术语:** Time to First Token (TTFT), Streaming, Prefill, Observability
- **来源:** [Sarathi-Serve](https://www.usenix.org/system/files/osdi24-agrawal.pdf)

### Tool Contract
- **分类:** Agent 与工具
- **实际含义:** 工具边界的完整约定：用途、类型化输入、输出、验证、权限、副作用、错误、超时、幂等性，以及返回给调用方的证据。
- **为什么重要:** Schema 告诉模型有哪些字段；contract 则规定工具何时安全，以及系统必须如何处理失败。
- **实际使用:** 为文件写入工具定义允许的根目录、预期基准修订版、最大大小、dry-run 模式、明确的冲突错误和返回的 patch hash。
- **常见混淆:** JSON Schema 是 tool contract 的一部分，不是全部。
- **学习课程:** [Tool Use and Function Calling](../phases/14-agent-engineering/06-tool-use-and-function-calling/)
- **相关术语:** Function Calling, Structured Output, Least Privilege, Idempotency

### Top-k Sampling
- **分类:** 模型与推理
- **实际含义:** Top-k 采样是一种解码方法：模型只保留最可能的 k 个下一个 token，对它们的概率重新归一化，并从这个短名单中采样。k 设为 1 时就是贪心解码；k 越大，文本越多样。Top-k 截断了不太可能的 token 构成的长尾。
- **为什么重要:** 它从采样中移除了低概率的长尾，同时保留固定的最大候选数量。
- **实际使用:** 假设四个 token 的概率为 0.5、0.3、0.15 和 0.05。当 k = 2 时，只有前两个保留下来，并重新缩放为 0.625 和 0.375，再从中抽取一个。要把 k 与温度、top-p 和停止设置一起评估，并把完整的采样器配置与生成结果一起记录。
- **常见混淆:** Top-k 与 top-p：top-k 使用固定的候选数量，top-p 使用概率质量阈值，其候选数量随步骤变化。Top-k 与温度：温度重塑整个分布，top-k 随后对其截断。Top-k 采样并不是检索中的 top k，后者指针对查询返回的排名最高的 k 篇文档。
- **学习课程:** [GPT and Causal Language Modeling](../phases/07-transformers-deep-dive/07-gpt-causal-language-modeling/); [Pre-Training a Mini GPT](../phases/10-llms-from-scratch/04-pre-training-mini-gpt/)
- **相关术语:** Nucleus Sampling (Top-p), Temperature, Decoding Strategy, Logits, Recall@K
- **来源:** [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751)

### Trace
- **分类:** AI-native 开发
- **实际含义:** 一份关联记录，覆盖一个请求或任务中的模型调用、检索、工具、状态转换、重试、审批和评估。
- **为什么重要:** 它可以让你重建多步骤工作流中时间、成本和故障是从何处进入的。
- **实际使用:** 在 agent harness 中传播同一个 trace identifier，并为每个模型和工具操作附加脱敏 span。
- **常见混淆:** Trace 应记录运行证据，而不是暴露隐藏的模型 reasoning、密钥或未脱敏的敏感内容。
- **学习课程:** [OpenTelemetry GenAI Conventions](../phases/14-agent-engineering/23-otel-genai-conventions/)
- **来源:** [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/)
- **相关术语:** Observability, Agent State, Time to First Token (TTFT), Evaluation (Eval)

### Transfer Learning
- **分类:** 数学与训练
- **常见说法:** 为新任务复用预训练模型。
- **实际含义:** 从一个数据分布或目标上学得的表示或参数出发，再将其适配到另一个分布或目标。可迁移的组成部分及更新策略取决于架构和任务。
- **常见混淆:** Transfer 并不限于后面的层；当源任务和目标任务差异很大时，也不能保证迁移成功。
- **相关术语:** Fine-tuning, Feature, SFT (Supervised Fine-Tuning)

### Transformer
- **分类:** 模型与推理
- **常见说法:** 许多现代语言模型背后的架构。
- **实际含义:** 一种由 attention、位置信息、前馈子层、残差连接和归一化构成的神经网络架构。encoder、decoder 和 encoder-decoder 变体使用不同的 mask 和信息流。
- **为什么重要:** 训练时可以并行处理许多序列位置，而自回归生成仍需逐步产生输出。
- **常见混淆:** Self-attention 并不意味着每个 transformer 都具有不受限制的全连接注意力。
- **学习课程:** [Build a Full Transformer](../phases/07-transformers-deep-dive/05-full-transformer/)
- **来源:** [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- **相关术语:** Attention, Self-Attention, Encoder, Decoder

### Trust Boundary
- **分类:** 安全与治理
- **实际含义:** 数据、instructions、身份或权限在具有不同信任假设的组件或主体之间跨越的接口。
- **为什么重要:** 在边界跨越处，系统必须验证身份、校验数据、约束权限，并决定哪些声明可以影响行动。
- **实际使用:** 围绕用户、模型上下文、检索来源、工具、网络和数据存储划出边界，再为每次跨越指定校验和授权。
- **常见混淆:** 网络边界只是 trust boundary 的一种。非受信任文档文本进入拥有特权的 agent 上下文，也是在跨越边界。
- **学习课程:** [Jailbreak Taxonomy](../phases/19-capstone-projects/82-jailbreak-taxonomy/)
- **相关术语:** Threat Model, Least Privilege, Sandbox, Indirect Prompt Injection
- **来源:** [Microsoft Learn: Trust Boundary, the Trust Zone Change Element](https://learn.microsoft.com/en-us/training/modules/tm-create-a-threat-model-using-foundational-data-flow-diagram-elements/6-trust-boundary-the-trust-zone-change-element); [OWASP Threat Modeling](https://owasp.org/www-community/Threat_Modeling)

## U

### U-Net
- **分类:** 模型与推理
- **实际含义:** U-Net 是为图像的每个像素预测输出的神经网络架构。Encoder 分阶段缩小图像以捕捉上下文，decoder 再把它放大回完整尺寸，跳跃连接把每个 encoder 阶段的细节复制到对应的 decoder 阶段。画成示意图时，两半合起来形成一个 U 形。
- **为什么重要:** 跳跃连接让它能产生清晰的边界，这使它成为医学图像分割的标准方案。同样的形状也是许多扩散模型内部的去噪网络。
- **实际使用:** 经典 U-Net 把分辨率减半四次，同时通道数翻倍，然后反向进行，在每一层把 encoder 的特征拼接进 decoder。如果卷积带 padding、也不做缩放，输入的高和宽应当能被 16 整除，这样跳跃连接才能对齐；原始论文使用不带 padding 的卷积，并改为裁剪 encoder 的特征。最后一个 1x1 卷积映射到每个类别一个通道。
- **常见混淆:** U-Net 与 autoencoder：两者都有 encoder 和 decoder，但 autoencoder 强制一切经过瓶颈，U-Net 的跳跃连接把精细细节绕过瓶颈送过去。U-Net 是一种架构；语义分割只是它的用途之一。
- **名称由来:** 在架构图中，下采样路径和上采样路径构成字母 U 的两边。
- **学习课程:** [Semantic Segmentation with U-Net](../phases/04-computer-vision/07-semantic-segmentation-unet/)
- **相关术语:** Semantic Segmentation, CNN (Convolutional Neural Network), Encoder, Decoder, Diffusion Model
- **来源:** [U-Net: Convolutional Networks for Biomedical Image Segmentation](https://arxiv.org/abs/1505.04597)

### Underfitting
- **分类:** 数学与训练
- **常见说法:** 模型无法充分拟合训练任务。
- **实际含义:** 模型或训练配置的有效容量、优化方式、特征或训练信号不足，因而无法捕捉训练数据中的有用模式。
- **实际使用:** 先诊断数据和优化问题，再考虑延长训练、调整特征、减弱过度正则化，或提高合适的模型容量。
- **相关术语:** Overfitting, Loss Function, Hyperparameter

### Unsupervised Learning
- **分类:** 数学与训练
- **实际含义:** 无监督学习是在没有标签的数据上进行的机器学习。算法不是学习预测已知的答案，而是在数据本身中寻找结构：相似条目的分组、变化最大的方向，或者不合群的点。在没有预定义细分的情况下，按购买行为对客户聚类就是典型的例子。
- **为什么重要:** 大多数数据都没有标签，而打标签又慢又贵。无监督方法被用来探索数据、压缩数据、检测异常，并为其他模型构建特征。
- **实际使用:** K-means 选取 k 个质心，把每个点分配给最近的质心，把每个质心移到其所属点的均值处，重复直到分配不再变化。用肘部法则或轮廓系数选择 k。当簇不是圆形或数据含有离群点时，使用 DBSCAN。
- **常见混淆:** 无监督与监督学习：监督学习在配有正确输出的输入上训练，无监督学习只有输入。无监督与自监督学习：自监督学习从数据本身创建标签（例如下一个 token），再以监督方式训练。
- **学习课程:** [Unsupervised Learning](../phases/02-ml-fundamentals/07-unsupervised-learning/)
- **相关术语:** Embedding, Latent Space, Contrastive Learning, k-Nearest Neighbors (k-NN), Feature

## V

### VAE (Variational Autoencoder)
- **分类:** 模型与推理
- **常见说法:** 一种概率生成式自编码器。
- **实际含义:** 变分自编码器（VAE）是一种生成模型，它把数据压缩成较小的潜在编码再重建，同时让这些编码接近标准高斯之类的简单分布。因为潜在空间平滑而有条理，你可以采样一个随机编码，把它解码成新的样本。
- **为什么重要:** 普通 autoencoder 可以重建与训练数据相似的新输入，但解码随机抽取的编码并不能可靠地得到逼真的样本。VAE 经过正则化的潜在空间使采样成为可能，而 latent diffusion 模型使用 VAE 把图像移到更小的空间，在那里去噪更便宜。
- **实际使用:** 编码器为每个输入输出一个均值和一个方差。潜在编码按 `z = mu + sigma * epsilon` 抽取，其中 epsilon 是标准高斯噪声。这种重参数化让梯度可以穿过采样步骤。损失把重建项与 KL 项相加，后者把编码器的分布拉向先验。
- **常见混淆:** VAE 与 autoencoder：autoencoder 把每个输入映射到一个固定编码，不对编码空间做结构化；VAE 把每个输入映射到一个分布并对其做正则化。VAE 并不强制每个潜在分布都等于同一个固定高斯；具体的先验和近似后验都是建模选择。
- **学习课程:** [Autoencoders and Variational Autoencoders](../phases/08-generative-ai/02-autoencoders-vae/)
- **相关术语:** Autoencoder, Latent Space, Encoder, Decoder, Diffusion Model
- **来源:** [Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114)

### Vector Database
- **分类:** 检索与生成
- **常见说法:** 针对向量相似度搜索优化的数据库。
- **实际含义:** 一种存储和索引系统，支持在向量表示上进行最近邻查询，通常还提供元数据过滤、持久化和近似索引。
- **常见混淆:** 向量数据库负责存储和检索向量，不会生成高质量 embedding，也不保证检索结果相关。
- **相关术语:** Embedding, Semantic Search, Hybrid Retrieval

### Verification Gate
- **分类:** 评估与安全
- **实际含义:** 一个控制点：只有既定证据满足正确性或质量标准，流程才能继续。
- **为什么重要:** 它把模型声称“已完成”转化为有证据支持的决策。
- **实际使用:** 在补丁可应用、范围内测试通过、禁止修改的文件保持不变且所需产物齐备之前，阻止编码任务完成。
- **常见混淆:** Verification 检查证据是否符合标准；Approval 则是在证据已知的情况下授予继续推进的权限。
- **学习课程:** [Verification Gates](../phases/14-agent-engineering/38-verification-gates/)
- **相关术语:** Approval Gate, Regression Test, Scope Contract, Structured Output

### Vision-Language Model (VLM)
- **分类:** 多模态系统
- **实际含义:** 一种学习视觉表示与语言表示之间关系，或联合处理二者的模型，可用于检索、描述、问答或有依据的生成等任务。
- **为什么重要:** VLM 的表现取决于视觉编码器、语言组件、连接机制、训练数据和分辨率策略，而非一个笼统的能力标签。
- **实际使用:** 评估仅文本和仅视觉的对照，改变图像分辨率和布局；尽可能要求定位证据，并按视觉能力和语言分别报告失败情况。
- **常见混淆:** 能接收图像并不能证明模型会正确使用图像；VLM 也不一定能生成图像。
- **学习课程:** [Vision-Language Models](../phases/04-computer-vision/25-vision-language-models/)
- **相关术语:** Multimodal Model, Vision Transformer (ViT), Cross-Attention, Visual Grounding
- **来源:** [CLIP](https://arxiv.org/abs/2103.00020); [Flamingo](https://arxiv.org/abs/2204.14198)

### Vision Transformer (ViT)
- **分类:** 多模态系统
- **实际含义:** ViT（Vision Transformer）是把 transformer 架构应用到图片上的图像模型。它把图像切成固定大小的 patch，把每个 patch 变成 embedding，加入位置信息，再让序列通过 transformer encoder block。一张 224×224 的图像按 16×16 切成 patch，就变成 196 个 token。
- **为什么重要:** 它为视觉数据提供了序列模型的接口，但性能和计算量取决于 patch 大小、分辨率、预训练和归纳偏置。ViT encoder 也是 CLIP 和大多数视觉语言模型内部的视觉塔。
- **实际使用:** 在 ViT-Base 中，卷积核为 16、步长为 16 的卷积把每个 patch 投影成 768 维 embedding，前面加上一个可学习的 class token，class token 的最终输出送入分类器。保持切 patch 和归一化的方式与训练一致，考虑位置 embedding 在新分辨率下的行为，并在目标数据集上与合适的视觉基线比较。
- **常见混淆:** ViT 与 CNN：CNN 内置局部性和共享滤波器，ViT 通过注意力学习 patch 之间的关系，通常需要更多数据或预训练才能与之持平。ViT 是一个架构家族，并非所有接受图像的 transformer 都是 ViT，它的 patch 本身也不一定是语义对象。
- **学习课程:** [Vision Transformers](../phases/04-computer-vision/14-vision-transformers/); [Vision Transformer and Patch Tokens](../phases/12-multimodal-ai/01-vision-transformer-patch-tokens/)
- **相关术语:** Transformer, Patch Embedding, Self-Attention, Encoder, CNN (Convolutional Neural Network)
- **来源:** [An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929)

### Visual Grounding
- **分类:** 多模态系统
- **实际含义:** 将语言表达与图像或视频中的空间证据关联起来，例如区域、物体、mask 或被跟踪的实体。
- **为什么重要:** 流畅的视觉回答可能没有证据支持；grounding 能让所指对象可检查，并支持区域级评估。
- **实际使用:** 要求回答同时给出方框、mask 或时间片段；测试含糊和不存在的指代，并将定位得分与语言正确性分开评估。
- **常见混淆:** Visual grounding 识别被提及证据的位置。一般图像描述可以描述场景，却不必定位每项主张。
- **学习课程:** [Cross-Attention Fusion](../phases/19-capstone-projects/61-cross-attention-fusion/)
- **相关术语:** Grounding, Vision-Language Model (VLM), Attention, Evaluation (Eval)
- **来源:** [MDETR](https://arxiv.org/abs/2104.12763)

### Vocabulary
- **分类:** 数据与表示
- **实际含义:** token 标识符与 tokenizer 可输出单元之间的有限映射，其中包括普通 token、字节级 token 和特殊控制 token。
- **为什么重要:** 词表设计会影响序列长度、多语言覆盖、代码表示、embedding 大小，以及 tokenizer 与模型权重之间的兼容性。
- **实际使用:** 将词表和特殊 token 的分配与模型一同版本化，测试编码—解码往返，并且绝不能仅因 token 名称相近就替换 tokenizer。
- **常见混淆:** 模型词表不是人类词语的字典；其中许多条目是片段、字节、空白模式或控制符号。
- **相关术语:** Tokenization, Byte Pair Encoding (BPE), Token, Embedding
- **来源:** [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909)

### Voice Activity Detection (VAD)
- **分类:** 多模态系统
- **别名:** VAD
- **实际含义:** 语音活动检测（VAD）是针对每一小段音频判断是否有人在说话的任务。语音 agent 对约 20 到 30 毫秒的片段运行它，以知道用户何时开始和停止说话。最简单的版本是能量阈值；Silero VAD 之类的神经网络模型对噪声的鲁棒性要强得多。
- **为什么重要:** 之后的每一步都依赖它。如果检测器被键盘噪声触发，助手就会打断自己；如果它漏掉轻声说话，请求的第一个词就会丢失。它还能节省计算，因为静音永远不会被送到语音识别器。
- **实际使用:** 把便宜的检查放在昂贵的检查之前：先是约 -40 dBFS 的能量门限，然后是神经网络 VAD，再然后是话轮检测器。把短于约 250 毫秒的突发声音当作咳嗽或点击声拒绝，并在宣布说话结束之前，等待一小段静音。
- **常见混淆:** 语音活动检测与话轮检测：VAD 回答用户此刻是否在说话，话轮检测回答他们是否已经说完，所以一句话中间的停顿对 VAD 来说是静音，但并不是一个话轮的结束。VAD 不转写语音，也不识别说话人；这些工作由语音识别和说话人识别完成。
- **学习课程:** [Voice Activity Detection and Turn-Taking](../phases/06-speech-and-audio/14-voice-activity-detection-turn-taking/)
- **相关术语:** Automatic Speech Recognition (ASR), Streaming, Audio Token

## W

### Warmup
- **分类:** 数学与训练
- **实际含义:** 训练开始时的一个阶段，学习率从较小的值逐步升至主调度计划的目标值。
- **为什么重要:** 早期的梯度和优化器统计量可能不稳定，尤其在大 batch 或 transformer 训练中；骤然采用完整幅度的更新可能破坏优化过程。
- **实际使用:** 用步数或已处理的 token 定义 warmup，记录实际曲线，并在批大小、优化器和总训练预算都明确的前提下调参。
- **常见混淆:** Warmup 并非每个模型都需要，也不能让原本不合适的学习率变得安全。
- **相关术语:** Learning Rate Schedule, Learning Rate, Batch Size, AdamW
- **来源:** [Accurate, Large Minibatch SGD](https://arxiv.org/abs/1706.02677)

### Weight
- **分类:** 数学与训练
- **常见说法:** 模型内部学到的一个数值。
- **实际含义:** 模型变换中的一个可训练系数。权重通常组织为 tensor，优化过程通过调整它们来降低训练目标。
- **常见混淆:** 并非所有 parameter 都称为 weight；bias、embedding 和 normalization scale 也都是 parameter。
- **相关术语:** Parameter, Tensor, Optimizer

### Weight Decay
- **分类:** 数学与训练
- **常见说法:** 在优化过程中缩小权重的正则化方法。
- **实际含义:** 一种在训练期间减小选定 parameter 幅度的更新规则，常见做法是在梯度更新之外，以单独的收缩因子乘以权重。
- **为什么重要:** 它可能提升泛化能力，但适用的系数和应排除的 parameter 组取决于模型、优化器、调度计划和数据。
- **常见混淆:** 对某些简单优化器，解耦的 weight decay 等同于 L2 损失惩罚；但对 Adam 等自适应优化器通常并不等同。
- **相关术语:** AdamW, Overfitting, Optimizer

### Worktree
- **分类:** AI-native 开发
- **别名:** Git worktree
- **实际含义:** Git worktree 是附加到同一个仓库的额外工作目录，在自己的分支或提交上检出。多个 worktree 共享同一个对象库，但文件和索引各自独立，所以无需 stash 或重新 clone 就能同时处理多个分支。你用 `git worktree add` 创建它。
- **为什么重要:** 各自独立的 worktree 让人和 agent 可以并发工作，不必不停切换或覆盖同一个检出。四个编程 agent 可以同时在各自的目录里编辑各自的分支。
- **实际使用:** 运行 `git worktree add ../app-login -b feature/login` 在新分支上创建新目录，用 `git worktree list` 查看全部，分支合并后用 `git worktree remove ../app-login` 删除。给每个编程 agent 指定一个命名的功能分支和确切的 worktree 路径，再通过正常的 Git 历史审查并集成补丁。
- **常见混淆:** Worktree 与分支：分支是有名字的一串提交，worktree 是检出某个分支的目录。Worktree 与 clone：clone 复制整个仓库，worktree 共享同一个仓库。Worktree 隔离的是检出的文件，不隔离机器上的每个进程、端口、缓存、数据库或密钥。
- **学习课程:** [Workbench for Real Repositories](../phases/14-agent-engineering/41-workbench-for-real-repos/)
- **相关术语:** Coding Agent, Patch, Scope Contract, Handoff
- **来源:** [git-worktree documentation](https://git-scm.com/docs/git-worktree)

## Z

### Zero-Shot
- **分类:** Prompt 与上下文
- **常见说法:** 在当前 prompt 中不给示例就要求完成任务。
- **实际含义:** Zero-shot 指模型仅凭指令完成任务，prompt 中没有该任务的示例。让语言模型把一条评论标为正面或负面，而事先不给它看任何带标签的评论，就是 zero-shot 分类。加入几个示例，同一个 prompt 就变成 few-shot。
- **为什么重要:** Zero-shot 是最便宜的基线：不用收集示例，发送的 token 也更少。对简单任务，它的表现通常接近 few-shot，所以在加示例之前先测量一下。
- **实际使用:** 写出指令、允许的输出和格式，然后在带标签的测试集上运行。如果在对格式敏感或多步骤的任务上准确率不足，再加入示例。CLIP 通过把图像 embedding 与"a photo of a dog"之类的文本 embedding 比较，实现 zero-shot 图像分类。
- **常见混淆:** Zero-shot 与 few-shot：zero-shot 只给指令，few-shot 在 prompt 中加入少量示例。Zero-shot 并不意味着模型没有相关的预训练、指令微调、工具或检索到的上下文。
- **学习课程:** [Few-Shot and Chain-of-Thought](../phases/11-llm-engineering/02-few-shot-cot/); [CLIP and Contrastive Vision-Language Pretraining](../phases/12-multimodal-ai/02-clip-contrastive-pretraining/)
- **相关术语:** Few-Shot, Prompt Engineering, Transfer Learning, In-Context Learning

### Zero Trust
- **分类:** 安全与治理
- **实际含义:** 一种安全模型：不因网络位置或资产所有权而给予隐式信任，而是依据身份、设备、资源、策略和当前上下文评估每一次访问请求。
- **为什么重要:** AI 工具和 agent 横跨本地文件、云服务、模型和外部内容，因此可信内网作为授权依据的范围过大。
- **实际使用:** 对每个行为主体和工作负载进行认证，授权每项资源操作，签发短期凭证，分割访问范围，并持续记录和重新评估与策略相关的信号。
- **常见混淆:** Zero trust 不等于完全不信任或阻断所有自动化；它要求把信任决策做成明确、有范围且可持续验证的过程。
- **学习课程:** [Security, Secrets, and Audit](../phases/17-infrastructure-and-production/25-security-secrets-audit/)
- **相关术语:** Least Privilege, Trust Boundary, Approval Gate, Audit Log
- **来源:** [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final)
