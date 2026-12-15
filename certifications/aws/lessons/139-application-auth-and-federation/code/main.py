# AWS 开发者助理级（DVA-C03）： 139-application-auth-and-federation.
# 课程： certifications/aws/lessons/139-application-auth-and-federation/docs/zh.md
# 参考： https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-tokens-verifying-a-jwt.html
# 仅使用本地合成样例，演示不会调用 AWS。

def check_token(claims, now, issuer, client_id, required_scope=None):
    """验签后检查声明，只返回一个判断原因。"""
    if claims.get("iss") != issuer:
        return "wrong issuer"
    token_use = claims.get("token_use")
    if token_use not in ("id", "access"):
        return "wrong token use"
    audience = claims.get("client_id") if token_use == "access" else claims.get("aud")
    if audience != client_id:
        return "wrong client"
    if now >= claims.get("exp", 0):
        return "expired"
    if required_scope:
        scopes = claims.get("scope", "").split()
        if token_use != "access" or required_scope not in scopes:
            return f"missing scope {required_scope}"
    return "valid"


def credential_path(need):
    paths = {
        "workload": "execution role, task role, or instance profile",
        "cross_account": "sts:AssumeRole into a role that trusts the caller",
        "developer_cli": "IAM Identity Center or an assumed role session",
        "browser_upload": "presigned URL from the backend",
        "client_calls_aws": "Cognito identity pool temporary credentials",
    }
    return paths.get(need, "review: no credential path defined")


def presigned_expiry(requested_seconds, credential_remaining_seconds):
    return min(requested_seconds, credential_remaining_seconds)


POOL = "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_example"


if __name__ == "__main__":
    base = {"iss": POOL, "token_use": "access", "client_id": "app-1", "exp": 1000, "scope": "rag/ask"}
    print(check_token(base, 500, POOL, "app-1", "rag/ask"))
    print(check_token(base, 1000, POOL, "app-1"))
    print(check_token(dict(base, client_id="app-2"), 500, POOL, "app-1"))
    print(check_token(base, 500, POOL, "app-1", "rag/ingest"))
    for need in ("workload", "cross_account", "developer_cli", "browser_upload"):
        print(need, "->", credential_path(need))
    print(presigned_expiry(900, 3600), presigned_expiry(900, 300))
