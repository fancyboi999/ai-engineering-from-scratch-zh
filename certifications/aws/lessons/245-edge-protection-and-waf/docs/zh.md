# 边缘防护与 AWS WAF

> Web ACL 像一段按顺序执行的程序：首个匹配的终止操作决定结果。如果源站敞开，边缘防护也会失去意义。

**类型：** 动手构建
**语言：** Python
**前置要求：** 240 SCS-C03 考纲与学习计划
**预计时间：** 约 45 分钟

## 学习目标

- 按优先级评估 AWS WAF 规则，区分终止与计数操作
- 根据威胁模型选择 Web ACL 默认操作
- 用速率规则应对单一来源的请求洪峰
- 防止直接访问 CloudFront 后方的 S3 和负载均衡器源站
- 判断何时值得为 Shield Advanced 支付高于 Shield Standard 的费用

## 如何做决策

在草稿生成 API 前设置速率控制，因为突发请求也会消耗推理令牌。确认合作伙伴规则和速率规则的优先级符合预期，测试源站是否禁止绕开获批的边缘路径直接访问。按租户控制成本应使用应用配额，不要把 WAF 当成账单上限。

团队把应用放在 Amazon CloudFront 后面并附加 AWS WAF Web ACL。合作伙伴 IP 集合的放行规则优先级为 20，基于速率的拦截规则为 10。一次事件中，合作伙伴地址向草稿端点发送大量请求。团队以为放行规则会优先，结果速率规则先拦截了请求。与此同时，攻击者绕开 CloudFront，直接向未配置 Web ACL 的负载均衡器 DNS 名称发送请求。SCS-C03 任务 3.1 要求设计、实施网络边缘服务的安全控制并排查问题。这两处失误都出在边缘设计上。

### 规则按优先级执行

[AWS WAF](https://docs.aws.amazon.com/waf/latest/developerguide/what-is-aws-waf.html) 按优先级从数字最小的规则开始评估 Web ACL。匹配 Allow 或 Block 等终止操作时，评估停止并执行该操作。Count 记录匹配后继续评估。CAPTCHA 和 Challenge 要求客户端先提供证明才放行。实验中，没有有效令牌的请求停在该规则；带有效令牌的请求则继续，效果如同只做计数。若没有规则终止评估，就执行 Web ACL 的默认操作。

实验的 `evaluate` 按上述逻辑模拟四种匹配：IP 集合、路径前缀、速率计数和请求头检查。返回结果包含终止规则和仅计数的规则。安全测试新规则的方法是先以 Count 部署，复查它会匹配哪些请求，再切换到 Block。

### 慎选默认操作

公有应用通常默认 Allow，再用 Block 规则拦截已知恶意模式，常见来源是 AWS 托管规则。内部或合作伙伴专用 API 则可默认 Block，再用 Allow 放行已知来源。写清选择理由，让评审人能预测未匹配请求的结果。

### 基于速率的规则

速率规则在一个时间窗口内按聚合键（如源 IP）统计请求，超过限制就执行操作。它能减缓少量来源的请求洪峰，但不是完整的 DDoS 防护；网络层大流量攻击由 AWS Shield 应对。所有 AWS 客户都会自动获得[Shield Standard](https://docs.aws.amazon.com/waf/latest/developerguide/shield-chapter.html)，无需额外付费。Shield Advanced 增加特定资源防护、Shield 响应团队支持及攻击期间的扩容费用保护。当攻击造成的停机损失或扩容账单可能超过订阅费用时，可选择 Advanced。

### 封闭源站

边缘控制只对经过边缘的流量生效。对于 S3 源站，使用 CloudFront [源站访问控制](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)并让存储桶策略只允许指定分配访问，防止直接读取。启用源站访问控制并不会自动撤销存储桶策略仍授予的公有访问，所以实验检查这两项。对于应用型负载均衡器源站，把安全组限制在 CloudFront 面向源站的托管前缀列表内，再让 CloudFront 添加自定义请求头，由负载均衡器或其 Web ACL 核验。仅靠前缀列表不够，因为所有 CloudFront 分配都会使用这些地址。实验的 `origin_exposure` 会按源站类型列出缺口。

SCS-C03 指南在这项任务下还列出 CloudFront 安全标头、CORS 配置和 AWS IoT 策略。思路相同：说明允许和拒绝什么请求，再分别测试。

## 交互实验

```figure
aws-245-edge-protection-and-waf
```

依次选择请求，先预测哪条规则决定结果，再查看答案。比较合作伙伴未超限的请求、同一请求超限后的结果，以及只命中 Count 的请求。Web ACL 是模拟的。

## 实践实验

在本课目录下运行示例：

```bash
python3 code/main.py
```

示例中，合作伙伴的请求洪峰被速率规则拦截，过程中管理路径规则也记了一次数。把合作伙伴放行规则的优先级改为 1，先预测再重跑。优先级必须唯一，和 AWS WAF 一样，`evaluate` 会拒绝两条规则优先级相同的 Web ACL。接着决定草稿 API 实际应采用的顺序，以及获批伙伴是否应豁免速率限制。最后为负载均衡器源站加入 `secret_header_checked=True`，确认 `origin_exposure` 不再返回缺口。

## 交付产物

将[Web ACL 评审表](https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/certifications/aws/lessons/245-edge-protection-and-waf/outputs/web-acl-review.md)复制到 `learning-artifacts/aws/`，填写完整。

- 每条规则的优先级、匹配条件、操作、测试请求和预期结果
- 默认操作及理由
- 各类源站的防护状态
- 选择哪种 Shield 方案及理由

IP 地址请使用 `198.51.100.0/24` 等文档专用网段。保持仓库内的评审表原样。

## 验证

```bash
python3 -m unittest discover -s code/tests -v
```

测试检查优先级顺序、Count 不终止评估、默认操作、源站请求头规则、未启用源站访问控制的 S3 源站，以及防护完整的负载均衡器源站。再写一个两条终止规则都匹配的测试，确认数字较小者优先。

## 综合项目关联

综合项目的基础设施部分包括边缘评审。用本课产物展示 Web ACL 的顺序、如何先用 Count 测试每条规则，以及如何禁止直接访问源站。

本课程由社区独立制作，与 AWS 无隶属关系，也未获其背书、赞助或授权。
