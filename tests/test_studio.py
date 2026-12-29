"""Synthetic joint installation tests. No external services or business credentials."""
from concurrent.futures import ThreadPoolExecutor
import base64
import importlib.util
import tempfile
import unittest
from unittest.mock import patch

from jiuliu_agent_flow import Flow

if importlib.util.find_spec("jiuliu_knowledge"):
    from jiuliu_agent_flow.studio.service import Studio, Notice, SAMPLES, TEMPLATES


@unittest.skipUnless(importlib.util.find_spec("jiuliu_knowledge"), "requires jiuliu-knowledge 0.4.1")
class StudioCase(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = tmp.name
        self.studio = Studio(tmp.name)
        self.data = dict(job="QY-abc123abc123", title="合成交接单", template="renewal", turn=1,
                         provided=TEMPLATES["renewal"]["items"], reason="补齐资料")
        self.do("create")

    def do(self, *commands):
        for name in commands:
            current = self.studio.request(name, self.data)["current"]
        return current

    def test_roles_replaced_before_research_block_admission(self):
        self.studio.request("write", dict(key="new-roles", expected=0, text="替代：roles"))
        self.assertFalse(self.do("employee", "research")["result"]["supported"])
        case = self.do("check")
        self.assertTrue(case["stale"])
        self.assertEqual(case["result"]["decision"], "revise")
        with self.assertRaises(Notice):
            self.do("accept")

    def test_first_issue_then_revise_and_preserve_both_rounds(self):
        self.data["provided"] = ["行驶证复印件"]
        old = self.do("employee", "research", "check")
        self.assertEqual(["上期保单"], old["result"]["missing"])
        with self.assertRaises(Notice):
            self.do("accept")
        self.do("return")
        self.studio = Studio(self.home)
        with self.assertRaises(Notice):  # stale client
            self.do("employee")
        self.data.update(turn=2, provided=TEMPLATES["renewal"]["items"])
        final = self.do("employee", "research", "check", "accept")
        self.assertEqual("done", final["stage"])
        self.assertEqual(1, len(final["earlier"]))
        self.assertEqual("ready", final["result"]["decision"])
        self.assertEqual(2, final["result"]["submission"]["version"])
        self.assertEqual(self.data["job"], final["state"]["job_id"])
        old_doc = self.studio.request("doc", {"key": self.data["job"], "version": 1})
        self.assertNotIn("上期保单", old_doc["text"])
        with self.assertRaises(Notice):
            self.do("accept")

    def test_stale_rule_cannot_be_approved(self):
        result = self.do("employee", "research", "check")["result"]
        ref = result["sources"][0]["citation"]
        self.studio.request("write", dict(key="renewal", expected=1, text=SAMPLES["renewal"].replace("15 天", "16 天")))
        self.assertIn("15 天", self.studio.request("cite", {"citation": ref})["excerpt"])
        with self.assertRaisesRegex(Notice, "更新"):
            self.do("accept")
        self.assertEqual("employee", self.do("return")["stage"])

    def test_missing_link_blocks_confirmation(self):
        self.studio.request("write", dict(key="renewal", expected=1, text=SAMPLES["renewal"].replace("引用：roles", "引用：unknown")))
        result = self.do("employee", "research", "check")["result"]
        self.assertFalse(result["linked"])
        with self.assertRaises(Notice):
            self.do("accept")

    def test_duplicate_action_has_one_effect(self):
        self.do("create")
        def enter(_):
            try:
                return self.do("employee")["stage"]
            except Notice:
                return "rejected"
        with ThreadPoolExecutor(2) as pool:
            self.assertCountEqual(["research", "rejected"], pool.map(enter, [0, 1]))
        self.assertEqual(1, len(self.studio.request("doc", {"key": self.data["job"]})["history"]))

    def test_resume_partial_transition_without_duplicate_record(self):
        original = Flow.record
        def stop(flow, *args, **kwargs):
            result = original(flow, *args, **kwargs)
            if args[3] == "done":
                raise InterruptedError
            return result
        with patch.object(Flow, "record", stop):
            with self.assertRaises(InterruptedError):
                self.do("employee")
        self.studio = Studio(self.home)
        restored = self.studio.request("state", {})["current"]
        self.assertEqual("research", restored["stage"])
        self.assertEqual(1, sum(row["kind"] == "done" for row in restored["history"]))
        self.assertEqual("done", self.do("research", "check", "accept")["stage"])

    def test_input_and_role_separation(self):
        self.assertFalse(self.studio.request("search", {"q":"zzzzzzforeignnonmatch"}))
        source = "# 模拟交班\n\n引用：roles"
        self.studio.request("import", {"key":"sample", "file":base64.b64encode(source.encode()).decode(),
                                       "filename":"example.md", "expected":0})
        self.assertEqual(source, self.studio.request("doc", {"key":"sample"})["text"])
        with self.assertRaises(Notice):
            self.studio.request("write", {"key":self.data["job"],"text":"x","expected":0})
        with self.assertRaises(Notice):
            self.do("accept")
        with self.assertRaises(Notice):
            Studio(self.home, ledger=object())

    def test_changed_policy_must_not_infer_a_duty_from_negation(self):
        self.studio.request("write", {"key":"renewal", "expected":1, "text":
            SAMPLES["renewal"].replace("准备", "无须提交")})
        result = self.do("employee", "research", "check")["result"]
        self.assertFalse(result["supported"])
        with self.assertRaises(Notice):
            self.do("accept")
        self.studio.request("use", {"key":"renewal", "expected":2, "version":1})
        self.do("return")
        self.data["turn"] = 2
        self.assertEqual("done", self.do("employee", "research", "check", "accept")["stage"])

    def test_negative_role_and_truncated_results(self):
        self.studio.request("write", {"key":"roles", "expected":1, "text":
            SAMPLES["roles"].replace("负责核对资料", "不负责复核，改由调度员复核")})
        extra = "\n\n".join(f"续保 {i} 行驶证复印件和上期保单。" for i in range(12))
        self.studio.request("write", {"key":"renewal", "expected":1, "text":
            SAMPLES["renewal"] + "\n\n" + extra})
        result = self.do("employee", "research", "check")["result"]
        self.assertEqual({"roles","renewal"},{r["citation"]["document"] for r in result["sources"]})
        self.assertLessEqual(len(result["sources"]), 8)
        self.assertFalse(result["supported"])
        with self.assertRaises(Notice):
            self.do("accept")
        self.do("return")
        self.data["turn"] = 2
        self.studio.request("use", {"key":"renewal", "expected":2, "version":1})
        self.assertFalse(self.do("employee", "research", "check")["result"]["supported"])

    def test_template_uses_saved_new_deadline(self):
        self.studio.request("write", {"key":"renewal", "expected":1, "text":
            SAMPLES["renewal"].replace("15 天", "23 天")})
        result = self.do("employee","research","check")["result"]
        self.assertIn("23 天", result["sources"][0]["excerpt"])
        self.assertEqual("ready", result["decision"])
