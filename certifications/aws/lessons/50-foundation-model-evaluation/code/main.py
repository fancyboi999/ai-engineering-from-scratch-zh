# 评测基础模型应用
# Lesson: certifications/aws/lessons/50-foundation-model-evaluation/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 3.
# 离线决策模型，并非 AWS API 或服务模拟器。


def release(passed, total, critical_misses, floor):
    return total > 0 and critical_misses == 0 and passed / total >= floor


def main():
    print("Release gate:", release(95, 100, 0, 0.95))


if __name__ == "__main__":
    main()
