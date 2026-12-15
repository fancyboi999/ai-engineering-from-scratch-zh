# 课程：certifications/aws/lessons/186-data-quality-gates/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain3.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(expected, received, rejected, max_percent):
    if (min(expected, received, rejected) < 0 or rejected > received
            or not 0 <= max_percent <= 100):
        raise ValueError("inconsistent counters or rate limit")
    reasons = []
    if received != expected:
        reasons.append("coverage")
    if not received:
        reasons.append("empty")
    if rejected * 100 > received * max_percent:
        reasons.append("reject rate")
    return reasons


CASES = (
    ("Corpus at reject cap", [100,100,10,10]),
    ("Incomplete corpus inventory", [100,50,0,10]),
    ("Too many unparseable documents", [100,100,11,10]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
