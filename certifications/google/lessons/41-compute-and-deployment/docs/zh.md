# 选择并部署 Google Cloud 计算资源

> 找出工作负载的硬性要求，再选能满足这些要求的最简单的平台。

**类型：** 动手构建
**语言：** Python
**前置要求：** [40](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F40-projects-billing-and-quotas)
**预计时间：** ~55 分钟

## 学习目标

- 按需求选择虚拟机、GKE、Cloud Run、函数和 Agent Runtime
- 规划虚拟机可用性、Spot 中断容忍度、磁盘、OS Login 和实例组
- 比较 GKE Autopilot 与 Standard，验证发布目标
- 规划支持重试和幂等处理的无服务器事件流程

## 核心概念

一个 AI 团队要通过 HTTP 提供只读政策检索服务、处理新到的文档，还要评测一个对加速器和驱动设置有特殊要求的模型。先明确部署单元和依赖，再选运行时。如果团队不需要自己维护推理容器，也可以考虑托管模型端点。

先看接口和运维约束。需要控制操作系统或运行专用虚拟机 agent 时，选 Compute Engine。用实例模板配合托管实例组创建一致且能自动伸缩的副本。只有允许中断的任务才适合 Spot 虚拟机。根据需求选择可用区级或跨区复制的区域级 Persistent Disk，比较 Hyperdisk 的性能选项。通过 OS Login 让 IAM 控制 SSH 访问，使用 VM Manager 管理受支持的虚拟机群。

需要 Kubernetes API 和控制器时，选 GKE。工作负载允许时优先用 Autopilot 托管节点。如果必须自行设置 Autopilot 不支持的节点配置，就用 Standard。是否采用区域集群是可用性问题，是否采用私有集群是网络问题，这两项要另作判断。运行 `kubectl` 时核实集群上下文，并检查 Deployment 发布结果。

Cloud Run 可运行容器化的 HTTP 服务和作业，Cloud Run functions 适合以函数形式处理请求。Eventarc 能路由 Cloud Storage 和 Pub/Sub 事件，重试可能导致重复投递。如果 agent 适配 Gemini Enterprise Agent Platform 的托管执行和会话模型，可以使用 Agent Runtime（原 Vertex AI Agent Engine）。按模型与框架支持情况选择加速器，GPU 和 TPU 不能直接互换。实验用明确约束区分这些选项，不会调用云服务。

## 比较部署单元

商品目录团队的容器提供 HTTP 服务，依赖内部数据库。另一支团队维护的 Kubernetes Operator 要监听自定义资源。两边都交付镜像，运维需求却不同。只要网络、配额和请求生命周期都符合要求，目录容器就可以用 Cloud Run。控制器则依赖 API 服务器和 Kubernetes 语义。为第二个团队选择 GKE 就好，不必为了平台看起来统一，也给第一个团队引入 GKE。

### 走一遍 GKE 发布流程

构建镜像，推送至获批的 Artifact Registry 仓库，核对集群拉取镜像用的身份。在清单中写明不可变的版本信息和资源请求。获取集群凭据，核对当前上下文和命名空间，再把工作负载应用到目标集群。应用成功只代表控制平面接受了请求。还要核实 Deployment 的发布状态，查看 Pod 状态和事件，并从获准访问的客户端检查 Service。使用私有集群时，操作员可能还需处理额外的访问和网络问题。

如果使用虚拟机，先弄清应用状态保存在本地还是外部。自动伸缩器可以替换托管组中的实例，但无法保护只存在某块启动盘上的数据。把可复现的启动设置写入模板，另找位置存放必须保留的数据。要求能抵御单个可用区故障时，采用区域级实例组，检查每个区是否支持所需规格、容量是否充足。VM Manager 能管理虚拟机群，不能替代应用健康检查。

### 判断无服务器方案的取舍

两个无服务器服务，一个处理 API 请求，一个解析刚上传的对象。对 API，要根据进程及其依赖能承受的负载设置并发上限。对解析器，请求送达不代表业务处理成功；对象只创建了一次，也可能触发多次事件投递。写入持久存储时，用稳定的对象或事件标识去重。下游数据存储出现瞬时错误时，先判断是否适合重试。

练习用最强的约束确定部署目标。实际工作负载可能同时符合多种方案，请记下排除其他方案的具体条件。例如，需要托管会话的兼容 agent 可以放在 Agent Runtime 上，供外部独立调用的通用 MCP 服务器仍可在 Cloud Run 上运行。把两者绑定在一起之前，先比较各自的运维职责。

## 交互实验

```figure
google-41-compute-fit
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

为政策搜索 HTTP API、Kubernetes 训练控制器和支持检查点的批处理进程选择运行时。说明哪些条件会让面向用户的推理服务无法采用 Spot 资源。再把 API 样例改成接收 Pub/Sub 事件的函数，验证事件触发器和重试处理逻辑。

## 交付产物

以 [`outputs/compute-fit.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/41-compute-and-deployment/outputs/compute-fit.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/41-compute-and-deployment
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

在 [Cloud Run MCP 综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F46-cloud-run-mcp-service-capstone)中提交计算平台选型的验证材料。单项检查通过并不意味着获准发布。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Compute Engine 实例](https://cloud.google.com/compute/docs/instances)
- [GKE 概览](https://cloud.google.com/kubernetes-engine/docs/concepts/kubernetes-engine-overview)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
