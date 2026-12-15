# 课程：certifications/aws/lessons/164-continuity-and-failure-experiments/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def continue_drill(failed_requests, total_requests, stop_percent, alarm_live):
    if any(type(value) is not int or value < 0 for value in (failed_requests, total_requests, stop_percent, alarm_live)):
        raise ValueError("inputs must be non-negative integers")
    return 0 < total_requests and failed_requests <= total_requests and failed_requests * 100 <= total_requests * stop_percent and alarm_live == 1


CASES = ((3, 100, 3, 1), (1, 100, 3, 1), (8, 100, 3, 1))

SCENARIOS = ("prediction failures within stop budget", "fewer invalid predictions", "prediction failures trigger abort")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if continue_drill(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
