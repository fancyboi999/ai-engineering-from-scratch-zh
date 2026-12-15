# AWS 共享基础课： 00-exam-guides-and-versions.
# Lesson: certifications/aws/lessons/00-exam-guides-and-versions/docs/zh.md
# Reference: https://aws.amazon.com/certification/policies/before-testing/
# 只使用本地模拟数据，示例不会调用 AWS。

def review_booking(code, guide, language):
    if code != guide["code"]:
        return "wrong guide edition"
    if language not in guide["languages"]:
        return "check language availability"
    if guide["stage"] == "beta":
        return "confirm beta booking details"
    return "edition and language match"


if __name__ == "__main__":
    record = {"code": "DVA-C03", "languages": ["English"], "stage": "standard"}
    print(review_booking("DVA-C03", record, "English"))
