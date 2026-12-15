# 身份与合规证据

> 一次策略变更可能让训练数据存储桶暴露在外。要找出变更主体、检查合规情况，并判断信任边界之外是否有主体能读取语料。

**类型：** 动手构建
**语言：** Python
**前置要求：** Systems Manager 与分阶段发布
**预计时间：** 约 35 分钟

## 学习目标

- 结合题中给出的运行条件解释IAM、CloudTrail、Config 与威胁检测。
- 区分观测结果和由此得出的决策。
- 运行结果可复现的决策模型，测试一种边界情况。
- 记录范围明确的操作、停止条件和独立验证方式。

## 分析运维信号

用 CloudTrail 追踪策略变更，用 AWS Config 对照规则检查记录的配置，用 IAM Access Analyzer 分析外部访问权限。GuardDuty 的发现不等于泄露证据，不要把训练样本写进事故记录。

CloudTrail 活动记录和 Config 配置历史回答的是互补的问题。先对齐事件时间戳和配置采集时间。Config 对受支持的资源执行规则评估；单凭不合规结果，无法断定存在攻击者、确定调用方，甚至不能确定最早受影响的时刻。修复操作会改变现状，先保存相关背景信息。

访问判定取决于实际请求和多层策略。显式拒绝优先于适用的允许规则。Organizations 中的服务控制策略限制适用的成员账户主体的权限，并不授予权限。IAM Access Analyzer 可以发现访问权限问题，例如受支持的资源向设定的信任区域之外授予访问权。

GuardDuty 发现威胁；Inspector 评估受支持工作负载中的漏洞；Macie 发现 S3 中的敏感数据；Security Hub 集中展示安全发现和安全态势。要分清检测、汇总和预防。先对受影响的身份或资源进行初步排查，收集证据，再选择对业务干扰最小的可用遏制措施。

## 交互实验

```figure
aws-207-identity-and-compliance-evidence
```

在选择选项前，先写下预期的具体判定。对比前两个场景，再选择最后一个。说明保持其他输入不变时，改变哪一项输入就会让你的判断发生变化。用下表将每个场景对应到本地用例及判定结果。这些值都是模拟数据，并非从 AWS 账户中提取。

| 场景 | 输入（按函数参数顺序） | 本地结果 |
|---|---|---|
| 谁修改了训练数据桶的策略 | `["who changed it"]` | CloudTrail |
| 语料桶是否符合规则 | `["is it compliant"]` | Config |
| 外部主体能否访问语料 | `["is access external"]` | IAM Access Analyzer |
| 训练角色的行为是否可疑 | `["is behavior suspicious"]` | GuardDuty |
| 训练数据变更是否安全 | `["was it safe"]` | clarify the question（明确问题） |

事故处理中的决策可能是暂定的。如果两项观测结果互相矛盾，保留双方证据，并解释什么情况会让你改变决策。交互图每次只展示一个判定。你仍需指出，事故中哪些实测结果能支撑当前选择的输入值。

## 实践实验

在本课目录运行 Python 示例，无需凭证、SDK、网络连接或 AWS 资源。程序会按上表顺序打印函数对各个模拟用例的输出。请在 `code/main.py` 中查看 `decide` 函数声明，确认输入参数的名称和顺序。

```bash
python3 code/main.py
python3 -m unittest discover -s code/tests -v
```

绘制时间线：CloudTrail 记录 KMS 策略更新，稍后 Config 评估规则，某工作负载解密失败。各条记录回答不同问题。先确认 API 事件的范围，不要把出现在时间线上的所有人都当成变更执行者。原始证据和修正后的配置应分别保存。

某项资源供已获批准的合作伙伴使用，却出现了外部访问发现。决定是否关闭该问题前，先写清合作伙伴的信任边界和相关策略语句。不能仅凭这一发现断定对方确实使用过这项访问权限。

在练习副本中添加自己的用例，每次只改变一个输入。运行前写明预期判定；如果只是将实测结果抄进断言，测试就无法验证你的推理。再用第二个用例记录模拟器有意不评估的内容。

## 交付产物

以[决策记录](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/207-identity-and-compliance-evidence/outputs/decision-record.md)为模板，在 `learning-artifacts/aws/` 下保存自己的副本，用模拟标签指代资源。写明每项观测的单位、时间窗口和范围。如果用例建议先调查而不是直接操作，请注明哪项观测结果必须发生什么变化，才能批准操作。

评审者应能据此分清哪些操作已执行、哪些被否决、是否需要撤销某项变更。为临时变更指定负责人和到期或复审时间。练习记录中不得保存凭证、真实账户标识符、客户数据或私有日志。

## 验证

重新运行测试，将自定义用例的结果与预期判定和原有用例对照。然后站在接班人的角度阅读自己的交付产物：不用请上一位运维人员重新排查，能否看出假设的故障原因并验证恢复情况？把「看起来没问题」等模糊结论换成可观测的检查项和时间窗口。如果某个看似合理的操作没能解决报告中的问题，也要保留这个反例。

## 综合项目关联

在[事故处理综合项目](https://aiengineeringfromscratch.com/lesson?path=certifications/aws/lessons/219-cloudops-incident-capstone)中使用本课的决策记录。完整的交接材料应涵盖证据、回滚方案、工作负载恢复情况，以及能代表受影响客户端的检查。宣布问题解决前，先综合评估本课的信号和事故中的其他证据。

## 资料来源

参阅官方 [SOA-C03 考试领域 4](https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/sysops-administrator-associate-03-domain4.html)。本课示例、决策和练习题由社区独立编写，与 AWS 无关，未复刻考试材料。
