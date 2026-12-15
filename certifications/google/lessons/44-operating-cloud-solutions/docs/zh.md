# 运维 Google Cloud 服务并排查故障

> 从症状出发，决定怎样安全地回滚、恢复或升级处理。

**类型：** 动手构建
**语言：** Python
**前置要求：** [41](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F41-compute-and-deployment), [42](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F42-storage-and-data-solutions), [43](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F43-networking-and-infrastructure-as-code)
**预计时间：** ~55 分钟

## 学习目标

- 检查计算资源清单、发布进度和自动伸缩信号
- 区分应用回归问题与共享服务故障
- 选择用于数据恢复和网络排查的信号
- 写明回滚范围，在大范围变更前收集证据

## 核心概念

模型发布后，用户反馈回答变慢且缺少引用。按修订版本比较 p95 时延和错误率，判断问题是否来自此次发布，再用一条合成请求追踪检索与推理过程。HTTP 200 并不能证明答案有依据。引用检查与基础设施健康状况要分开跟踪。

在 Compute Engine 上，检查实例、快照和镜像。用快照恢复磁盘，用镜像作为可复用的虚拟机磁盘来源。在受支持的虚拟机上使用 Ops Agent 采集遥测数据。在 GKE 上，查看节点、Pod、Service、事件以及 Artifact Registry 访问情况。Horizontal Pod Autoscaler 调整副本数，Vertical Pod Autoscaler 调整或建议资源请求量，而节点自动伸缩改变节点容量。使用 Cloud Run 时，按修订版本比较错误率和时延。如果金丝雀版本表现变差而稳定版正常，切回流量并保留诊断信息。托管 agent 部署失败时，先检查运行时作业、服务身份和 agent 日志，再重试。

数据故障要查看 BigQuery 或 Dataflow 作业状态，并核对生命周期规则、备份、恢复测试和 CMEK 权限。连接故障则要区分路由缺失、DNS 解析问题、子网 IP 耗尽、防火墙阻断和 Cloud NAT 端口占用。调整其中一层不能替代其他层的修复。

用 Cloud Monitoring 查看指标和告警，用 Cloud Logging 查看细节、生成基于日志的指标并设置导出路由。对于合适的工作负载可用 Managed Service for Prometheus。用 Cloud Trace 追踪请求路径，用 Personalized Service Health 查看影响本项目的事件。改变权限或回滚其他服务前，先核实事件影响范围并保留证据。

## 给服务故障分诊，避免改错层

支持团队报告发布后出错。有两种可能：一是某个版本出现回归，二是两个版本共用的依赖出故障。选可比的时间窗口，按版本对照请求量和错误率，不要只看整个服务的汇总值。新版本流量少，几次失败就能让错误率很高，健康的稳定版却可能把问题掩盖在总数里。模拟器中的最低样本量和阈值只用于示范事件处置政策，并非 Google 默认值。

### 先收集证据，再写故障记录

记下部署时间、各版本流量权重变化，以及首次发现症状的时间。用日志确认哪里出错，用 Monitoring 衡量影响，用链路追踪验证是否有下游请求过慢。查看其他不相关的版本或项目是否出现同一问题。Personalized Service Health 可以指出相关的云服务商事件，但状态提示本身不能证明用户报告的问题与之同源。对比时间和影响范围后再结束调查。

如果只有金丝雀版本超出阈值，保留诊断数据，把流量切回稳定版。确认回滚确实改变了流量权重，并观察症状是否缓解。如果两个版本都失败，就检查共享依赖，不要把反复部署同一产物当成调试手段。金丝雀请求量太少时，在限定范围内继续采样，或运行获批的冒烟测试负载。缺少失败证据不等于成功。

### 用同样的思路分析数据与网络

重新运行云数据作业可能造成重复写入。先核查作业状态、输入、输出和被拒绝的行。恢复数据时，核实备份标识、解密权限、目标隔离情况和实际耗时是否达标。若与症状相符，可依次检查名称解析、路由、防火墙判定和 NAT 遥测。并非每个连接故障都需要放宽防火墙规则。子网地址耗尽和 NAT 端口耗尽，影响的调用群体就不同。

在 GKE 上，改自动伸缩策略前先记录调度和镜像事件，分清是服务器容量不足还是 Pod 遭到拒绝。虚拟机的基本指标无法解释问题时，启用相应的客户机遥测。告警要注明接收人、证据链接和响应动作。一份有用的响应方案应写清哪些样本或事件会改变运维人员的初步判断，以及在结束事件前如何验证恢复结果。

## 交互实验

```figure
google-44-operations
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

先重放模型服务金丝雀版本的回归故障，再重放一次共享依赖中断。记录哪些信号能区分检索慢和生成慢。比较两种情况下的处置决定，说明哪些证据会让你改判。操作手册中要包含按修订版本筛选日志的条件和一项恢复检查。

## 交付产物

以 [`outputs/operations.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/44-operating-cloud-solutions/outputs/operations.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/44-operating-cloud-solutions
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

在 [Cloud Run MCP 综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F46-cloud-run-mcp-service-capstone)中提交服务运维的验证材料。单项检查通过并不意味着获准发布。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Google Cloud 文档](https://cloud.google.com/monitoring/docs)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
