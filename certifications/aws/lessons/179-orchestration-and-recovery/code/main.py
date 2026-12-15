# 课程：certifications/aws/lessons/179-orchestration-and-recovery/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain1.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(steps, limit):
    if type(limit) is not int or limit < 1:
        raise ValueError("attempt limit must be positive")
    for step, outcomes in steps:
        for outcome in outcomes[:limit]:
            if outcome == "ok":
                break
            if outcome != "transient":
                return [step, "stop"]
        else:
            return [step, "exhausted" if len(outcomes) >= limit else "pending"]
    return ["release", "ready"]


CASES = (
    ("Recovered corpus extraction", [[["extract",["transient","ok"]],["check",["ok"]]],2]),
    ("Corpus role denied", [[["extract",["denied"]],["check",["ok"]]],2]),
    ("Extraction retry exhausted", [[["extract",["transient","ok"]]],1]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
