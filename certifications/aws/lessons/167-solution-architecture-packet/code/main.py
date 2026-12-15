# 课程：certifications/aws/lessons/167-solution-architecture-packet/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def approve_packet(architecture, security, cost, continuity, operations):
    if any(type(value) is not int or value < 0 for value in (architecture, security, cost, continuity, operations)):
        raise ValueError("inputs must be non-negative integers")
    return all(gate == 1 for gate in (architecture, security, cost, continuity, operations))


CASES = ((1, 1, 1, 1, 1), (1, 1, 1, 1, 1), (1, 0, 0, 1, 0))

SCENARIOS = ("RAG release evidence accepted", "approval budget and rollout evidence repaired", "tool approval, retry cost and cutover unproved")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if approve_packet(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
