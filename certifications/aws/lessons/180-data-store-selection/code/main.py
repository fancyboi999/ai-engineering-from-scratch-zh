# 课程：certifications/aws/lessons/180-data-store-selection/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain2.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

FIT = {
    "key": "DynamoDB",
    "relational": "RDS or Aurora",
    "warehouse": "Redshift",
    "object-sql": "S3 and Athena",
}


def decide(patterns):
    requested = set(patterns)
    if not requested or not requested <= FIT.keys():
        return "clarify"
    if len(requested) > 1:
        return "compare a combined design"
    return FIT[next(iter(requested))]


CASES = (
    ("Online feature lookup", [["key"]]),
    ("Model registry transaction", [["relational"]]),
    ("Ad hoc inference-log SQL", [["object-sql"]]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
