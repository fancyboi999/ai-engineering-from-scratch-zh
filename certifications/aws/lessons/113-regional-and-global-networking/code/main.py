# 区域与全球网络：离线决策用例。
# 课程：certifications/aws/lessons/113-regional-and-global-networking/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, False, True, True, False),
    (True, False, True, False, True),
    (False, True, True, False, True),
    (False, True, True, True, False),
    (True, False, False, True, False),
    (False, False, True, False, False),
)


def accepts(requires_cache, requires_static_ip, tls, cache, static_ip):
    return tls and (not requires_cache or cache) and (not requires_static_ip or static_ip)


if __name__ == "__main__":
    print("Model delivery or TCP inference — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
