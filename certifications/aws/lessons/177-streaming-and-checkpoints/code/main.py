# 课程：certifications/aws/lessons/177-streaming-and-checkpoints/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01-domain1.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

def decide(checkpoints, delivered):
    progress = dict(checkpoints)
    actions = []
    for shard, position in delivered:
        previous = progress.get(shard, 0)
        if position <= previous:
            actions.append("replay")
        elif position == previous + 1:
            progress[shard] = position
            actions.append("commit")
        else:
            actions.append("gap")
    return [progress, actions]


CASES = (
    ("Next inference event", [{"a":4},[["a",5]]]),
    ("Inference event replay", [{"a":5},[["a",5]]]),
    ("Gap beside a healthy shard", [{"a":4},[["a",7],["b",1]]]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
