# 架构决策：离线决策用例。
# 课程：certifications/aws/lessons/100-architecture-decisions/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (2, True, True),
    (1, True, True),
    (3, False, True),
    (2, False, False),
    (3, True, False),
    (3, True, True),
)


def accepts(zones, resident, managed):
    return zones >= 2 and resident and managed


if __name__ == "__main__":
    print("Inspection inference — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
