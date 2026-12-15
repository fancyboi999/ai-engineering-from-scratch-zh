# 治理、合规与审计证据
# Lesson: certifications/aws/lessons/53-ai-governance-and-compliance/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 5.
# 离线决策模型，并非 AWS API 或服务模拟器。


def missing_evidence(required, records, today):
    return sorted(key for key in required if records.get(key, -1) < today)


def main():
    print("Missing or expired:", missing_evidence(["owner", "review"], {"owner": 20, "review": 25}, 20))


if __name__ == "__main__":
    main()
