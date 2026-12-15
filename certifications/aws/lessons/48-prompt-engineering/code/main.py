# prompt 设计与版本管理
# Lesson: certifications/aws/lessons/48-prompt-engineering/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 3.
# 离线决策模型，并非 AWS API 或服务模拟器。


def valid_fields(required, actual):
    return set(required) == set(actual) and all(isinstance(value, str) and value.strip() for value in actual.values())


def main():
    print("Accept output:", valid_fields(["status"], {"status": "open"}))


if __name__ == "__main__":
    main()
