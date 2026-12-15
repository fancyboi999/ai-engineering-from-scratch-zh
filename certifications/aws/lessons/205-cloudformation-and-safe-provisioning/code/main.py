# 课程：certifications/aws/lessons/205-cloudformation-and-safe-provisioning/docs/zh.md
# AWS 资料来源：https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/sysops-administrator-associate-03-domain3.html
# 离线练习用例，不模拟 AWS 内部实现。
# 运行：python3 code/main.py


def decide(drift, replacement, stateful, recovery):
    if drift:
        return 'reconcile drift'
    if replacement and stateful and not recovery:
        return 'require recovery proof'
    return 'review for execution'


CASES = (
    ("Manual inference security group hotfix", [True,False,False,False]),
    ("Retrieval database replacement without a drill", [False,True,True,False]),
    ("Retrieval database replacement with restore proof", [False,True,True,True]),
    ("Stateless inference worker replacement", [False,True,False,False]),
    ("In-place retrieval database change", [False,False,True,False]),
)


if __name__ == '__main__':
    for label, inputs in CASES:
        print(f'{label}: {decide(*inputs)}')
