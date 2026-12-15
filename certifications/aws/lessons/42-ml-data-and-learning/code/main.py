# 数据、标签与学习范式
# Lesson: certifications/aws/lessons/42-ml-data-and-learning/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 1.
# 离线决策模型，并非 AWS API 或服务模拟器。


def leaked_entities(train_ids, test_ids):
    return sorted(set(train_ids) & set(test_ids))


def main():
    print("Leaked entities:", leaked_entities(["a", "b"], ["c"]))


if __name__ == "__main__":
    main()
