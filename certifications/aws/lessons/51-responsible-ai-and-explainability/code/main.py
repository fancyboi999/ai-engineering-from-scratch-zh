# 负责任的 AI、公平性与可解释性
# Lesson: certifications/aws/lessons/51-responsible-ai-and-explainability/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 4.
# 离线决策模型，并非 AWS API 或服务模拟器。


def outcome_gap(a_success, a_total, b_success, b_total):
    return round(abs(a_success / a_total - b_success / b_total), 3) if a_total and b_total else None


def main():
    print("Absolute rate gap:", outcome_gap(90, 100, 6, 10))


if __name__ == "__main__":
    main()
