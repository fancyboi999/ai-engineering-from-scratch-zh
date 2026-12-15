# AWS 共享基础课： 03-iam-and-temporary-credentials.
# Lesson: certifications/aws/lessons/03-iam-and-temporary-credentials/docs/zh.md
# Reference: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
# 只使用本地模拟数据，示例不会调用 AWS。

def decision(action, resource, now, expires_at, allow, deny):
    if now >= expires_at:
        return "expired session"
    request = (action, resource)
    if request in deny:
        return "explicit deny"
    return "allowed" if request in allow else "implicit deny"


if __name__ == "__main__":
    resource = "reports/synthetic.json"
    print(decision("read", resource, 20, 60, {("read", resource)}, set()))
