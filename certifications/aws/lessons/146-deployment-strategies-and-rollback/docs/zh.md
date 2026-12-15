# 安全切换流量与自动回滚

> 先让少量请求用上新版本。发现异常时，由告警触发回滚，不必等凌晨三点的值班人员手动处理。

**类型：** 动手构建
**语言：** Python
**前置要求：** 145 用基础设施即代码与 CodePipeline 发布应用、144 构建容器镜像并部署到 ECS 和 EKS
**预计时间：** 约 45 分钟

## 学习目标

- 将 CodeDeploy 的金丝雀、线性、一次性部署配置展开为流量时间表
- 估算告警触发回滚前有多少流量到达错误版本
- 按需求选择蓝绿、金丝雀、线性或滚动发布
- 指出 CodeDeploy 和 CloudFormation 的自动及手动回滚路径

## 如何做决策

RAG 助手的新版问答函数换了模型，也重写了 prompt。它的延迟更高，还有 2% 的问题会收到客户端无法渲染的错误 JSON。若一次性全量发布，所有用户都将直接面对这次回归。若先让 10% 的流量试用五分钟，并监控错误和 p99 延迟，发现异常后 CodeDeploy 就能自动切回旧版本，只让部分流量短暂受影响，无需手动打开控制台。模型和 prompt 的改动也要像代码一样分阶段发布，因为某些错误只有碰到真实问题才会显现。

### 版本、别名和加权路由

Lambda 版本是代码和配置的不可变快照。`live` 等别名指向一个版本，也能按权重在两个版本间分配流量。AWS CodeDeploy 可随时间调节 Lambda 权重，也能在负载均衡器后的 Amazon ECS 蓝绿任务集之间转移流量。API Gateway 可在阶段上设置金丝雀发布，Elastic Beanstalk 则支持滚动部署、不可变部署和流量拆分。

### 预定义配置

上游于 2026 年 12 月核对的 [CodeDeploy 部署配置页](https://docs.aws.amazon.com/codedeploy/latest/userguide/deployment-configurations.html) 列出了以下 Lambda 配置：

| 配置 | 行为 |
| --- | --- |
| `CodeDeployDefault.LambdaCanary10Percent5Minutes`（另有 10、15、30 分钟） | 先切 10%，间隔结束后再切其余 90% |
| `CodeDeployDefault.LambdaLinear10PercentEvery1Minute`（另有 2、3、10 分钟） | 每隔指定时间再切 10%，直到 100% |
| `CodeDeployDefault.LambdaAllAtOnce` | 立即切换 100% |

ECS 对应的配置有 `ECSCanary10Percent5Minutes`、`ECSCanary10Percent15Minutes`、`ECSLinear10PercentEvery1Minutes`、`ECSLinear10PercentEvery3Minutes` 和 `ECSAllAtOnce`。使用网络负载均衡器时只支持一次性切换。也可以自定义金丝雀和线性配置。演示会把配置名展开为由分钟数和百分比组成的时间表，第一次切换在第 0 分钟。

### 钩子和告警

Lambda AppSpec 文件中可指定 `BeforeAllowTraffic` 和 `AfterAllowTraffic` 钩子函数运行验证。例如，向新版本发送十个已知问题，逐个检查回答能否解析，是否引用了检索段落。钩子失败会停止部署。为部署组关联 CloudWatch 告警，开启告警触发或部署失败时的自动回滚。

对 AI 函数，要监控用户实际感受到的异常：错误率、p99 延迟、模型限流和答案解析失败占比等自定义指标。ECS 蓝绿部署还提供 `AfterAllowTestTraffic` 等钩子，让你在切换生产流量前通过测试监听器验证绿色任务集。

### CodeDeploy 以外的回滚

CloudFormation 更新失败后会自动回滚栈。还可设置回滚触发器，在更新后的监控期内由指定告警触发回滚。手动回滚就是重新部署旧版本或恢复别名此前的指向。保留旧制品及摘要，否则真要抢时间时还得重新构建。

### 如何选择策略

| 需求 | 策略 |
| --- | --- |
| 先让少量用户试用，再一次切换其余流量 | 金丝雀 |
| 稳定增加流量，每一步之间做检查 | 线性 |
| 保持旧环境完整，便于立即切回 | 蓝绿 |
| 分批替换实例或任务，不额外准备第二套环境 | 滚动 |

### 模型的限制

时间表不计入钩子的运行耗时，流量影响估算假定请求均匀到达。

## 交互实验

```figure
aws-146-deployment-strategies-and-rollback
```

对每种配置，预测第 3 分钟触发告警时有多少比例的流量在使用新模型。再为面向客户的助手选择一种模型升级配置，说明理由。

## 实践实验

进入本课目录，在本地运行演示：

```bash
python3 code/main.py
```

演示展开三种配置，分别模拟第 3 分钟触发告警的结果，并为四种需求推荐策略。把告警改到第 6 分钟重跑。再展开 `LambdaLinear10PercentEvery3Minutes`，计算何时达到 100%。

所有实验都在本地完成。改动参数前，写下输入、预期结果和判断依据。运行后把实际结果与预测对照。如果两者不同，先判断是自己理解有误，还是简化模型没有覆盖这种情况。这里使用固定的合成样例，相同输入再次运行应得到相同结果。

## 交付产物

把[发布计划模板](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/146-deployment-strategies-and-rollback/outputs/release-plan.md)复制到 `learning-artifacts/aws/dva/`，另选一个模拟场景填写，不要照抄默认演示。记录以下信息：

- 策略、部署配置及选择理由
- 流量时间表和首次检查前的最大受影响比例
- 钩子、告警和自动回滚设置
- 手动回滚步骤和应恢复的旧制品

把填好的文件交给同伴，不做口头说明。请对方仅凭书面输入复现一个结果，指出哪些假设不得不靠猜测，再把这些假设补进文件。不要包含账号标识、凭据、客户数据或从真实考试复制的内容。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

默认输出三张时间表，分别在 10% 和 40% 时回滚。`LambdaAllAtOnce` 显示已完成，因为仅在第 0 分钟切换一次，早于告警。程序还给出每种需求对应的策略。测试检查时间表长度、已经完成的情况，以及未知配置名。

如果输出不符，先恢复原始样例，再逐个修改字段，直到找到改变结果的输入。完成本课测验，选出最容易误选的一项，在交付记录旁用一句话解释它为什么不合适。

## 综合项目关联

综合项目通过 Lambda 金丝雀发布模型和 prompt 改动，配合错误与延迟告警以及自动回滚。记录部署配置、告警和实际演练的回滚过程。

本地模型只能验证你的推理，不能证明云端部署的行为完全相同。若以后要做可选的线上实验，请先核对最新 AWS 文档，另行取得授权、设好支出上限并规划好资源清理步骤，再创建资源。

## 考纲对应

本课练习 [DVA-C03 官方考试指南](https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html) 中的以下公开技能：

- 技能 3.3.4：用 AWS CodeDeploy 部署应用修订版本
- 技能 3.3.6：实施蓝绿、金丝雀和滚动部署
- 技能 3.3.7：用 CloudFormation 与 CodeDeploy 自动或手动回滚

本课程由社区独立编写，与 AWS 无隶属关系，也未获其背书、赞助或授权。
