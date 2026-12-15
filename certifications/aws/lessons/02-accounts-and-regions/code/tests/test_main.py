# AWS 共享基础课的离线场景测试。
# Lesson: certifications/aws/lessons/02-accounts-and-regions/docs/zh.md
# Reference: https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html
# 全部使用模拟数据，不调用任何 AWS 服务。

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import check_location


class LessonTests(unittest.TestCase):
    inventory = {"lab": {"east": ["east-a", "east-b"]}, "prod": {"west": ["west-a"]}}

    def test_approved_path(self):
        self.assertEqual(check_location("lab", "east", "east-a", self.inventory), "approved fixture location")

    def test_account_not_on_list(self):
        self.assertEqual(check_location("unknown", "east", "east-a", self.inventory), "unapproved account")

    def test_region_is_account_scoped(self):
        self.assertEqual(check_location("lab", "west", "west-a", self.inventory), "unapproved region")

    def test_zone_is_region_scoped(self):
        self.assertEqual(check_location("lab", "east", "west-a", self.inventory), "unapproved zone")

    def test_empty_inventory(self):
        self.assertEqual(check_location("lab", "east", "east-a", {}), "unapproved account")


if __name__ == "__main__":
    unittest.main()
