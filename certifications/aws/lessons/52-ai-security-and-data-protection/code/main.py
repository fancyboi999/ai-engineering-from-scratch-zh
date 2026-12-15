# 保护 AI 数据与权限
# Lesson: certifications/aws/lessons/52-ai-security-and-data-protection/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 5.
# 离线决策模型，并非 AWS API 或服务模拟器。


def authorize(requested_action, resource, grants, data_allowed):
    return data_allowed and (requested_action, resource) in grants


def main():
    print("Request allowed:", authorize("read", "public", {("read", "public")}, True))


if __name__ == "__main__":
    main()
