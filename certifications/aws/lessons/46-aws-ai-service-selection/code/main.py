# 选择 AWS AI 服务
# Lesson: certifications/aws/lessons/46-aws-ai-service-selection/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 2.
# 离线决策模型，并非 AWS API 或服务模拟器。


def service(task):
    return {
        "extract document fields": "Textract",
        "transcribe audio": "Transcribe",
        "analyze sentiment": "Comprehend",
        "custom FM app": "Bedrock",
        "train custom ML": "SageMaker AI",
        "managed AI workspace": "Quick",
    }[task]


def main():
    print("Service fit:", service("extract document fields"))


if __name__ == "__main__":
    main()
