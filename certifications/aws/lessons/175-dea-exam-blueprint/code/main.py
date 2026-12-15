# 课程：certifications/aws/lessons/175-dea-exam-blueprint/docs/zh.md.
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01.html
# 通过合成样例验证本地决策规则。
# 实验不会连接或模拟 AWS 服务。

WEIGHTS = (34, 26, 22, 18)


def decide(slots):
    if type(slots) is not int or slots < 0:
        raise ValueError("slots must be a nonnegative integer")
    shares = [divmod(slots * weight, 100) for weight in WEIGHTS]
    result = [floor for floor, remainder in shares]
    rank = sorted(range(len(shares)), key=lambda i: (-shares[i][1], i))
    for i in rank[:slots - sum(result)]:
        result[i] += 1
    return result


CASES = (
    ("Full practice form", [65]),
    ("Scored-item illustration", [50]),
    ("Ten RAG study slots", [10]),
)


if __name__ == "__main__":
    for label, args in CASES:
        print(f"{label}: {decide(*args)}")
