# 网络成本模型：离线决策用例。
# 课程：certifications/aws/lessons/118-network-cost-models/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-pricing.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (100, 10, 2, 20, 4, 200),
    (100, 11, 2, 20, 4, 200),
    (100, 10, 2, 21, 4, 200),
    (100, 10, 2, 0, 4, 200),
    (210, 0, 2, 0, 4, 200),
    (60, 10, 2, 30, 4, 200),
)


def accepts(fixed, regional_gb, regional_rate, nat_gb, nat_rate, ceiling):
    return fixed + regional_gb * regional_rate + nat_gb * nat_rate <= ceiling


if __name__ == "__main__":
    print("Training dataset transfer — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
