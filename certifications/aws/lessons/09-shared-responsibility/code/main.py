# AWS 共享基础课： 09-shared-responsibility.
# Lesson: certifications/aws/lessons/09-shared-responsibility/docs/zh.md
# Reference: https://aws.amazon.com/compliance/shared-responsibility-model/
# 只使用本地模拟数据，示例不会调用 AWS。

OWNERS = {
    "physical infrastructure": "AWS",
    "data classification": "customer",
    "role configuration": "customer",
}


def control_owner(service, control):
    if control == "guest operating system patches":
        return {"EC2": "customer", "Lambda": "not exposed to customer"}.get(service, "review service scope")
    return OWNERS.get(control, "review control scope")


if __name__ == "__main__":
    for service in ("EC2", "Lambda"):
        print(service, control_owner(service, "guest operating system patches"))
