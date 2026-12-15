# 键值存储与缓存：离线决策用例。
# 课程：certifications/aws/lessons/112-key-value-and-cache/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (400, 20, 5, 100),
    (400, 40, 5, 100),
    (400, 10, 2, 100),
    (500, 20, 5, 100),
    (501, 20, 5, 100),
    (200, 50, 5, 100),
)


def accepts(total_writes, hot_share_percent, partitions, per_partition_max):
    return max(total_writes * hot_share_percent, total_writes * 100 / partitions) <= per_partition_max * 100


if __name__ == "__main__":
    print("Prediction partition load — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
