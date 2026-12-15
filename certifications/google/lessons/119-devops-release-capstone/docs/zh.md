# 演练一次 DevOps 生产发布

> 把治理、交付和运维证据整理在一起，做出经得起追问的发布或暂缓决定。

**类型：** 动手构建
**语言：** Python
**前置要求：** [100](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F100-govern-devops-environments&track=google-devops)、[101](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F101-build-and-secure-delivery&track=google-devops)、[102](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F102-release-apps-infrastructure-and-models&track=google-devops)、[103](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F103-manage-service-reliability&track=google-devops)、[104](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F104-observe-and-troubleshoot-workloads&track=google-devops)、[105](https://aiengineeringfromscratch.com/lesson?path=certifications%2Fgoogle%2Flessons%2F105-optimize-performance-and-cost&track=google-devops)
**预计时间：** ~75 分钟

## 学习目标

- 汇总五个领域的证据，整理发布决策材料
- 对照预发布证据核查生产候选版本
- 演练回滚并确认恢复信号
- 记录成本限制、责任归属和资源清理安排

## 场景：将新版 RAG 服务发布到生产环境

客服团队准备发布新版 RAG 服务，更换了检索排序器，也重新构建了推理镜像。服务必须在现有数据驻留边界内运行，不能通过遥测泄露 prompt。流水线有隔离的预发布目标和严格管控的生产目标。控制对客户的影响，比赶上计划中的发布窗口更重要。你是发布负责人，另有一名评审人员核验证据。请准备一份材料，把拟议变更、确切的候选产物、目标环境和审批记录对应起来，并写明看到哪些信号就必须停止部署。

先列出项目边界、区域和部署身份。复用第 100 课的环境评审结果，记录工作负载和遥测数据各自获准使用的地点。针对源码变更，附上构建记录、镜像摘要、测试结果、相应的证明及生产审批记录。构建阶段不应接触运行时机密。如果发布涉及基础设施，还要附上已评审的变更计划并说明恢复方法。在发布记录中注明排序器、分词器、推理镜像和检索索引快照。接入用户流量前，先在已标注的检索数据集上评估；扩大流量前，再选取有代表性的线上用户群体，比较回答有据可查的比例。单元测试全部通过，不能代替数据和模型的验证证据。

## 确定什么情况会阻止发布

选择部署策略并说明理由。如果流量有代表性，稳定版仍然兼容，灰度发布就能限制影响范围。但只分配 1% 的流量，可能收集不到足够的少数群体样本。为了快速回滚，要记录之前的推理版本、它能否读取当前索引结构或是否需要旧快照、怎么切换流量，以及哪位运维人员有权操作。定义用户侧 SLI 和 SLO 的统计窗口，查看错误预算，列出灰度版继续放量前所需的最低样本量或观察时长。暂停发布和把流量切回旧版是两项不同的操作，分别写清谁有权执行。

可观测性材料应包含按版本展示比率和延迟的看板、一组能相互关联的结构化日志和链路跟踪示例，以及通知值班团队的告警路径。取证时不要使用真实客户数据。整体成功率很高，也不能排除局部地区存在故障。灰度版异常时，分别检查稳定版和候选版；若两个版本都有问题，先评估共享依赖，不要认定切回旧版就能解决。对于 agent，记录工具超时和汇总的 token 用量，不暴露用户原始输入。

## 评审：发布还是暂缓

用样例材料走一遍最终审批。两份摘要一致，也明确写出了可回滚的旧版本。把 `retrieval_quality_clear` 看成评审人员对另一道独立关卡的记录。例如，至少测试 200 条已标注的检索查询，其中至少 95% 应在前五条结果中找到相关来源。延迟达到 SLO 并不能代替这项证据。样例材料还通过了遥测检查，并满足每条被采纳且有依据的回答成本不超过 5 美分的要求。现在假设重建镜像后摘要变了，标签却没变。此时要暂停发布，要求提供新摘要对应的测试和证明材料，重新获批后再推进。

真实平台中的审批记录应绑定到具体的发布版本和目标环境，不能像样例里那样只用一个布尔值。为每条记录保留业务负责人、运维人员、时间窗口以及权威证据的链接。把本地评估程序当作演练工具，而不是安全边界。如果另行开展经授权的线上演练，要用隔离项目，既设费用告警，也明确支出上限，限制外部流量并审核权限。部署前先演练清理步骤。结束时移除临时工作负载、身份、触发器和遥测导出，检查账单上是否仍有残留费用，同时保留规定的审计证据。本课的离线练习不创建资源，也不需要云端凭据。

## 交互实验

```figure
google-119-release-capstone
```

沿着评审流程逐步操作。每进入下一阶段前，先说出本阶段的依据，再举一个具体例子，说明看到什么情况就该停下。

## 实践实验

汇总第 100 至 105 课的证据，编写自己的评审材料并加上注释。先模拟摘要不一致；接着让摘要一致，但让检索质量不达标、遥测检查失败和费用超限在同一次运行中出现。逐项说明该由谁处理，写下回滚后预期看到的恢复信号，以及服务未恢复时，什么情况会触发升级处理。

## 交付产物

先复制一份[评审材料样例](https://github.com/rohitg00/ai-engineering-from-scratch/blob/main/certifications/google/lessons/119-devops-release-capstone/outputs/review.json)，再编辑副本。附上一份简短的决策记录，写清看到了什么证据、做了什么决定、下一步由谁负责、如何验证结果。模拟结果不能代替真实运行中的证据。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/119-devops-release-capstone
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

使用默认材料时，程序返回 `clear`，退出码为 0。传入你自己的副本路径，就能测试另一种决策。若评审未通过，程序返回 `hold`，列出需要处理的问题，退出码为 1。语法错误或缺少字段时，退出码为 2。评估程序只使用本地测试数据。

## 综合项目关联

在开始限时模拟考试前，记录最终决定及其依据。每做错一题，都要指出这道题会改变发布材料中的哪项决定或哪份证据。

## 官方资料

- [Professional Cloud DevOps Engineer 考试指南（2026 年 11 月 23 日英文版）](https://services.google.com/fh/files/misc/112326_professional_cloud_devops_engineer_exam_guide_english.pdf)
- [Google Cloud 产品文档](https://cloud.google.com/deploy/docs/overview)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
