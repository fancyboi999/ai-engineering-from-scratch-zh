# 网络安全控制

> 安全组记得已有连接，网络 ACL 不记得。多数网络排查都从这个差别开始。

**类型：** 动手构建
**语言：** Python
**前置要求：** 245 边缘防护与 AWS WAF
**预计时间：** 约 45 分钟

## 学习目标

- 按规则编号依次评估网络 ACL 条目，处理隐式拒绝
- 解释无状态网络 ACL 为什么需要临时返回端口规则
- 引用源安全组构建分层访问
- 对照允许的流量清单发现分段违规
- 按需求选择混合连接和检查措施

## 如何做决策

跟踪检索客户端连接隔离推理端点的过程。对无状态的网络 ACL 分别标明请求端口和返回端口，再解释为什么同一响应在有状态的安全组中不需要对应的反向规则。

团队把推理 API 层移入一个使用自定义网络 ACL 的子网，允许入站和出站 443，以为 HTTPS 就能用了。结果客户端超时，安全组却没问题。症结在于响应：它从服务器发往客户端的临时端口，例如 50123，而出站 ACL 只允许 443。SCS-C03 任务 3.3 要求设计网络安全控制并排查问题。这项任务的多数失误源于混淆有状态和无状态的行为。

### 安全组有状态

[安全组](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)只包含允许规则，并且跟踪连接，所以已获准请求的响应流量会自动放行。规则可引用另一安全组作为来源，无需列出 IP 地址就能表达“数据库的 5432 端口只接受应用层访问”。实验的 `security_group_allows` 检查端口和源安全组。

### 网络 ACL 无状态，按顺序评估

[网络 ACL](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html) 在子网边界生效，包含带编号的允许和拒绝条目。从最小编号开始依次评估，首个匹配条目决定结果；若全部不匹配，末尾的默认条目会拒绝。由于它无状态，返回流量需要单独的规则。服务器响应客户端时，出站 ACL 必须允许客户端使用的临时端口范围。实验的 `inbound_flow` 先检查入站 ACL，再看安全组，最后检查出站 ACL 对客户端端口的规定，报告首个拦截点。

编号较小的拒绝条目会优先于后面的允许条目。网络 ACL 因而适合像第 244 课那样，快速阻止特定地址段以遏制事件，却不适合配置精细的应用规则。

### 按层分段

把允许的流量写成来源和目标对，如 Web 层到应用层、应用层到数据库层，再对比实际流量。实验的 `segment_violations` 列出未获准的流量，如 Web 层直连数据库层。数据层使用无互联网路由的隔离子网，东西向规则引用安全组。若南北向或跨 VPC 流量需要有状态检查、域名过滤或入侵防御，使用 [AWS Network Firewall](https://docs.aws.amazon.com/network-firewall/latest/developerguide/what-is-aws-network-firewall.html)。

### 审慎连接混合网络

AWS Site-to-Site VPN 在互联网上提供 IPsec 加密隧道。AWS Direct Connect 提供专用连接，默认不加密；需要加密时，可在支持的连接上启用 MACsec，或在其上运行 VPN。AWS Verified Access 对每次请求评估身份和设备安全状态，让用户无需网络层 VPN 也能访问应用。

### 查找不必要的访问路径

Network Access Analyzer 能发现符合自定义范围的网络路径，例如从互联网到数据库子网的任何路径。Amazon Inspector 报告 EC2 网络可达性。变更后运行这些工具，把所有意料之外的路径当作发现项处理。

## 交互实验

```figure
aws-248-network-security-controls
```

依次选择模拟流量，先预测会被哪项控制拦截，或者是否成功，再查看结果。比较缺少临时端口规则、安全组引用了错误来源和正常路径。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例首先报告响应被拦截，添加允许 1024 到 65535 端口的出站条目后流量通过，最后列出 Web 层直连数据库的违规。在入站 ACL 中添加编号为 90、拒绝端口 443 的条目，预测结果。然后将安全组来源改为 `web-sg` 并重跑。

写下为阻止 Web 层直连数据库应修改哪项控制，说明为什么选这一层。

## 交付产物

将[网络流量评审表](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/248-network-security-controls/outputs/network-flow-review.md)复制到 `learning-artifacts/aws/`，填写完整。

- 各条必需流量在每层的判定
- 各层的分段表
- 混合链路选择及加密方式
- 发现的一条不必要路径及修复方式

使用模拟 CIDR 和组名。保持仓库内的评审表原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查规则编号顺序、隐式拒绝、安全组来源匹配、临时返回端口被阻、正常路径和分段违规。再测试入站 ACL 拒绝安全组已允许端口的情况。

## 综合项目关联

综合项目的基础设施部分包含网络流量评审。展示各条必需流量经过的控制层、分段表，以及分析工具发现后由你关闭的路径。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
