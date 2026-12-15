# AWS 安全专项学习路径：252-kms-keys-and-encryption-at-rest.
# 课程：certifications/aws/lessons/252-kms-keys-and-encryption-at-rest/docs/zh.md
# 参考资料：https://docs.aws.amazon.com/kms/latest/developerguide/key-policies.html
# 参考资料：https://docs.aws.amazon.com/kms/latest/developerguide/importing-keys.html
# 只使用本地模拟数据；本示例不调用 AWS。


def choose_key(requirements):
    if requirements.get("keys_outside_aws"):
        return "external key store"
    if requirements.get("single_tenant_hsm"):
        return "AWS CloudHSM"
    if requirements.get("own_key_material"):
        return "customer managed key with imported key material"
    if requirements.get("control_key_policy") or requirements.get("cross_account"):
        return "customer managed key"
    return "AWS managed key"


def key_policy_allows(key_policy, principal, operation):
    if principal in key_policy.get("deny", {}).get(operation, set()):
        return False
    if principal in key_policy.get("allow", {}).get(operation, set()):
        return True
    return key_policy.get("delegate_to_iam", False) and principal in key_policy.get("iam_allowed", {}).get(operation, set())


def deletion_window_valid(days):
    return 7 <= days <= 30


def can_decrypt_after(event, key_material_origin):
    if event == "rotation":
        return True
    if event == "imported material expired":
        return key_material_origin != "imported"
    if event == "key deleted":
        return False
    return True


if __name__ == "__main__":
    print(choose_key({"cross_account": True}))
    print(choose_key({"own_key_material": True}))
    policy = {"allow": {"Decrypt": {"role/report-reader"}}, "delegate_to_iam": False, "iam_allowed": {"Decrypt": {"role/admin"}}}
    print("admin decrypt:", key_policy_allows(policy, "role/admin", "Decrypt"))
    print("window 5 days valid:", deletion_window_valid(5))
