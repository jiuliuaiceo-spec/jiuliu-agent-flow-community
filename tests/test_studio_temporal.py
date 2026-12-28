"""Opt-in test for the combined, locally hosted Studio and Temporal mode."""

from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import tempfile
import unittest


@unittest.skipUnless(os.environ.get("FLOW_TEST_TEMPORAL_CLI"), "set FLOW_TEST_TEMPORAL_CLI")
class StudioTemporalTests(unittest.TestCase):
    def test_studio_resume_and_accept(self):
        from jiuliu_agent_flow.studio.backend import TemporalLedger
        from jiuliu_agent_flow.studio.service import Studio, TEMPLATES

        cli = Path(os.environ["FLOW_TEST_TEMPORAL_CLI"])
        job = "QY-012345abcdef"
        template = next(iter(TEMPLATES))
        with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(2) as requests:
            home = Path(tmp)

            def request(op, **extra):
                payload = dict(job=job, turn=1, **extra)
                return requests.submit(studio.request, op, payload).result(timeout=45)["current"]

            with TemporalLedger(home, cli) as ledger:
                studio = Studio(home, ledger=ledger)
                self.assertEqual(studio.engine, "temporal")
                initial = request("create", title="本地模拟任务", template=template)
                self.assertEqual(initial["stage"], "employee")
                with self.assertRaisesRegex(RuntimeError, "锁定"):
                    with TemporalLedger(home, cli):
                        self.fail("two servers acquired the same directory")
                supplied = request("employee", provided=list(TEMPLATES[template]["items"]), note="")
                self.assertEqual(supplied["stage"], "research")
                run = supplied["state"]["run_id"]

            self.assertTrue((home / "temporal.db").is_file())
            with TemporalLedger(home, cli) as ledger:
                studio = Studio(home, ledger=ledger)
                restored = request("state")
                self.assertEqual(restored["state"]["run_id"], run)
                self.assertEqual(restored["history"], supplied["history"])
                self.assertEqual(request("research")["stage"], "check")
                checked = request("check")
                self.assertEqual(checked["result"]["decision"], "ready")
                final = request("accept")
                self.assertEqual(final["stage"], "done")
                self.assertTrue(final["state"]["feedback_complete"])
                self.assertEqual(final["state"]["run_id"], run)
                self.assertEqual(len(final["history"]), 21)
                self.assertEqual(ledger.history(job), final["history"])
                self.assertFalse((home / "flow.sqlite").exists())
