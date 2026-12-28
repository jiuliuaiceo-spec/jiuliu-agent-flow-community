"""Synthetic tests against the installed package. No network or external services."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from jiuliu_agent_flow import Flow, FlowError


JOB = "example01"


class JournalTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.path = Path(work.name) / "demo.db"
        self.flow = Flow(self.path)
        self.addCleanup(self.flow.close)
        self.flow.create(JOB, ["writer", "reviewer"], task_ref="brief-01")

    def send(self, key, kind, node="writer", revision=1, **kwargs):
        return self.flow.record(JOB, key, node, kind, revision=revision, **kwargs)

    def claim(self, node="writer", revision=1):
        for kind in ("dispatched", "received", "accepted"):
            self.send(f"{node}-{revision}-{kind}", kind, node, revision)

    def test_create_is_idempotent_not_reassignable(self):
        self.assertFalse(self.flow.create(JOB, ["writer", "reviewer"], task_ref="brief-01"))
        for targets, ref in ((["writer"], "brief-01"), (["writer", "reviewer"], "other")):
            with self.assertRaisesRegex(FlowError, "job_conflict"):
                self.flow.create(JOB, targets, task_ref=ref)
        self.assertEqual(self.flow.get(JOB)["ready"], ["writer", "reviewer"])

    def test_validation(self):
        for targets in ([], ["a", "a"], ["a", "bad name"], [f"n{i}" for i in range(33)]):
            with self.assertRaisesRegex(FlowError, "invalid_targets"):
                self.flow.create("another1", targets, task_ref="item")
        with self.assertRaisesRegex(FlowError, "not_a_target"):
            self.send("dispatch", "dispatched", node="observer")
        with self.assertRaisesRegex(FlowError, "unknown_job"):
            self.flow.get("another1")
        with self.assertRaisesRegex(FlowError, "invalid_revision"):
            self.send("dispatch", "dispatched", revision=True)
        with self.assertRaisesRegex(FlowError, "invalid_ref"):
            self.send("dispatch", "dispatched", ref="line\nbreak")
        self.assertEqual(self.flow.history(JOB), [])

    def test_invalid_transition_does_not_reserve_id(self):
        with self.assertRaisesRegex(FlowError, "invalid_transition"):
            self.send("receipt1", "done")
        self.assertTrue(self.send("receipt1", "dispatched"))
        self.assertEqual(self.flow.get(JOB)["event_count"], 1)

    def test_reopen_and_retry_or_conflict(self):
        self.send("receipt1", "dispatched", ref="first")
        self.send("receipt2", "received")
        original = self.flow.history(JOB)
        self.flow.close()
        with Flow(self.path) as other:
            self.assertFalse(other.record(
                JOB, "receipt1", "writer", "dispatched", revision=1, ref="first"
            ))
            with self.assertRaisesRegex(FlowError, "event_conflict"):
                other.record(JOB, "receipt1", "writer", "dispatched", revision=1, ref="new")
            self.assertEqual(other.history(JOB), original)
            self.assertTrue(other.record(JOB, "receipt3", "writer", "accepted", revision=1))

    def test_questions_block_delivery_and_are_node_scoped(self):
        self.claim()
        self.claim("reviewer")
        self.send("question1", "question", ref="item-02")
        self.assertEqual(self.flow.get(JOB)["status"], "waiting_answer")
        with self.assertRaisesRegex(FlowError, "pending_questions"):
            self.send("delivery1", "done")
        with self.assertRaisesRegex(FlowError, "unknown_question"):
            self.send("answer01", "answer", node="reviewer", reply_to="question1")
        self.send("answer01", "answer", reply_to="question1")
        self.send("delivery1", "done")

    def test_resume_restores_previous_phase(self):
        self.claim()
        self.send("working1", "working")
        self.send("blocked1", "blocked")
        with self.assertRaisesRegex(FlowError, "invalid_transition"):
            self.send("working2", "done")
        with Flow(self.path) as resumed:
            resumed.record(JOB, "unblocked", "writer", "resumed", revision=1)
            self.assertEqual(resumed.get(JOB)["nodes"]["writer"]["status"], "working")

    def test_return_resubmit_and_late_delivery(self):
        self.claim()
        self.send("delivery1", "done")
        self.send("review01", "reviewed", ref="check1")
        self.send("returned1", "returned")
        self.send("resubmit1", "resubmitted")
        self.assertFalse(self.send("resubmit1", "resubmitted"))
        self.claim(revision=2)
        with self.assertRaisesRegex(FlowError, "revision_conflict"):
            self.send("oldreply", "done")
        node = self.flow.get(JOB)["nodes"]["writer"]
        self.assertEqual(node["revision"], 2)
        self.assertFalse(node["reviewed"])
        self.assertIsNone(node["review_ref"])
        self.assertTrue(self.send("delivery2", "done", revision=2))

    def test_failed_is_not_success_and_feedback_closes(self):
        self.claim()
        self.claim("reviewer")
        self.send("delivery1", "done")
        self.send("delivery2", "failed", node="reviewer")
        self.assertEqual(self.flow.get(JOB)["status"], "awaiting_feedback")
        self.send("feedback1", "feedback")
        self.assertFalse(self.flow.get(JOB)["terminal"])
        self.send("feedback2", "feedback", node="reviewer")
        result = self.flow.get(JOB)
        self.assertTrue(result["terminal"])
        self.assertEqual(result["status"], "failed")
        self.assertFalse(self.send("feedback1", "feedback"))
        with self.assertRaisesRegex(FlowError, "node_closed"):
            self.send("returned1", "returned")

    def test_reminder_clock_is_replayed(self):
        now = datetime(2026, 1, 1, tzinfo=timezone.utc)
        with patch("jiuliu_agent_flow.flow._now", return_value=now):
            self.send("dispatch", "dispatched")
            with self.assertRaisesRegex(FlowError, "reminder_not_due"):
                self.send("reminder", "reminder")
        with patch("jiuliu_agent_flow.flow._now", return_value=now + timedelta(minutes=30)):
            self.assertTrue(self.flow.get(JOB)["nodes"]["writer"]["reminder_due"])
            self.send("reminder", "reminder")
            self.assertFalse(self.flow.get(JOB)["nodes"]["writer"]["reminder_due"])

    def test_concurrent_retries_commit_once(self):
        def worker(_):
            with Flow(self.path) as other:
                return other.record(JOB, "dispatch", "writer", "dispatched", revision=1)

        with ThreadPoolExecutor(max_workers=6) as pool:
            outcomes = list(pool.map(worker, range(12)))
        self.assertEqual(sum(outcomes), 1)
        self.assertEqual(len(self.flow.history(JOB)), 1)

    def test_transaction_failure_leaves_no_receipt(self):
        with sqlite3.connect(self.path) as sql:
            sql.execute("""CREATE TRIGGER stop_update BEFORE UPDATE ON flow_tasks
                           BEGIN SELECT RAISE(ABORT, 'simulated interruption'); END""")
        sql.close()
        with self.assertRaises(sqlite3.IntegrityError):
            self.send("dispatch", "dispatched")
        self.assertEqual(self.flow.history(JOB), [])
        with sqlite3.connect(self.path) as sql:
            sql.execute("DROP TRIGGER stop_update")
        sql.close()
        self.assertTrue(self.send("dispatch", "dispatched"))

    def test_incomplete_journal_fails_closed(self):
        self.send("dispatch", "dispatched")
        with sqlite3.connect(self.path) as sql:
            sql.execute("DELETE FROM flow_events")
        sql.close()
        with self.assertRaisesRegex(FlowError, "journal_mismatch"):
            self.flow.get(JOB)

    def test_process_lost_response_then_cli_retry(self):
        snippet = (
            "import os,sys; from jiuliu_agent_flow import Flow; "
            "f=Flow(sys.argv[1]); "
            "f.record('example01','dispatch','writer','dispatched',revision=1); "
            "os._exit(77)"
        )
        first = subprocess.run([sys.executable, "-I", "-B", "-c", snippet, str(self.path)])
        self.assertEqual(first.returncode, 77)
        cmd = [sys.executable, "-I", "-B", "-m", "jiuliu_agent_flow", "--db", str(self.path)]
        args = ["record", JOB, "dispatch", "writer", "dispatched", "--revision", "1"]
        retry = subprocess.run(cmd + args, check=True, capture_output=True)
        self.assertFalse(json.loads(retry.stdout)["recorded"])
        conflict = subprocess.run(cmd + args + ["--ref", "other"], capture_output=True)
        self.assertEqual(conflict.returncode, 1)
        self.assertEqual(json.loads(conflict.stderr), {"error": "event_conflict"})
        self.assertEqual(self.flow.get(JOB)["event_count"], 1)


if __name__ == "__main__":
    unittest.main()
