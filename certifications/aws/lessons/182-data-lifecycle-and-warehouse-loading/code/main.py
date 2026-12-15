# 课程：certifications/aws/lessons/182-data-lifecycle-and-warehouse-loading/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain2.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(age_days, archive_at, expire_at, hold):
    if not 0 <= archive_at < expire_at or age_days < 0:
        raise ValueError("invalid lifecycle thresholds or age")
    if hold:
        return "hold"
    if age_days >= expire_at:
        return "expire"
    if age_days >= archive_at:
        return "archive"
    return "active"


CASES = (
    ("Recent embedding snapshot", [29,30,90,False]),
    ("Embedding archive boundary", [30,30,90,False]),
    ("Embedding snapshot on hold", [120,30,90,True]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
