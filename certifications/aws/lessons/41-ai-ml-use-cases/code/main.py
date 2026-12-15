# 为业务任务选择 AI 与机器学习方案
# Lesson: certifications/aws/lessons/41-ai-ml-use-cases/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 1.
# 离线决策模型，并非 AWS API 或服务模拟器。


def approach(rule_sufficient, output, labels):
    return "rules" if rule_sufficient else {"category": "classification" if labels else "collect labels", "number": "regression", "groups": "clustering", "draft": "generation"}[output]


def main():
    print("Approach:", approach(True, "category", True))


if __name__ == "__main__":
    main()
