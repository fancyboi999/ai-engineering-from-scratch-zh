# 多可用区高可用设计：离线决策用例。
# 课程：certifications/aws/lessons/106-multi-az-availability/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (2, 2, 2, True),
    (2, 1, 2, True),
    (1, 2, 2, True),
    (2, 2, 2, False),
    (3, 2, 2, True),
    (2, 0, 1, True),
)


def accepts(zone_a_replicas, zone_b_replicas, needed, writer_failover):
    return min(zone_a_replicas, zone_b_replicas) >= needed and writer_failover


if __name__ == "__main__":
    print("Inference zone-loss drill — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
