# AWS 开发者助理级（DVA-C03）： 131-decoupling-and-event-patterns.
# 课程： certifications/aws/lessons/131-decoupling-and-event-patterns/docs/zh.md
# 参考： https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html
# 仅使用本地合成样例，演示不会调用 AWS。

def choose_integration(need):
    """根据模拟需求字典选择集成方式。"""
    if need.get("caller_waits_for_result"):
        return "synchronous API"
    if need.get("multi_step_with_state"):
        return "AWS Step Functions"
    if need.get("route_by_content") or need.get("scheduled") or need.get("saas_source"):
        return "EventBridge rule"
    if need.get("consumers", 1) > 1:
        if need.get("strict_order"):
            return "SNS FIFO topic with SQS FIFO subscriptions"
        if need.get("buffer_each_consumer"):
            return "SNS topic with SQS subscriptions"
        return "SNS topic"
    if need.get("strict_order"):
        return "SQS FIFO queue"
    return "SQS standard queue"


def waited_dependencies(modes):
    """统计在第一个异步步骤前调用者要等待的组件数。"""
    for index, mode in enumerate(modes):
        if mode not in {"sync", "async"}:
            raise ValueError(f"unknown mode {mode!r}")
        if mode == "async":
            return index
    return len(modes)


RAG_ASSISTANT = {
    "chat answer": {"caller_waits_for_result": True},
    "scorer, analytics, feedback per answer": {"consumers": 3, "buffer_each_consumer": True},
    "low-confidence answers to review": {"route_by_content": True},
    "edits to one document in order": {"strict_order": True},
    "parse, chunk, embed, index": {"multi_step_with_state": True},
}

CHAT_PATH = [
    ("embed question", "sync"),
    ("vector search", "sync"),
    ("generate answer", "sync"),
    ("publish answer event", "async"),
    ("grounding score", "sync"),
]


if __name__ == "__main__":
    for name, need in RAG_ASSISTANT.items():
        print(f"{name}: {choose_integration(need)}")
    print(f"chat path waits on {waited_dependencies([mode for _, mode in CHAT_PATH])} components")
