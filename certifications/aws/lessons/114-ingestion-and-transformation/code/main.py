# 数据摄取与转换：离线决策用例。
# 课程：certifications/aws/lessons/114-ingestion-and-transformation/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/streams/latest/dev/introduction.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (24, 10, 14, True),
    (24, 11, 14, True),
    (24, 10, 14, False),
    (23, 10, 14, True),
    (25, 10, 14, True),
    (12, 11, 0, True),
)


def accepts(retention_h, outage_h, catchup_h, can_replay):
    return can_replay and retention_h >= outage_h + catchup_h


if __name__ == "__main__":
    print("Inference telemetry replay — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
