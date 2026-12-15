# 离线决策练习：AI 准备度和数据基础
# Lesson: certifications/aws/lessons/87-ai-readiness-and-data-foundations/docs/zh.md
# Blueprint: https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html
# 数值边界是本练习的假设，并非 AWS 要求。

import argparse
import json
from pathlib import Path


def evaluate(coverage, owner, approved):
    if type(coverage) is not int or not 0 <= coverage <= 100:
        raise ValueError("coverage must be an integer from 0 to 100")
    if type(owner) is not int or not 0 <= owner <= 1:
        raise ValueError("owner must be an integer from 0 to 1")
    if type(approved) is not int or not 0 <= approved <= 1:
        raise ValueError("approved must be an integer from 0 to 1")
    if not owner or not approved:
        return "hold: no accountable authorized source"
    if coverage < 90:
        return "repair label coverage before prediction"
    return "ready for bounded data validation"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", type=Path, nargs="?",
                        default=Path(__file__).resolve().parents[1] / "outputs" / "scenario.json")
    args = parser.parse_args()
    values = json.loads(args.scenario.read_text(encoding="utf-8"))
    print(evaluate(**values))


if __name__ == "__main__":
    main()
