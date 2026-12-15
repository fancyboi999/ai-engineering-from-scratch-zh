# 课程：certifications/aws/lessons/162-migration-waves-and-cutover/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def ready_to_promote(lag_seconds, max_lag, mismatches, writes_frozen):
    if any(type(value) is not int or value < 0 for value in (lag_seconds, max_lag, mismatches, writes_frozen)):
        raise ValueError("inputs must be non-negative integers")
    return lag_seconds <= max_lag and mismatches == 0 and writes_frozen == 1


CASES = ((30, 30, 0, 1), (12, 30, 0, 1), (75, 30, 0, 1))

SCENARIOS = ("model cutover gate passes", "catalog caught up before cutover", "knowledge catalog lag blocks promotion")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if ready_to_promote(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
