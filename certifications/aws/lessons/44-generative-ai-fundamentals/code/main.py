# token、上下文与基础模型
# Lesson: certifications/aws/lessons/44-generative-ai-fundamentals/docs/zh.md
# Scope: AWS Certified AI Practitioner exam guide, domain 2.
# 离线决策模型，并非 AWS API 或服务模拟器。


def headroom(window, instructions, evidence, output):
    return window - instructions - evidence - output


def main():
    print("Remaining tokens:", headroom(8000, 500, 6000, 1000))


if __name__ == "__main__":
    main()
