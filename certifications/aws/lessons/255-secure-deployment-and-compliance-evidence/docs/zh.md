# 安全部署与合规证据

> 先在模板里拦截配置错误，再检测漏网之鱼，同时保留足够新、能交给审计人员核对的证据。

**类型：** 动手构建
**语言：** Python
**前置要求：** 254 多账户治理
**预计时间：** 约 45 分钟

## 学习目标

- 通过策略即代码规则在部署前拦截不安全的基础设施代码
- 用 StackSets、Service Catalog、RAM 和 Firewall Manager 跨账户部署基线
- 要求使用标明归属、环境和数据分类的标签
- 用 AWS Config 检测并修复不合规资源
- 通过 Audit Manager 和 AWS Artifact 收集审计证据并注明日期

## 如何做决策

要求部署助手语料库和嵌入工作节点的流水线拒绝公有存储桶和暴露的管理端口。交付后保留带日期的配置证据，明确由谁修复漂移。另行评审模型应用的控制措施，基础设施合规本身并不能证明检索时的授权正确。

审计人员要求公司证明所有生产语料库存储桶都阻止公有访问并已加密，没有安全组允许从互联网接入 SSH。团队运行了一次脚本，把截图粘到文档中，通过了审核。三个月后，一个新堆栈创建了开放的安全组，直到 GuardDuty 报告发现项才有人注意到。SCS-C03 任务 6.2 要求实施安全且一致的部署策略，任务 6.3 要求评估合规性。本课把预防、检测和证据串起来。

### 部署前检查模板

运行 cfn-lint 找出无效模板，再用 [AWS CloudFormation Guard](https://docs.aws.amazon.com/cfn-guard/latest/ug/what-is-guard.html) 按策略即代码规则评估模板，例如“所有存储桶都必须阻止公有访问并默认加密”。违规时让流水线失败，例外流程要记录谁批准了什么、何时到期。实验中的 `template_violations` 对模拟模板应用三条此类规则。除非每一项违规都有获批例外，否则 `deploy_decision` 会阻止部署。Control Tower 主动式控制和 CloudFormation 钩子能在部署时提供类似检查。

### 全面部署基线

CloudFormation StackSets 能将同一堆栈部署到多个账户和区域，使用服务托管权限时，还能自动部署到目标 OU 内的新账户。AWS Service Catalog 让团队无需创建每项底层资源的权限，就能启动获批产品。AWS Resource Access Manager 可跨账户共享子网或中转网关等资源，而不必复制。AWS Firewall Manager 则能集中跨账户应用 WAF 规则、安全组策略和 Network Firewall 策略。

### 用标签标明归属和分类

只有保持一致，标签才能支持治理。要求标注负责人、环境和数据分类，将这些标签用于第 250 课的 ABAC 条件，以及成本归属和事件分派。实验会逐项报告资源缺少哪些必填标签。Organizations 标签策略可以规范标签键和值。

### 检测并修复漂移

[AWS Config](https://docs.aws.amazon.com/config/latest/developerguide/conformance-packs.html) 记录资源配置并评估规则。合规包将规则和修复操作打包，便于跨组织部署。修复时可运行 Systems Manager Automation 手册，例如移除开放的 SSH 规则；Config 评估结果会流入 Security Hub。实验的 `compliance_summary` 按规则统计合规与不合规数量，这通常是审计人员首先要看的数字。

### 保持证据有效

AWS Audit Manager 持续从 Config 和 CloudTrail 等来源采集证据，将其映射到框架内的控制项。AWS Artifact 提供 AWS 自身的合规报告和协议，涵盖第 09 课责任共担模型中 AWS 负责的一侧。AWS Well-Architected Tool 对照最佳实践评审工作负载，其中包括安全支柱。实验的 `stale_evidence` 列出证据超过示例时限的控制项。三个月前的截图就是过时证据。

## 交互实验

```figure
aws-255-secure-deployment-and-compliance-evidence
```

依次选择模拟模板变更，先预测流水线是否会阻止部署，再查看结果。对比开放 SSH 的规则、没有阻止公有访问的存储桶及拥有获批例外的变更。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例列出三项违规，阻止部署，并汇总一条规则的评估结果。修复模板，直至 `template_violations` 返回空列表。再放回一项违规，为其添加获批例外，确认部署继续。写下例外如何到期、由谁复审。记录下一次模型镜像或语料库部署将如何提供新证据，而不沿用过时审批。

## 交付产物

将[安全部署与合规证据检查表](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/255-secure-deployment-and-compliance-evidence/outputs/deployment-and-evidence-checklist.md)复制到 `learning-artifacts/aws/`，填写完整。

- 各项流水线检查使用的工具、是否阻断及例外流程
- 基线的部署方式
- 每条 Config 规则或合规包的范围、修复和通知方式
- 各控制项的证据来源、日期和负责人

使用模拟堆栈名和账户名。保持仓库内的检查表原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查合规存储桶、开放的 SSH、缺失标签、例外、合规摘要和过时证据。再测试一个已加密但没有阻止公有访问的存储桶。

## 综合项目关联

综合项目的治理部分包含本检查表。展示一条拦截过变更的模板规则、一条带修复操作的 Config 规则，以及证据包中每项控制带日期的证据。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
