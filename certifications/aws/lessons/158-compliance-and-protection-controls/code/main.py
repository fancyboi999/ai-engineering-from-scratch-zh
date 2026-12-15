# 课程：certifications/aws/lessons/158-compliance-and-protection-controls/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def permit_partner_query(exception_age, max_age, raw_rows, matched_region):
    if any(type(value) is not int or value < 0 for value in (exception_age, max_age, raw_rows, matched_region)):
        raise ValueError("inputs must be non-negative integers")
    return exception_age <= max_age and raw_rows == 0 and matched_region == 1


CASES = ((14, 14, 0, 1), (7, 14, 0, 1), (21, 14, 0, 1))

SCENARIOS = ("approved aggregate evaluation", "fresh evaluation exception", "model-evaluation exception expired")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if permit_partner_query(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
