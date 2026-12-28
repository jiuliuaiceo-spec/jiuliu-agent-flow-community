import tempfile
import unittest
from pathlib import Path

from jiuliu_agent_flow import Agent, Flow, FlowError, TaskContext


class AgentTests(unittest.TestCase):
    job = "sdk-demo-001"

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "flow.db"
        self.flow = Flow(self.path)
        self.addCleanup(self.flow.close)
        self.flow.create(self.job, ["writer", "editor"], task_ref="brief-A")
        self.writer = Agent(self.flow, "writer")
        self.editor = Agent(self.flow, "editor")
        self.writer.record(self.job, "send-writer", "dispatched", revision=1)
        self.editor.record(self.job, "send-editor", "dispatched", revision=1)

    def test_two_handlers_and_no_duplicate_effect(self):
        calls = []

        def write(task):
            calls.append(task)
            return "draft-v1"

        self.assertEqual(self.writer.run(self.job, "write-first", write, revision=1), "draft-v1")
        with Flow(self.path) as reopened:
            self.assertEqual(Agent(reopened, "writer").run(
                self.job, "write-first", write, revision=1), "draft-v1")
        self.assertEqual(calls, [TaskContext(self.job, "writer", "brief-A", 1, "write-first")])
        self.assertEqual(self.writer.state(self.job)["status"], "done")
        self.assertEqual(self.editor.state(self.job)["status"], "dispatched")
        self.editor.run(self.job, "read-first", lambda ctx: "review-v1", revision=1)
        self.assertEqual(self.flow.get(self.job)["status"], "awaiting_feedback")
        for agent in (self.writer, self.editor):
            agent.record(self.job, "feedback-" + agent.node, "feedback", revision=1)
        self.assertEqual(self.flow.get(self.job)["status"], "done")

    def test_bad_result_blocks_without_storing_body(self):
        with self.assertRaisesRegex(FlowError, "invalid_ref"):
            self.writer.run(self.job, "bad-result", lambda ctx: "not a reference", revision=1)
        self.assertEqual(self.writer.state(self.job)["status"], "blocked")
        self.assertNotIn("not a reference", str(self.flow.history(self.job)))

    def test_failed_operation_requires_review_before_manual_recovery(self):
        calls = []

        def fail(task):
            calls.append(task)
            raise ValueError("synthetic example: review before retry")

        with self.assertRaisesRegex(ValueError, "synthetic example"):
            self.writer.run(self.job, "write-fails", fail, revision=1)
        self.assertEqual(self.writer.state(self.job)["status"], "blocked")
        self.assertNotIn("synthetic example", str(self.flow.history(self.job)))
        with self.assertRaisesRegex(FlowError, "operation_needs_review"):
            self.writer.run(self.job, "write-fails", fail, revision=1)
        self.assertEqual(len(calls), 1)
        self.writer.record(self.job, "reviewed-operation", "resumed", revision=1)
        self.writer.record(self.job, "recovered-result", "done", revision=1, ref="checked")
        self.assertEqual(self.writer.state(self.job)["last_ref"], "checked")

    def test_stale_revision_cannot_start_or_recover_previous_result(self):
        self.writer.run(self.job, "write-first", lambda ctx: "draft-v1", revision=1)
        self.writer.record(self.job, "needs-edits", "returned", revision=1)
        self.writer.record(self.job, "retry-002", "resubmitted", revision=1)
        with self.assertRaisesRegex(FlowError, "revision_conflict"):
            self.writer.run(self.job, "write-first", lambda ctx: self.fail(), revision=1)
        self.assertEqual(self.writer.state(self.job)["revision"], 2)

    def test_node_and_input_validation(self):
        with self.assertRaisesRegex(FlowError, "invalid_node"):
            Agent(self.flow, "unrecognized node")
        with self.assertRaisesRegex(FlowError, "not_a_target"):
            Agent(self.flow, "guest").state(self.job)
        with self.assertRaisesRegex(FlowError, "invalid_handler"):
            self.writer.run(self.job, "not-callable", None, revision=1)
        self.assertEqual(self.writer.state(self.job)["status"], "dispatched")
