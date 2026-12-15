# 存储生命周期成本：离线决策用例。
# 课程：certifications/aws/lessons/115-storage-lifecycle-economics/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (40, 25, 4, 0, 70, 1, 2),
    (40, 25, 4, 5, 70, 1, 2),
    (20, 5, 1, 0, 70, 3, 2),
    (40, 25, 5, 0, 70, 2, 2),
    (40, 25, 6, 0, 70, 2, 2),
    (20, 5, 1, 0, 70, 2, 2),
)


def accepts(storage, retrieval, requests, early_delete, budget, restore_min, deadline_min):
    return storage + retrieval + requests + early_delete <= budget and restore_min <= deadline_min


if __name__ == "__main__":
    print("Checkpoint rollback storage — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
