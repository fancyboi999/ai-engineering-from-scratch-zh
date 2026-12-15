# AWS 共享基础课的离线场景测试。
# Lesson: certifications/aws/lessons/05-teardown-and-evidence/docs/zh.md
# Reference: https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/what-is-billing.html
# 全部使用模拟数据，不调用任何 AWS 服务。

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import closeout


class LessonTests(unittest.TestCase):

    def test_all_verified(self):
        self.assertEqual(closeout({"job"}, {"job": "verified absent"}), {})

    def test_missing(self):
        self.assertEqual(closeout({"job"}, {}), {"job": "missing evidence"})

    def test_delete_request_not_evidence(self):
        self.assertEqual(closeout({"job"}, {"job": "deletion requested"}), {"job": "deletion requested"})

    def test_retained_is_open(self):
        self.assertEqual(closeout({"logs"}, {"logs": "retained by policy"}), {"logs": "retained by policy"})

    def test_outside_scope_not_returned(self):
        self.assertEqual(closeout({"job"}, {"other": "present"}), {"job": "missing evidence"})


if __name__ == "__main__":
    unittest.main()
