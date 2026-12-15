"""安全与合规自动化：离线决策实验。参阅 docs/zh.md。"""


def decide(in_scope, short_lived, encrypted, finding_blocked, audit_present):
    if not in_scope:
        return "block unapproved scope"
    if not short_lived or not encrypted or finding_blocked is not False:
        return "block failed control"
    return "approved" if audit_present else "require audit evidence"


if __name__ == "__main__":
    cases = {
        'all controls satisfied': [True, True, True, False, True],
        'outside permitted account': [False, True, True, False, True],
        'long-lived credential': [True, False, True, False, True],
        'policy-blocking finding': [True, True, True, True, True],
        'audit gap': [True, True, True, False, False],
    }
    for name, args in cases.items():
        print(f"{name}: {decide(*args)}")
