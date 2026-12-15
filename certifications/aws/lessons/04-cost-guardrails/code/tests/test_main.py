# AWS 共享基础课的离线场景测试。
# Lesson: certifications/aws/lessons/04-cost-guardrails/docs/zh.md
# Reference: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
# 全部使用模拟数据，不调用任何 AWS 服务。

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import spend_plan


class LessonTests(unittest.TestCase):

    def test_under_ceiling(self):
        self.assertEqual(spend_plan(15, 2, 10, 50), (40, True))

    def test_over_ceiling(self):
        self.assertEqual(spend_plan(25, 2, 10, 50), (60, False))

    def test_at_ceiling(self):
        self.assertEqual(spend_plan(20, 2, 10, 50), (50, True))

    def test_already_overspent(self):
        self.assertEqual(spend_plan(0, 2, 55, 50), (55, False))

    def test_invalid_inputs(self):
        with self.assertRaises(ValueError):
            spend_plan(-1, 2, 10, 50)


if __name__ == "__main__":
    unittest.main()
