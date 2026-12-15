# 离线决策练习：负责任的 AI 与人工监督
# Lesson: certifications/aws/lessons/85-responsible-ai-and-human-oversight/docs/zh.md
# Blueprint: https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html
# 数值边界是本练习的假设，并非 AWS 要求。

import argparse
import json
from pathlib import Path


def evaluate(high_impact, unsupported, reviewers):
    if type(high_impact) is not int or not 0 <= high_impact <= 1:
        raise ValueError("high_impact must be an integer from 0 to 1")
    if type(unsupported) is not int or not 0 <= unsupported <= 1:
        raise ValueError("unsupported must be an integer from 0 to 1")
    if type(reviewers) is not int or not 0 <= reviewers <= 4:
        raise ValueError("reviewers must be an integer from 0 to 4")
    if high_impact or unsupported:
        return "human review before action" if reviewers else "use manual fallback"
    return "allow draft for low-impact queue"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", type=Path, nargs="?",
                        default=Path(__file__).resolve().parents[1] / "outputs" / "scenario.json")
    args = parser.parse_args()
    values = json.loads(args.scenario.read_text(encoding="utf-8"))
    print(evaluate(**values))


if __name__ == "__main__":
    main()
