# 课程：certifications/aws/lessons/207-identity-and-compliance-evidence/docs/zh.md
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/sysops-administrator-associate-03-domain4.html
# 离线练习用例，不模拟 AWS 内部实现。
# 运行：python3 code/main.py


def decide(question):
    return {
        'who changed it': 'CloudTrail',
        'is it compliant': 'Config',
        'is access external': 'IAM Access Analyzer',
        'is behavior suspicious': 'GuardDuty',
    }.get(question, 'clarify the question')


CASES = (
    ("Who changed the training bucket policy", ["who changed it"]),
    ("Does the corpus bucket meet the rule", ["is it compliant"]),
    ("Can an external principal reach the corpus", ["is access external"]),
    ("Is training-role behavior suspicious", ["is behavior suspicious"]),
    ("Was the training-data change safe", ["was it safe"]),
)


if __name__ == '__main__':
    for label, inputs in CASES:
        print(f'{label}: {decide(*inputs)}')
