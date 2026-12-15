# 课程：certifications/aws/lessons/152-bedrock-rag-and-inference/docs/zh.md
# 考纲：https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html
# 仅使用合成输入，不访问 AWS API 或实际价格。
# 在本课目录运行 python3 code/main.py。


def can_release(cited, answerable, coverage_percent, forbidden_hits):
    if any(type(value) is not int or value < 0 for value in (cited, answerable, coverage_percent, forbidden_hits)):
        raise ValueError("inputs must be non-negative integers")
    return 0 < answerable and cited <= answerable and cited * 100 >= answerable * coverage_percent and forbidden_hits == 0


CASES = ((94, 100, 94, 0), (99, 100, 94, 0), (99, 100, 94, 1))


if __name__ == "__main__":
    for label, case in zip(("Baseline", "Alternate", "Boundary failure"), CASES):
        result = "PASS" if can_release(*case) else "BLOCK"
        print(f"{label}: {result} {case}")
