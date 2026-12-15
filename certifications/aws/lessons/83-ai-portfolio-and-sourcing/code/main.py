# 离线决策练习：AI 项目组合的优先级与采购策略
# Lesson: certifications/aws/lessons/83-ai-portfolio-and-sourcing/docs/zh.md
# Blueprint: https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html
# 数值边界是本练习的假设，并非 AWS 要求。

import argparse
import json
from pathlib import Path


def evaluate(impact, feasibility, gates):
    if type(impact) is not int or not 0 <= impact <= 5:
        raise ValueError("impact must be an integer from 0 to 5")
    if type(feasibility) is not int or not 0 <= feasibility <= 5:
        raise ValueError("feasibility must be an integer from 0 to 5")
    if type(gates) is not int or not 0 <= gates <= 1:
        raise ValueError("gates must be an integer from 0 to 1")
    if not gates:
        return "hold: mandatory constraint unsatisfied"
    if impact < 3:
        return "prefer a simpler alternative"
    if feasibility < 3:
        return "test the delivery assumption"
    return "shortlist for controlled pilot"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", type=Path, nargs="?",
                        default=Path(__file__).resolve().parents[1] / "outputs" / "scenario.json")
    args = parser.parse_args()
    values = json.loads(args.scenario.read_text(encoding="utf-8"))
    print(evaluate(**values))


if __name__ == "__main__":
    main()
