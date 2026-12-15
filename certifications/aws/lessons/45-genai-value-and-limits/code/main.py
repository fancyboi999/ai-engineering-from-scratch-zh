# 生成式 AI 的能力、局限与业务价值
# Lesson: certifications/aws/lessons/45-genai-value-and-limits/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 2.
# 离线决策模型，并非 AWS API 或服务模拟器。


def minutes_saved(manual, drafting, review, rework):
    return manual - drafting - review - rework


def main():
    print("Minutes saved:", minutes_saved(30, 5, 10, 3))


if __name__ == "__main__":
    main()
