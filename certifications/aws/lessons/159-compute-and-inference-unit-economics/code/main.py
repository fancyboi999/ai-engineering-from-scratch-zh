# 课程：certifications/aws/lessons/159-compute-and-inference-unit-economics/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def fits_budget(attempt_spend, retry_spend, completions, unit_ceiling):
    if any(type(value) is not int or value < 0 for value in (attempt_spend, retry_spend, completions, unit_ceiling)):
        raise ValueError("inputs must be non-negative integers")
    return completions > 0 and attempt_spend + retry_spend <= completions * unit_ceiling


CASES = ((3200, 800, 100, 40), (2800, 300, 100, 40), (3200, 2000, 100, 40))

SCENARIOS = ("quality-passing baseline", "batching reduces forecast cost", "accelerator retries breach cost ceiling")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if fits_budget(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
