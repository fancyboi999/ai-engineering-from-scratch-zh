# 在 Cloud Run 上发布需要身份验证的 MCP 服务

> 从项目配置一直演练到资源清理完毕，给发布划定明确的范围。

**类型：** 动手构建
**语言：** Python
**前置要求：** [40](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F40-projects-billing-and-quotas), [41](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F41-compute-and-deployment), [42](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F42-storage-and-data-solutions), [43](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F43-networking-and-infrastructure-as-code), [44](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F44-operating-cloud-solutions), [45](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F45-iam-and-workload-identity)
**预计时间：** ~90 分钟

## 学习目标

- 在 IAM 调用权限保护下发布已锁定版本的容器
- 验证已认证的 AI agent 能检索到当前有效的来源，却无法获取受限来源
- 设置监控和成本约束，演练回滚
- 规划并验证每项已创建资源的删除过程

## 核心概念

场景是一个用完即弃的培训项目。一个通过 MCP Streamable HTTP 提供检索的服务，供政策问答 agent 使用。只读工具 `search_policy` 返回模拟段落，附带获批的来源 ID 和版本。agent 可以据此起草回答，实验不需要调用模型、使用 GPU 或读取真实文档。发布时要用摘要锁定镜像，设置不对公众开放的 IAM 政策，分离调用方与运行时身份，把最大实例数设为正数，并准备好告警目的地和清理清单。预算通知不能封顶费用。除了项目级预算，还应限制实例数、按需设定配额，把本实验的最小实例数设为零，并限时清理。Cloud Run 的限制控制的是伸缩，不保证总支出不超过某个金额。

离线部署演练按顺序读入模拟测试框架的观察结果：未认证请求在到达服务前被拒绝；获批客户端能发现工具，能针对已知查询获得预期的来源 ID 和版本，查询受限来源时则得不到段落；回滚和清理后，计划内的资源均未残留。演练验证的是证据材料，不是实际的云部署。

### 可选：线上操作手册

1. 使用你能控制的临时项目。关联获批的结算账号，配置项目级预算和经过测试的通知渠道，启用 Cloud Run 与 Artifact Registry，并分别创建部署、调用和运行时身份。把配额设为实际可用的最小值，给实验限定时间。不要复用生产数据或凭据。
2. 从可信实现构建兼容 MCP Streamable HTTP 的检索镜像，只放入模拟段落样例。推送到 Artifact Registry 并记下镜像摘要。使用专用运行时账号部署至 Cloud Run，启用 IAM 授权，设置有限的服务级最大实例数、零个最小实例和较短的请求超时。只给调用方授予 Run Invoker。不要为了让冒烟测试通过，就授予项目级角色。
3. 确认未认证的请求会被拒绝。以获批调用方的身份获取短期 Cloud Run ID token，受众设为服务 URL，并将它用于 MCP 客户端会话。依次完成初始化、`tools/list` 和针对 `search_policy` 的 `tools/call`。验证已知查询能返回获批的来源 ID 和版本，受限来源请求则不返回段落。第二项也要用获准调用的身份测试：Cloud Run 调用关卡与文档权限检查针对的是两件不同的事。只记录响应码和模拟输出，切勿记录 token。
4. 为具体的修订版本创建错误率告警，验证通知渠道。记录各版本当前流量，演练金丝雀测试失败后如何把流量切回稳定版，再检查日志和指标是否反映了变化。
5. 删除为实验创建的服务、仓库或镜像、告警、预算、调用授权和专用账号，核对更新后的资源清单与结算视图。若为本练习创建了临时项目，按实验负责人制定的变更政策移除它。不要删除共享资源。

## 根据证据验收，而非根据计划签字

把 JSON 当作一份发布材料，假设审核人看不到你的终端。线上演练时，将每项发现关联到服务 URL 或修订版本标识，并保留观察时间。对于离线样例，通过检查只表示所提供的记录符合场景规则，并不证明这些情况真的发生在 Google Cloud 上。保留两份材料：一份原样记录失败测试的观察结果，另一份证明问题已修复。

部署后，配置了告警不代表有人能响应。验证通知发往何处，谁负责回滚。把最终资源清单和原始列表逐项对照，不要假设删除上层服务就会自动清理所有相关资源。将保留的共享依赖列为例外，注明负责人，避免下位学员误删。预算提醒和用量报告可供辅助核对，但不能证明监控、身份或镜像已经移除。

## 交互实验

```figure
google-46-mcp-release
```

从左向右拖动阶段滑块。每停在一个阶段，都想一想：要拿出什么证据才能进入下一步？

## 实践实验

复制证据材料，运行发布演练。分别模拟三次失败：IAM 绑定向公众开放、向获准调用的 agent 返回受限来源，以及清理后残留镜像仓库。提交修正后的材料、回滚证据和逐项资源清理清单。

## 交付产物

以 [`outputs/mcp-release.json`](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/46-cloud-run-mcp-service-capstone/outputs/mcp-release.json) 为起点，把修改保存到单独的 JSON 文件，方便与参考方案对照。

## 验证

在仓库根目录下执行：

```bash
cd certifications/google/lessons/46-cloud-run-mcp-service-capstone
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

将自己的 JSON 方案路径作为第一个参数传给 `code/main.py`。如果方案没有通过检查，程序会逐条列出阻塞原因并返回非零退出码。实验只使用本地数据，无需 Google 凭据。

## 综合项目关联

把项目、计算、网络、数据、运维和 IAM 决策合并成一份检索服务发布材料。演示当段落缺失或受限时，agent 如何拒绝将其用作草稿依据。将失败演练与通过验证的证据并列，便于审核者理解控制措施能发现什么问题。

## 官方资料

- [Google Cloud Associate Cloud Engineer 标准考试指南](https://services.google.com/fh/files/misc/associate_cloud_engineer_exam_guide_english.pdf)
- [Google Cloud 文档](https://cloud.google.com/run/docs/authenticating/service-to-service)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
