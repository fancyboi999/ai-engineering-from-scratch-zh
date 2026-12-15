# 离线决策练习：企业 AI 治理与风险
# Lesson: certifications/aws/lessons/86-ai-governance-and-risk/docs/zh.md
# Blueprint: https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html
# 数值边界是本练习的假设，并非 AWS 要求。

import argparse
import json
from pathlib import Path


def evaluate(legal, impact, signoff):
    if type(legal) is not int or not 0 <= legal <= 1:
        raise ValueError("legal must be an integer from 0 to 1")
    if type(impact) is not int or not 1 <= impact <= 3:
        raise ValueError("impact must be an integer from 1 to 3")
    if type(signoff) is not int or not 0 <= signoff <= 1:
        raise ValueError("signoff must be an integer from 0 to 1")
    if not legal:
        return "block: resolve legal and data questions"
    if impact == 3 and not signoff:
        return "hold for risk authority"
    return "eligible for monitored pilot review"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", type=Path, nargs="?",
                        default=Path(__file__).resolve().parents[1] / "outputs" / "scenario.json")
    args = parser.parse_args()
    values = json.loads(args.scenario.read_text(encoding="utf-8"))
    print(evaluate(**values))


if __name__ == "__main__":
    main()
