# 传输中数据评审表

| 路径（客户端到服务） | 加密 | 最低 TLS 版本或协议 | 私有路径（端点、PrivateLink、Client VPN、Verified Access） | 如何强制执行 | 必须失败的测试 |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## 存储桶策略条件

- 是否设置 aws:SecureTransport 拒绝规则：
- aws:SourceVpce 或 aws:SourceVpc 条件：

## 端点策略

- 端点允许的存储桶或资源：
- 可防止的数据外泄场景：
