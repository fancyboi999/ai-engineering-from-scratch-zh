# 入口与边缘防护：离线决策用例。
# 课程：certifications/aws/lessons/104-ingress-and-edge-protection/docs/zh.md
# AWS 参考资料：https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
# 不调用云服务商接口，输入描述的是模拟架构。

CASES = (
    (True, True, True, True),
    (True, False, True, True),
    (True, True, False, True),
    (False, True, True, True),
    (True, True, True, False),
    (False, False, False, False),
)


def accepts(viewer_tls, origin_locked, waf_observed, healthy):
    return viewer_tls and origin_locked and waf_observed and healthy


if __name__ == "__main__":
    print("Static model card delivery — synthetic cases")
    for case in CASES:
        print(f"{case}: {'accept' if accepts(*case) else 'reject'}")
