# 课程：certifications/aws/lessons/187-data-access-and-encryption/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain4.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(authenticated, denied, object_read, catalog_read, decrypt):
    if not authenticated:
        return "authenticate"
    if denied:
        return "explicit deny"
    for grant, reason in ((object_read, "object"), (catalog_read, "catalog"), (decrypt, "key")):
        if not grant:
            return f"missing {reason} grant"
    return "allow"


CASES = (
    ("Curated evaluation reader", [True,False,True,True,True]),
    ("Inference logs lack KMS grant", [True,False,True,True,False]),
    ("Raw prompt access denied", [True,True,True,True,True]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
