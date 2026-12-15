# 联合身份与角色：离线决策用例。
# 课程：certifications/aws/lessons/101-federation-and-roles/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, True, False, 15),
    (False, True, False, 15),
    (True, False, False, 15),
    (True, True, True, 15),
    (True, True, False, 0),
    (True, True, False, 1),
)


def accepts(trusted, action_allowed, denied, remaining_minutes):
    return trusted and action_allowed and not denied and remaining_minutes > 0


if __name__ == "__main__":
    print("Model rollout role — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
