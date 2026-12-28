"""Opt-in, loopback only. No external namespace or service is contacted."""

import asyncio
import os
import sys
import tempfile
from pathlib import Path
import unittest

from jiuliu_agent_flow import FlowError


@unittest.skipUnless(os.environ.get("FLOW_TEST_TEMPORAL_CLI"), "set FLOW_TEST_TEMPORAL_CLI")
class TemporalTests(unittest.IsolatedAsyncioTestCase):
    async def test_durable_workflow(self):
        from temporalio.testing import WorkflowEnvironment
        from jiuliu_agent_flow.temporal import TemporalFlow, make_worker

        binary = Path(os.environ["FLOW_TEST_TEMPORAL_CLI"]).resolve(strict=True)
        async with await WorkflowEnvironment.start_local(
            ip="127.0.0.1", ui=False, dev_server_existing_path=str(binary),
        ) as env:
            async with asyncio.timeout(90):
                flow = TemporalFlow(env.client)
                job = "temporal-demo-01"

                async def put(eid, kind, revision=1, **kwargs):
                    return await flow.record(job, eid, "editor", kind, revision=revision, **kwargs)

                async with make_worker(env.client):
                    with self.assertRaisesRegex(FlowError, "unknown_job"):
                        await flow.get(job)
                    self.assertTrue(await flow.create(job, ["editor"], task_ref="brief-1"))
                    self.assertFalse(await flow.create(job, ["editor"], task_ref="brief-1"))
                    with self.assertRaisesRegex(FlowError, "job_conflict"):
                        await flow.create(job, ["editor"], task_ref="brief-2")
                    results = await asyncio.gather(
                        put("dispatch-1", "dispatched"), put("dispatch-1", "dispatched"),
                    )
                    self.assertEqual(sorted(results), [False, True])
                    with self.assertRaisesRegex(FlowError, "event_conflict"):
                        await put("dispatch-1", "dispatched", ref="other")
                    await put("received-1", "received")
                    await put("accepted-1", "accepted")
                    await put("question-1", "question", ref="topic-A")
                    with self.assertRaisesRegex(FlowError, "pending_questions"):
                        await put("finished-1", "done")
                    initial = await flow.get(job)
                    self.assertEqual(initial["status"], "waiting_answer")
                    self.assertEqual(initial["event_count"], 4)

                # A fresh Worker has no cached workflow instance. Replay must restore it.
                async with make_worker(env.client):
                    after = await flow.get(job)
                    self.assertEqual(after["run_id"], initial["run_id"])
                    self.assertEqual(after["event_ids"], initial["event_ids"])
                    self.assertEqual(after["nodes"]["editor"]["pending_questions"], ["question-1"])
                    await put("answered-1", "answer", reply_to="question-1")
                    await put("finished-1", "done")
                    await put("returned-1", "returned")
                    await put("resubmit-1", "resubmitted")
                    with self.assertRaisesRegex(FlowError, "revision_conflict"):
                        await put("stale-001", "dispatched")
                    for step in ("dispatched", "received", "accepted", "done", "feedback"):
                        self.assertTrue(await put(step + "-0002", step, 2))

                    handle = env.client.get_workflow_handle(job)
                    terminal = await handle.result()
                    self.assertTrue(terminal["feedback_complete"])
                    self.assertEqual(terminal["status"], "done")
                    self.assertEqual(terminal["event_count"], 13)
                    self.assertEqual(terminal["nodes"]["editor"]["revision"], 2)
                    self.assertFalse(await put("feedback-0002", "feedback", 2))
                    with self.assertRaisesRegex(FlowError, "event_conflict"):
                        await put("feedback-0002", "feedback", 2, ref="changed")
                    with self.assertRaisesRegex(FlowError, "node_closed"):
                        await put("another-2", "feedback", 2)
                    self.assertFalse(await flow.create(job, ["editor"], task_ref="brief-1"))
                    events = await flow.history(job)
                    self.assertEqual([e["event_id"] for e in events], terminal["event_ids"])
                    self.assertNotIn("stale-001", terminal["event_ids"])
                    self.assertEqual((await flow.get(job))["run_id"], initial["run_id"])

    async def test_server_restart_and_client_example(self):
        from temporalio.testing import WorkflowEnvironment
        from jiuliu_agent_flow.temporal import TemporalFlow, make_worker

        binary = Path(os.environ["FLOW_TEST_TEMPORAL_CLI"]).resolve(strict=True)
        example = Path(__file__).resolve().parents[1] / "docs" / "temporal_client.py"
        with tempfile.TemporaryDirectory() as tmp:
            options = dict(ip="127.0.0.1", ui=False, dev_server_existing_path=str(binary),
                           dev_server_database_filename=str(Path(tmp) / "server.db"))
            job = "server-restart-01"
            async with asyncio.timeout(90):
                async with await WorkflowEnvironment.start_local(**options) as first:
                    async with make_worker(first.client):
                        flow = TemporalFlow(first.client)
                        await flow.create(job, ["editor", "writer"], task_ref="brief-B")
                        await flow.record(job, "dispatch-editor", "editor", "dispatched", revision=1)
                        original = await flow.get(job)

                async with await WorkflowEnvironment.start_local(**options) as second:
                    async with make_worker(second.client):
                        flow = TemporalFlow(second.client)
                        state = await flow.get(job)
                        self.assertEqual(state["run_id"], original["run_id"])
                        self.assertEqual(state["event_ids"], ["dispatch-editor"])
                        self.assertTrue(await flow.record(
                            job, "received-editor", "editor", "received", revision=1))
                        self.assertEqual((await flow.get(job))["ready"], ["writer"])
                        port = second.client.service_client.config.target_host.rsplit(":", 1)[1]
                        proc = await asyncio.create_subprocess_exec(
                            sys.executable, str(example), "--port", port,
                            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
                        try:
                            out, err = await proc.communicate()
                        finally:
                            if proc.returncode is None:
                                proc.kill()
                                await proc.wait()
                        self.assertEqual(proc.returncode, 0, err.decode(errors="replace")[-500:])
                        self.assertEqual(out.strip(), b"press-demo-002 done 7")
