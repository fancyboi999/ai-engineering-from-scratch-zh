# 提供模型服务、扩缩容与回滚

> 在切换流量前，测试推理容量和发布安全性。

**类型：** 动手构建
**语言：** Python
**前置要求：** [扩展训练规模并调优模型](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F83-training-systems-and-tuning&track=google-pmle)
**预计时间：** ~55 分钟

## 学习目标

- 选择批量预测或在线服务
- 打包模型，结合 Model Registry 固定预处理版本
- 估算在线容量并保护端点访问
- 用金丝雀发布和回滚控制风险，不把它们与 A/B 测试混为一谈

## 核心概念

支付团队要在授权付款前对每次结账评分；财务团队则在夜间重新计算下一周的风险报表。前一条路径需要低延迟的同步推理，后一条可以批量预测，一次处理更多行，并异步处理部分失败。如果 Agent Platform 托管推理支持的服务契约和运维方式符合要求，可以使用它。对容器化负载，如果运行时和请求限制适用，就用 Cloud Run；如果团队所需的编排能力超出托管服务契约的范围，则可以用 GKE 获得更多控制权。常见框架可能已有预构建容器支持；需要平台尚不支持的算子、依赖或预处理时，再用自定义容器。

在 Agent Platform Model Registry 中管理训练产物的版本，固定容器与输入转换的版本，并分别验证端点的身份认证和网络连通性。私有端点只面向经批准的私有连接路径提供服务，但网络可达不代表调用者拥有调用权限。重放请求，验证预处理和后处理；记录模型与特征版本，不要将敏感输入复制到日志中。如果在线请求需要从特征库关联特征，先定义数据过期的标准，再测试模型如何应对找不到键的情况。只有排队延迟仍可接受时，提高批量处理的吞吐量才有意义。所有副本共用的上游系统如果成了瓶颈，再加副本也无法解决。

做容量规划时，用贴近实际的请求载荷和到达模式，在尾延迟达到目标的条件下测量单个副本的吞吐量。用这个实测值估算副本数量下限，为故障和扩容滞后留出余量，并测试冷启动。金丝雀发布的目的是限制发布风险：只接入少量流量，提前设定延迟、错误和质量代理指标的停止条件。A/B 测试则是为了控制分组方式，并对结果进行统计推断。两者都可以用流量分配实现，但金丝雀运行正常并不能证明业务指标有提升。测试新版本期间，应保留旧的模型产物、预处理逻辑和回滚路径。在认定回滚安全前，还要检查与客户端和下游服务的契约兼容性。

### 复核决策和证据

首先明确旧版本的接口契约，不要假设新模型出了问题一定能顺利切回去。金丝雀发布必须能查询版本标识，并提供足够的遥测数据，让运维人员能在两组中比较同类请求。事先决定样本量不足时怎么办：维持小流量继续观察，和宣布一切正常是两回事。如果故障影响范围会超过服务可承受的限度，就不宜为了凑样本而继续放量。

样例从每个副本的实测吞吐量中扣除一定比例作为预留容量，并不是在需求量上加同样的百分比。恰好接近容量边界时，这两种算法会给出不同结果。样例假定各副本能力一致，而且已测得目标条件下的服务速率。真实测试要让并发量、请求大小以及带版本的输入路径都能代表高峰流量。测量扩容多久才能追上需求，并测试在部署期间损失一个副本会不会让服务跌破容量下限。

## 交互实验

```figure
google-84-serving
```

用阶段滑块从**打包**依次走到**回滚**。在**压测**阶段，列出输入证据，并说明什么情况会阻止你继续。把答案与最后一个阶段比较。只检查输入的步骤，不能单独批准生产变更。

## 实践实验

根据实测负载估算所需的最少副本数。分别提高峰值需求和尾延迟；为应付前者补足副本后，确认后者仍能阻止新版本晋级。

如果瓶颈来自外部特征查询而不是模型使用的 CPU，压测方案要怎么调整？举出一种平均延迟正常时仍可能被掩盖的事故。

先运行参考场景。保存两个变体：一个保持原决策不变，另一个改变决策。每个变体都要在执行前写下预期结果和理由。若输出不符，检查是样例中的哪个字段左右了决策。不要为了让测试通过就改掉预期。

## 交付产物

以 [serving.json](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/google/lessons/84-inference-scaling-and-rollout/outputs/serving.json) 为参考，复制一份来做练习，不改动原件。把预期结果和理由保存在自己的产物旁边，方便审核人区分实测事实和简化假设。

## 验证

在仓库根目录下执行：

```bash
python3 certifications/google/lessons/84-inference-scaling-and-rollout/code/main.py
python3 -m unittest discover -s certifications/google/lessons/84-inference-scaling-and-rollout/code/tests -v
```

要运行自己的场景，将相应的 JSON 文件作为脚本的第一个参数。命令以 JSON 输出决策依据。它只使用本地样例和 Python 标准库，不签名请求，不发送数据，也无法验证任何线上 Google Cloud 服务或权限。

## 综合项目关联

在发布材料中附上金丝雀发布的保护条件、回滚目标和输入版本契约。[继续学习发布综合项目](https://aieng-zh.cn/lesson?path=certifications%2Fgoogle%2Flessons%2F87-ml-release-capstone&track=google-pmle)。

## 官方资料

- [Google Cloud Professional Machine Learning Engineer 考试指南（2026 年 6 月 1 日）](https://services.google.com/fh/files/misc/professional_machine_learning_engineer_exam_guide_english_new.pdf)
- [Google Cloud product or certification 文档](https://cloud.google.com/vertex-ai/docs/predictions/overview)

这是社区独立编写的课程，与 Google 无隶属关系，也未获得 Google 的认可、赞助或授权。
