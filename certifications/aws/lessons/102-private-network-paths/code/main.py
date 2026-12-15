# 私有网络路径：离线决策用例。
# 课程：certifications/aws/lessons/102-private-network-paths/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, True, True, True),
    (False, True, True, True),
    (True, True, False, True),
    (True, False, True, True),
    (True, True, True, False),
    (False, False, False, False),
)


def accepts(route, request_acl, reply_acl, security_group):
    return route and request_acl and reply_acl and security_group


if __name__ == "__main__":
    print("Private model download — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
