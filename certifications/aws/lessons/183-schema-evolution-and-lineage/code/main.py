# 课程：certifications/aws/lessons/183-schema-evolution-and-lineage/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain2.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(old, new):
    issues = []
    for name in sorted(old):
        if name not in new:
            issues.append(f"{name}: removed")
            continue
        old_type, old_nullable = old[name]
        new_type, new_nullable = new[name]
        if old_type != new_type:
            issues.append(f"{name}: type changed")
        if old_nullable and not new_nullable:
            issues.append(f"{name}: now required")
    for name in sorted(new.keys() - old.keys()):
        if not new[name][1]:
            issues.append(f"{name}: added required")
    return issues


CASES = (
    ("Optional evaluator note", [{"latency_ms":["int",False]},{"latency_ms":["int",False],"note":["text",True]}]),
    ("Latency integer becomes text", [{"latency_ms":["int",False]},{"latency_ms":["text",False]}]),
    ("Evaluator loses latency", [{"latency_ms":["int",True]},{}]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
