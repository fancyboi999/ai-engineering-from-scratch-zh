# 课程：certifications/aws/lessons/157-organization-governance-and-audit/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def accept_record(retention_days, required_days, independent_archive):
    if any(type(value) is not int or value < 0 for value in (retention_days, required_days, independent_archive)):
        raise ValueError("inputs must be non-negative integers")
    return retention_days >= required_days and independent_archive == 1


CASES = ((365, 365, 1), (730, 365, 1), (90, 365, 1))

SCENARIOS = ("model audit retention met", "longer protected trail history", "model audit history expires too early")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if accept_record(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
