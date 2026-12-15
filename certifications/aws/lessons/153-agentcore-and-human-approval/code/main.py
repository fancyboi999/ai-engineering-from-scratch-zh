# 课程：certifications/aws/lessons/153-agentcore-and-human-approval/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def authorize(ttl_minutes, approved_cents, proposed_cents, prior_executions):
    if any(type(value) is not int or value < 0 for value in (ttl_minutes, approved_cents, proposed_cents, prior_executions)):
        raise ValueError("inputs must be non-negative integers")
    return ttl_minutes > 0 and approved_cents == proposed_cents and prior_executions == 0


CASES = ((5, 1200, 1200, 0), (15, 1200, 1200, 0), (0, 1200, 1200, 0))


if __name__ == "__main__":
    for label, case in zip(("Baseline", "Alternate", "Boundary failure"), CASES):
        result = "PASS" if authorize(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
