# 课程：certifications/aws/lessons/161-cost-allocation-and-lifecycle/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def reconciles(total_units, attributed_units, ceiling_percent):
    if any(type(value) is not int or value < 0 for value in (total_units, attributed_units, ceiling_percent)):
        raise ValueError("inputs must be non-negative integers")
    return 0 < total_units and attributed_units <= total_units and (total_units - attributed_units) * 100 <= total_units * ceiling_percent


CASES = ((100, 95, 5), (100, 98, 5), (100, 89, 5))

SCENARIOS = ("inference bill reconciles", "more calls tagged to tenants", "unknown inference usage exceeds ceiling")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if reconciles(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
