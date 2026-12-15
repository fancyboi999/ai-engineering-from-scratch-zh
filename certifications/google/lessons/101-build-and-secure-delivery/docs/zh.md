# 构建并保护交付流水线

> 逐级发布真正通过验证的那份产物，每个阶段只使用本阶段需要的凭据。

**类型：** 动手构建
**语言：** Python
**前置要求：** [100](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F100-govern-devops-environments&track=google-devops)
**预计时间：** ~50 分钟

## 学习目标

- 追溯源码、构建、制品库和部署记录
- 将构建凭据与工作负载运行时所需的密钥分开
- 用签发的证明作为部署依据
- 合理划分流水线审批和 IAM 权限边界

## 分开构建与交付的职责

这个 RAG 推理镜像中包含模型权重和分词器。通过源码触发器在 Cloud Build 中执行可复核的测试，再将生成的镜像推送到 Artifact Registry。记录源码版本、构建标识和不可变的镜像摘要。摘要既标识推理代码，也标识打包进去的权重；如果权重单独加载，就要另行记录并校验权重的不可变标识。让 Cloud Deploy 的发布版本引用该摘要，依次推进到各个目标环境。Skaffold 为支持的目标提供渲染和部署配置；使用 Kustomize 叠加层就能表达各环境特有的清单差异，不用为每个环境复制一份应用。Argo CD、Flux 等 GitOps 工具会让集群状态向版本库中声明的期望状态靠拢。如果采用这种方式，请确定哪个系统负责写入，别让主动推送的部署工具与负责协调状态的控制器争相修改同一份清单。

latest 这样的可变标签只能帮你找到镜像，不能证明镜像身份。扫描和测试检查的可能是一个镜像，重新打标签后生产部署的却是另一个。如果上游输入可以变化，即使源码版本相同，在预发布和生产之间重新构建也可能改变输出。尽量锁定源码依赖，让同一个摘要贯穿各阶段。可以用 Artifact Analysis 的发现制定漏洞策略。构建来源记录（provenance）说明产物是怎么构建的、用了哪些输入；证明（attestation）则由获授权的一方签发，声明指定产物通过了某项检查。Binary Authorization 能在支持的平台上强制执行部署策略，扫描器自身并不能阻止发布。SLSA 提供的是改进构建完整性的框架，并不保证镜像毫无漏洞。

## 逐步限制身份权限和数据范围

读取私有软件包仓库的构建节点可能需要受限的软件包凭据，但不需要检索服务在运行时访问索引的凭据。只给运行时服务账号授予执行期间读取 Secret Manager 中对应机密的权限。不要把机密写进源码、构建参数、镜像层或日志。用 Cloud KMS 管理加密密钥，用 Secret Manager 保存机密值。Certificate Manager 管理兼容的 TLS 证书；Parameter Manager 可以存放非机密配置或对机密的引用。按各自用途选择工具。对于 Google Cloud 之外的构建系统，可通过工作负载身份联合（Workload Identity Federation）用可信工作负载身份换取短期访问权，不必在 CI 中保留服务账号密钥。用属性映射和条件将授权限定在指定的仓库、环境或工作流。

触发器就是一道信任边界。待评审的不可信代码不能以生产部署者的权限执行。将拉取请求检查与可信的发布触发器分开；不仅要保护应用文件，也要保护工作流定义。风险较高时，分离创建产物、验证资格、签发证明和推进发布的权限。点击批准之所以有意义，是因为它明确指向某份产物和相应的证据，而且候选产物之后不能被悄悄换掉。

## 排查被阻止的发布

假设推理镜像通过了预发布评估，却被生产环境拒绝。先核实部署所引用的产物：比较两个环境的摘要，再检查证明针对的对象和生产目标要求的策略。检查 Cloud Build 中是否有任务失败，在制品库中查看镜像及其元数据，在 Cloud Deploy 中查看发布进度或审批状态，再查 Cloud Audit Logs 中获准或被拒的管理操作。不要为了找出问题就停用准入策略。如果确实有检查未满足，应将候选产物退回能生成所需证据的阶段，再对同一摘要重新评估。如果是策略本身有误，应把策略修改作为单独的变更评审，保留原先遭拒的发布记录以供比较。

## 交互实验

```figure
google-101-supply-chain
```

沿着评审流程逐步操作。每进入下一阶段前，先说出本阶段的依据，再举一个具体例子，说明看到什么情况就该停下。

## 实践实验

分别重现两种情况：镜像摘要不匹配；推理镜像构建任务申请读取运行时检索密钥。每遇到一次暂停发布，都要指出由哪个团队负责，以及恢复发布至少需要哪些证据。在副本中增加一项测试，拒绝把预发布批准当成生产批准的情况，然后将你的规则与仓库中的校验器进行比较。

## 交付产物

先复制一份[评审材料样例](https://github.com/rohitg00/ai-engineering-from-scratch/blob/main/certifications/google/lessons/101-build-and-secure-delivery/outputs/review.json)，再编辑副本。附上一份简短的决策记录，写清看到了什么证据、做了什么决定、下一步由谁负责、如何验证结果。模拟结果不能代替真实运行中的证据。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/101-build-and-secure-delivery
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

使用默认材料时，程序返回 `clear`，退出码为 0。传入你自己的副本路径，就能测试另一种决策。若评审未通过，程序返回 `hold`，列出需要处理的问题，退出码为 1。语法错误或缺少字段时，退出码为 2。评估程序只使用本地测试数据。

## 综合项目关联

把这份材料带到 [DevOps 发布综合项目](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F119-devops-release-capstone&track=google-devops)中。保留练习里的证据和反例，方便最终评审人员区分哪些控制措施已经验证，哪些尚未测试。

## 官方资料

- [Professional Cloud DevOps Engineer 考试指南（2026 年 11 月 23 日英文版）](https://services.google.com/fh/files/misc/112326_professional_cloud_devops_engineer_exam_guide_english.pdf)
- [Google Cloud 产品文档](https://cloud.google.com/binary-authorization/docs/overview)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
