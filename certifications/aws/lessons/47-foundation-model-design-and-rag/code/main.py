# 基础模型选型与 RAG
# Lesson: certifications/aws/lessons/47-foundation-model-design-and-rag/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 3.
# 离线决策模型，并非 AWS API 或服务模拟器。


def retrieve(records, query, allowed):
    return [name for name, text, scope in records if scope in allowed and query.casefold() in text.casefold()]


def main():
    print("Eligible evidence:", retrieve([("policy", "Return window", "staff")], "return", {"staff"}))


if __name__ == "__main__":
    main()
