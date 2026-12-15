# 计算资源采购：离线决策用例。
# 课程：certifications/aws/lessons/116-compute-purchasing/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (60, 40, 100, 25, True),
    (60, 41, 100, 25, True),
    (60, 40, 100, 25, False),
    (60, 40, 100, 0, False),
    (40, 65, 100, 0, True),
    (40, 55, 100, 70, True),
)


def accepts(fixed_spend, variable_spend, ceiling, spot_fraction, interruptible):
    return fixed_spend + variable_spend <= ceiling and (spot_fraction == 0 or interruptible)


if __name__ == "__main__":
    print("Accelerator spend and interruption — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
