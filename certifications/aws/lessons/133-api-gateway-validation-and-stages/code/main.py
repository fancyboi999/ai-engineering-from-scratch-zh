# AWS 开发者助理级（DVA-C03）： 133-api-gateway-validation-and-stages.
# 课程： certifications/aws/lessons/133-api-gateway-validation-and-stages/docs/zh.md
# 参考： https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-method-request-validation.html
# 仅使用本地合成样例，演示不会调用 AWS。

def transform(body, mapping):
    """按映射重命名字段，未指定的字段保持原样。"""
    return {mapping.get(key, key): value for key, value in body.items()}


def handle(request, api):
    """为模拟 REST API 请求返回（状态码，说明）。"""
    stage = api["stages"].get(request.get("stage"))
    if stage is None:
        return 404, "unknown stage"
    token = request.get("token")
    if api.get("authorizer"):
        if token is None:
            return 401, "unauthorized"
        if token not in api["valid_tokens"]:
            return 403, "forbidden"
    if request.get("rate", 0) > stage["rate_limit"]:
        return 429, "too many requests"
    body = request.get("body", {})
    missing = [field for field in api["required"] if field not in body]
    if missing:
        return 400, "missing " + ", ".join(missing)
    names = [api["mapping"].get(key, key) for key in body]
    collisions = sorted({name for name in names if names.count(name) > 1})
    if collisions:
        return 400, "field name collision: " + ", ".join(collisions)
    target = f"{api['function']}:{stage['variables']['alias']}"
    return 200, f"invoked {target} with {transform(body, api['mapping'])}"


def mock_integration(status, body):
    return {"statusCode": status, "body": body}


API = {
    "function": "rag-ask",
    "authorizer": "cognito",
    "valid_tokens": {"token-a"},
    "required": ["conversationId", "question"],
    "mapping": {"question": "prompt"},
    "stages": {
        "prod": {"rate_limit": 10, "variables": {"alias": "live"}},
        "dev": {"rate_limit": 2, "variables": {"alias": "dev"}},
    },
}


if __name__ == "__main__":
    valid = {"conversationId": "c-1", "question": "Which plans include SSO?"}
    print(handle({"stage": "prod", "token": "token-a", "rate": 1, "body": valid}, API))
    print(handle({"stage": "prod", "rate": 1, "body": valid}, API))
    print(handle({"stage": "prod", "token": "token-z", "rate": 1, "body": valid}, API))
    print(handle({"stage": "prod", "token": "token-a", "rate": 1, "body": {"conversationId": "c-1"}}, API))
