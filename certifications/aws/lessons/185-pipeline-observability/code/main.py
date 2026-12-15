# 课程：certifications/aws/lessons/185-pipeline-observability/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain3.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(source_age, backlog_age, failures, publish_age):
    if None in (source_age, backlog_age, failures, publish_age):
        return "collect telemetry"
    if source_age > 30:
        return "check source delivery"
    if failures:
        return "inspect processing failures"
    if backlog_age > 10:
        return "check consumer capacity"
    if publish_age > 30:
        return "check publication"
    return "within budget"


CASES = (
    ("Stale RAG release", [5,0,0,47]),
    ("Embedding backlog", [4,14,0,6]),
    ("Missing index telemetry", [5,None,0,9]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
