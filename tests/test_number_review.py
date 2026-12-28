import unittest
from jiuliu_agent_flow.studio.model import check_numbers


class NumberReview(unittest.TestCase):
    def test_unsubstantiated_number(self):
        rows = [{"excerpt": "提前 15 天提交"}]
        self.assertTrue(check_numbers("1", rows))
        self.assertTrue(check_numbers("应当提前 7 天。[1]", rows))
        self.assertFalse(check_numbers("提前 15 天。[1]", rows))
        self.assertFalse(check_numbers("请阅读原文。[1]", rows))

    def test_out_of_range_citation(self):
        self.assertIn("编号", check_numbers("建议如下。[9]", [{"excerpt": "核对材料"}]))

    def test_decimals_are_exact(self):
        rows = [{"excerpt": "2.5 米"}]
        self.assertTrue(check_numbers("上限 2 米", rows))
        self.assertFalse(check_numbers("上限 2.5 米", rows))
