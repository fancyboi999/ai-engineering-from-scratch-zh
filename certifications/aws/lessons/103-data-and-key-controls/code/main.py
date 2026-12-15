# 数据与密钥访问控制：离线决策用例。
# 课程：certifications/aws/lessons/103-data-and-key-controls/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/kms/latest/developerguide/key-policies.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, True, True, False),
    (True, True, False, False),
    (False, True, True, False),
    (True, False, True, False),
    (True, True, True, True),
    (False, False, False, False),
)


def accepts(https, object_read, key_decrypt, public_policy):
    return https and object_read and key_decrypt and not public_policy


if __name__ == "__main__":
    print("Encrypted RAG corpus — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
