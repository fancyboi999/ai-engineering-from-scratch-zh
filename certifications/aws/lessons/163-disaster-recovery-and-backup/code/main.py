# 课程：certifications/aws/lessons/163-disaster-recovery-and-backup/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def recovery_passes(detect_minutes, restore_minutes, validate_minutes, lost_minutes, rto, rpo):
    if any(type(value) is not int or value < 0 for value in (detect_minutes, restore_minutes, validate_minutes, lost_minutes, rto, rpo)):
        raise ValueError("inputs must be non-negative integers")
    return detect_minutes + restore_minutes + validate_minutes <= rto and lost_minutes <= rpo


CASES = ((6, 28, 6, 10, 40, 10), (6, 20, 6, 3, 40, 10), (8, 46, 8, 4, 40, 10))

SCENARIOS = ("cited retrieval restored in time", "warm vector recovery", "vector restore exceeds RTO")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if recovery_passes(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
