# 课程：certifications/aws/lessons/150-sap-c03-architecture-review/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def accept_request(gateway_ms, handoff_ms, limit_ms):
    if any(type(value) is not int or value < 0 for value in (gateway_ms, handoff_ms, limit_ms)):
        raise ValueError("inputs must be non-negative integers")
    return gateway_ms + handoff_ms <= limit_ms


CASES = ((500, 300, 800), (200, 150, 800), (1100, 300, 800))

SCENARIOS = ("durable GPU-job handoff", "faster enqueue path", "waiting on inference exceeds deadline")


if __name__ == "__main__":
    for label, case in zip(SCENARIOS, CASES):
        result = "PASS" if accept_request(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
