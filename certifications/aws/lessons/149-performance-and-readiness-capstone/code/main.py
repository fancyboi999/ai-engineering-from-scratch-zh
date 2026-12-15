# AWS 开发者助理级（DVA-C03）： 149-performance-and-readiness-capstone.
# 课程： certifications/aws/lessons/149-performance-and-readiness-capstone/docs/zh.md
# 参考： https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html
# 仅使用本地合成样例，演示不会调用 AWS。

import math
from decimal import Decimal

WEIGHTS = {"development": 30, "security": 26, "deployment": 22, "troubleshooting": 22}


def concurrency(requests_per_second, average_seconds):
    return math.ceil(Decimal(str(requests_per_second)) * Decimal(str(average_seconds)))


def pick_memory(measurements, latency_target_ms):
    """输入为内存 MB 到耗时毫秒数的映射，返回满足时限的最低成本内存。"""
    eligible = {mb: ms for mb, ms in measurements.items() if ms <= latency_target_ms}
    if not eligible:
        return None
    return min(eligible, key=lambda mb: (mb / 1024 * eligible[mb] / 1000, mb))


def send_calls(messages, batch_size=10):
    if not 1 <= batch_size <= 10:
        raise ValueError("SendMessageBatch accepts 1 to 10 messages")
    return math.ceil(messages / batch_size)


def monthly_token_cost(requests_per_day, input_tokens, output_tokens, input_per_million, output_per_million, days=30):
    """根据每次请求的 token 数量和每百万 token 的单价计算按需模型费用。"""
    per_request = (Decimal(input_tokens) * Decimal(str(input_per_million)) + Decimal(output_tokens) * Decimal(str(output_per_million))) / Decimal(1_000_000)
    return per_request * Decimal(requests_per_day) * Decimal(days)


def monthly_gpu_cost(hourly_price, instances, days=30):
    """专用加速器只要实例在运行就按小时计费，无论是否空闲。"""
    return Decimal(str(hourly_price)) * Decimal(instances) * Decimal(24 * days)


def cheaper_serving(on_demand, dedicated):
    return "on-demand tokens" if on_demand <= dedicated else "dedicated GPU"


class Handler:
    def __init__(self, reuse):
        self.reuse = reuse
        self.connections_opened = 0
        self.connection = None

    def invoke(self):
        if self.connection is None or not self.reuse:
            self.connections_opened += 1
            self.connection = object()
        return "ok"


def readiness(scores, bar=70):
    weighted = sum(scores[domain] * weight for domain, weight in WEIGHTS.items()) / sum(WEIGHTS.values())
    weak = sorted(domain for domain in WEIGHTS if scores[domain] < bar)
    return round(weighted, 1), weak


if __name__ == "__main__":
    print(concurrency(200, 0.3))
    print(pick_memory({512: 820, 1024: 380, 1536: 300, 2048: 290}, 400))
    print(send_calls(10, 1), send_calls(10, 10))
    for reuse in (False, True):
        handler = Handler(reuse)
        for _ in range(3):
            handler.invoke()
        print("reuse" if reuse else "no reuse", handler.connections_opened)
    tokens = monthly_token_cost(2000, 1500, 300, "0.50", "1.50")
    gpu = monthly_gpu_cost("1.00", 1)
    print(tokens, gpu, cheaper_serving(tokens, gpu))
    print(readiness({"development": 82, "security": 64, "deployment": 75, "troubleshooting": 71}))
