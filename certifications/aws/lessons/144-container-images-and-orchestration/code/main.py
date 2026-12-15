# AWS 开发者助理级（DVA-C03）： 144-container-images-and-orchestration.
# 课程： certifications/aws/lessons/144-container-images-and-orchestration/docs/zh.md
# 参考： https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_definitions.html
# 仅使用本地合成样例，演示不会调用 AWS。

import math


def validate_task_definition(task, repository_immutable):
    findings = []
    for container in task["containers"]:
        image = container["image"]
        untagged = ":" not in image.rsplit("/", 1)[-1]
        if "@sha256:" not in image and (untagged or image.endswith(":latest") or not repository_immutable):
            findings.append(f"{container['name']}: pin by digest or use an immutable tag")
    if task.get("launch_type") == "FARGATE":
        if any(container.get("gpus") for container in task["containers"]):
            findings.append("Fargate does not support GPUs; use EC2 GPU container instances")
        if task.get("network_mode") != "awsvpc":
            findings.append("Fargate requires awsvpc network mode")
        if not task.get("cpu") or not task.get("memory"):
            findings.append("Fargate requires task-level cpu and memory")
    if not task.get("execution_role"):
        findings.append("missing task execution role for image pull and logs")
    if task.get("app_calls_aws") and not task.get("task_role"):
        findings.append("missing task role for application AWS calls")
    return findings


def rolling_bounds(desired, minimum_healthy_percent, maximum_percent):
    low = math.ceil(desired * minimum_healthy_percent / 100)
    high = math.floor(desired * maximum_percent / 100)
    if high <= desired and low >= desired:
        raise ValueError("no room to start or stop tasks")
    return low, high


def peak_gpus(desired, minimum_healthy_percent, maximum_percent, gpus_per_task):
    """计算滚动更新达到峰值时服务占用的 GPU 总数。"""
    return rolling_bounds(desired, minimum_healthy_percent, maximum_percent)[1] * gpus_per_task


def lifecycle_keep(images, keep_tagged):
    """images 记录推送顺序和标签（或 None）。保留最新带标签的镜像，让无标签镜像过期。"""
    tagged = sorted((image for image in images if image[1]), reverse=True)
    return [tag for _, tag in tagged[:keep_tagged]]


FLAWED = {
    "launch_type": "FARGATE",
    "network_mode": "bridge",
    "cpu": "512",
    "memory": "1024",
    "execution_role": "ecsTaskExecutionRole",
    "app_calls_aws": True,
    "containers": [{"name": "model-server", "image": "rag-reranker:latest", "gpus": 1}],
}


if __name__ == "__main__":
    for finding in validate_task_definition(FLAWED, repository_immutable=False):
        print(finding)
    fixed = dict(
        FLAWED,
        launch_type="EC2",
        network_mode="awsvpc",
        task_role="rerankerTaskRole",
        containers=[{"name": "model-server", "image": "rag-reranker:3f2a91c", "gpus": 1}],
    )
    print(validate_task_definition(fixed, repository_immutable=True))
    print(rolling_bounds(4, 50, 200), rolling_bounds(4, 100, 150))
    print(peak_gpus(4, 50, 200, 1), peak_gpus(4, 50, 100, 1))
    images = [(1, "a1"), (2, None), (3, "b2"), (4, "c3"), (5, None), (6, "d4")]
    print(lifecycle_keep(images, 3))
