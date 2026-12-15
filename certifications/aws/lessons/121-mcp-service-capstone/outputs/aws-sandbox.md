# 可选的 AWS 沙盒操作手册

先完成[离线部署](../docs/zh.md#部署本地-mcp-服务)。下列操作可能产生费用，不是必修内容，也未经真实 AWS 账户实测。请使用经批准、用完即可销毁的沙盒，并让调用方和服务位于同一账户。不要使用生产凭证、标识符、对象或流量。如果无法确认定价、调用方隔离措施和清理负责人，完成本地探测后就停下。

## 部署前

- 记录账户别名、区域、部署人、测试调用方、到期时间和预估支出上限。参照当前 AWS 定价，估算调用次数、运行时长、CloudWatch 日志和告警以及可能产生的 SNS 通知费用。
- 创建或使用经批准的 AWS 预算，将范围限定在实验账户，并在可用时使用已激活的成本分配标签。为实际支出设置较低的通知阈值，如需确认收件人，请完成确认。账单数据和标签可能延迟生效。不要只靠告警，还要固定测试请求次数、设置较短的运行超时时间，并事先约定定时清理的时间。
- 维护一份实验专属资源清单。不要移除共享角色、通知主题、预算或日志。

## 部署与授权

1. 在 Lambda 中选择受支持的 Python 运行环境，创建一个基于 zip 的函数。压缩包根目录只放 [service.py](../code/service.py)。上传后将处理程序设为 `service.lambda_handler`。只使用模拟数据。设置较短的超时时间并限制预留并发量。无需 VPC、数据库、应用通配符权限或 AWS SDK 调用。
2. 使用信任 `lambda.amazonaws.com` 的专用执行角色。提前创建相应的 CloudWatch 日志组并设置较短的保留期。仅授予执行角色在该组的日志流上执行 `logs:CreateLogStream` 和 `logs:PutLogEvents` 的权限，不要授予调用 AWS 管理 API 的权限。
3. 为[函数 URL 配置 AWS_IAM](https://docs.aws.amazon.com/lambda/latest/dg/urls-auth.html)，不要使用 `NONE`。仅针对该函数向测试调用方授予 `lambda:InvokeFunctionUrl`，条件是 `lambda:FunctionUrlAuthType` 等于 `AWS_IAM`。再单独授予对该函数的 `lambda:InvokeFunction` 权限，条件是 `lambda:InvokedViaFunctionUrl` 为真。检查自动生成的函数资源策略是否存在意外授权。公网可以路由到函数 URL，保护调用的是 IAM 授权检查，而不是地址难以猜测。
4. 使用经批准的 [SigV4 签名工具](https://docs.aws.amazon.com/lambda/latest/dg/urls-invocation.html)，向 `https://<function-url>/mcp` 发送与[本地探测程序](../code/probe.py)相同的 JSON RPC 交互请求。使用专用调用方的临时凭证，在函数所在区域为 Lambda 签名。每个请求都要在正文和请求头最终确定后再签名。不要在公开证据中记录授权头、会话 token、已签名请求或真实终端节点标识符。只支持 OAuth 的通用 MCP 客户端没有签名客户端或适配器就无法调用这个 URL。

## 观测与验证

- 为初始化、通知、工具发现以及参数为 `{"query":"restore index snapshot"}` 的 `retrieve_context` 调用分别签名并执行，记录状态码和来源为 `rollback` 的片段。确认 `{"query":"volcano"}` 不会返回匹配的上下文。发送一个未签名请求，验证 IAM 将其拒绝，并确认它不会显示为成功的工具调用。
- 在 CloudWatch 中观察目标函数的 `Invocations`、`Duration`、`Errors` 和 `Throttles`。为该函数的 Lambda `Errors` 指标创建告警，例如通过受控的 CloudWatch 告警状态测试，检查通知能否送达经批准的收件人。MCP 返回结构化拒绝信息不属于 Lambda 运行时错误。若后续需要监控工具输入被拒绝的情况，另加一个取值范围受限的指标，不要记录工具参数。
- 确认预算金额、范围和通知配置。不要为了触发通知而故意产生额外费用。要区分配置好了预算与确实观察到通知送达。

## 清理与核对

1. 删除函数 URL 和专属调用授权，再删除函数。角色和内联策略、日志组、告警、可选的 SNS 主题和订阅及预算，都只删除实验专属的部分。
2. 对照实验清单，在正确的账户和区域重新列出资源，包括在各自适用的范围内检查 IAM 和 Budgets。要确认函数和 URL 都已不存在，不能只看未经授权的请求是否失败。记录时间戳以及有意保留的共享资源例外。发出删除请求不等于已确认删除。
3. 等预计的账单报告延迟过去后，再次核对账单。稍后出现的费用可能来自清理前的操作，要按时间和服务将其与仍在新增的用量区分开。
