# MCP 服务综合项目：离线决策用例。
# 课程：certifications/aws/lessons/121-mcp-service-capstone/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/lambda/latest/dg/urls-auth.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, True, True, True, True),
    (False, True, True, True, True),
    (True, False, True, True, True),
    (True, True, False, True, True),
    (True, True, True, False, True),
    (True, True, True, True, False),
)


def accepts(iam, errors_alarm, budget, tool_ok, deleted):
    return iam and errors_alarm and budget and tool_ok and deleted


if __name__ == "__main__":
    print("RAG retrieval release — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
