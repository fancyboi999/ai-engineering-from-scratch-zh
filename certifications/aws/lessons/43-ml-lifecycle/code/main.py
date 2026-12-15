# AWS 上的机器学习生命周期
# Lesson: certifications/aws/lessons/43-ml-lifecycle/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 1.
# 离线决策模型，并非 AWS API 或服务模拟器。


def next_stage(data_ready, trained, accepted, deployed, drift):
    return "investigate drift" if deployed and drift else "monitor" if deployed else "prepare data" if not data_ready else "train" if not trained else "evaluate" if not accepted else "deploy"


def main():
    print("Next stage:", next_stage(False, False, False, False, False))


if __name__ == "__main__":
    main()
