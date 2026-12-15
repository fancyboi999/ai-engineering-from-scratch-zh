# AI 从业者考试入门
# Lesson: certifications/aws/lessons/40-exam-orientation/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 1.
# 离线决策模型，并非 AWS API 或服务模拟器。


def priority(weight, correct, attempts):
    return round(weight * (attempts - correct) / attempts, 2) if attempts else None


def main():
    print("Weighted gap:", priority(28, 4, 7))


if __name__ == "__main__":
    main()
