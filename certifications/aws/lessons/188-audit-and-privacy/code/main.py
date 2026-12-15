# 课程：certifications/aws/lessons/188-audit-and-privacy/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain4.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(region, allowed_regions, sensitive, masked, audit_recorded):
    if region not in allowed_regions:
        return "region not approved"
    if sensitive and not masked:
        return "require protected representation"
    if not audit_recorded:
        return "require audit evidence"
    return "allow release"


CASES = (
    ("Approved masked training copy", ["eu-west-1",["eu-west-1"],True,True,True]),
    ("Training export to blocked Region", ["us-west-2",["eu-west-1"],True,True,True]),
    ("Raw identifiers in training export", ["eu-west-1",["eu-west-1"],True,False,True]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
