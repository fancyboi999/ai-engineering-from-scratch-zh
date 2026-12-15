# 配置网络并审核基础设施即代码

> 应用网络方案前，先沿着路由查清信任边界。

**类型：** 动手构建
**语言：** Python
**前置要求：** [40](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F40-projects-billing-and-quotas)
**预计时间：** ~55 分钟

## 学习目标

- 在自定义 VPC 中规划互不重叠的子网
- 比较 Shared VPC、对等互连、VPN 和 Interconnect
- 限定防火墙规则生效范围，选择负载均衡器覆盖范围与网络层级
- 应用变更前，审核 Terraform 或 AI 生成的计划

## 核心概念

追踪内部 agent 对嵌入（embedding）端点、检索服务和文档存储的调用。私网能连通不代表调用方有权限，服务端仍要单独检查 IAM。应用 Terraform 计划前，先为工作节点池预留子网地址空间。

Google Cloud VPC 是全局网络，子网则属于特定区域。Shared VPC 将网络管理集中到宿主项目，服务项目可以使用其子网。VPC Network Peering 连接符合条件且地址不重叠的网络，连接不具传递性。需要 IPsec 连接时用 Cloud VPN；需要专线或合作伙伴提供的连接时用 Cloud Interconnect，并设计合适的冗余。Cloud NAT 让没有外部 IPv4 地址的受支持资源访问外网，不会开通入站路径。

写清防火墙规则的来源、目的地、方向、协议、端口和适用目标，根据政策类型使用受支持的安全标记或服务账号指定目标。先定内部还是外部负载均衡器，再看覆盖范围、协议和支持的网络服务层级。Premium Tier 让更多路段走 Google 骨干网；对于支持 Standard Tier 的外部产品，该层级按区域提供服务。

用 Terraform 或 Fabric FAST 实现可重复部署。在 Kubernetes 中用 Config Connector 协调 Google 资源，用 Helm 管理 Kubernetes 发布。对 Gemini CLI、Antigravity、Cloud Assist 或 Application Design Center 给出的建议，按代码进行审核：查看变更差异，核实目标项目和政策，破坏性变更要先获批再执行。

## 追踪请求如何跨越边界

一台运维工作站请求访问私有服务名。先确认客户端所用的解析器有权查看私有 DNS 区域，再检查名称解析出的内网地址是否正确。然后沿路由追踪到服务网络，检查针对后端和指定端口的规则。私有 DNS 记录不是防火墙规则，防火墙放行也不会生成路由。请求到不了后端时，找到第一处断点比多开端口更安全。

### 按管理权选择连接方式

多个团队想共用地址规划，但只有网络团队能管理子网。这时可用 Shared VPC 分离职责。若两个独立管理的网络需要私网直连，先查地址是否重叠，再看 VPC Network Peering 能否满足拓扑要求。若另一端是本地办公室，依据加密、吞吐量、冗余和采购条件比较 VPN 与 Interconnect。画出往返路由，检查能交换哪些地址前缀。特别注意，中间 VPC 即便能到达第三个 VPC，也不会把后续建立的对等连接自动传递给其他网络。

只有私网地址的后端要下载更新时，单独追踪出站路径。对受支持的资源，Cloud NAT 允许出站访问，但不会接受外部主动发起的连接。如果后端通过私有负载均衡器服务员工，客户端需要能路由到前端并具备相应的网络可达性，并不要求每台虚拟机都有公网地址。记录谁负责 DNS、地址分配、前端访问和后端防火墙变更。

### 从运维角度审核变更

在目标项目和工作区生成执行计划，分别查看新增、更新、替换和删除。即使摘要声称只是扩容，替换也可能删除某个资源或改变地址。想清楚这会如何影响固定的 DNS 记录或下游服务。对照已知的目标状态验证生成的建议，不要轻信自动生成的解释。把审核过的计划和审批记录一起保留，执行时使用同一份变更。

发现 CIDR 重叠时，对照预留地址规划，提出一个不相交的范围。执行后检查哪些资源实际发生了变化，分别从获准访问和本应被拒绝的来源做针对性连通测试。将结果保存在发布记录中，才能区分成功配置与意外暴露。

## 交互实验

```figure
google-43-network-plan
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

给嵌入计算节点规划一个与现有服务子网重叠的子网，查看拒绝原因后换成空闲地址块。记录如何分辨端点 DNS 解析失败和连接成功后 IAM 拒绝访问。比较获批计划与未经审核、会删除现有子网的计划。

## 交付产物

以 [`outputs/network-plan.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/43-networking-and-infrastructure-as-code/outputs/network-plan.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/43-networking-and-infrastructure-as-code
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

在 [Cloud Run MCP 综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F46-cloud-run-mcp-service-capstone)中提交网络方案的验证材料。单项检查通过并不意味着获准发布。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Google Cloud 文档](https://cloud.google.com/vpc/docs/vpc)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
