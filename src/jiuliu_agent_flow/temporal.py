"""Optional async client and worker. Install the temporal extra to use this module."""

import argparse
import asyncio
from datetime import datetime, timezone

from temporalio.client import Client, WorkflowUpdateFailedError
from temporalio.common import WorkflowIDReusePolicy
from temporalio.exceptions import ApplicationError, WorkflowAlreadyStartedError
from temporalio.service import RPCError, RPCStatusCode
from temporalio.worker import Worker

from ._machine import HubError, REF, check, ident, instant, job_input, public, stamp
from ._workflow import FlowWorkflow, receipt

DEFAULT_QUEUE = "jiuliu-flow-v1"


def make_worker(client: Client, *, task_queue: str = DEFAULT_QUEUE) -> Worker:
    """Create a sandboxed worker on a caller-provided Temporal connection."""
    return Worker(client, task_queue=task_queue, workflows=[FlowWorkflow])


class TemporalFlow:
    """Send receipts to Temporal. Namespace, TLS and credentials belong to the client."""

    def __init__(self, client: Client, *, task_queue: str = DEFAULT_QUEUE):
        self.client = client
        self.task_queue = task_queue

    def _handle(self, job_id):
        return self.client.get_workflow_handle(ident(job_id))

    async def create(self, job_id, targets, *, task_ref) -> bool:
        check(type(task_ref) is str and REF.fullmatch(task_ref), "invalid_ref")
        job_input({"job_id": job_id, "targets": targets,
                   "created_at": stamp(datetime.now(timezone.utc))})
        try:
            await self.client.start_workflow(
                FlowWorkflow.run, {"job_id": job_id, "targets": targets, "task_ref": task_ref},
                id=job_id, task_queue=self.task_queue,
                id_reuse_policy=WorkflowIDReusePolicy.REJECT_DUPLICATE,
            )
        except WorkflowAlreadyStartedError:
            current = await self.get(job_id)
            check(current["targets"] == targets and current["task_ref"] == task_ref,
                  "job_conflict")
            return False
        return True

    async def _query(self, job_id, query):
        try:
            return await self._handle(job_id).query(query)
        except RPCError as exc:
            if exc.status == RPCStatusCode.NOT_FOUND:
                raise HubError("unknown_job") from None
            raise

    async def get(self, job_id) -> dict:
        state = await self._query(job_id, FlowWorkflow.snapshot)
        # A query need not advance workflow time. Refresh read-only hints at the client.
        return public(state, datetime.now(timezone.utc))

    async def history(self, job_id) -> list[dict]:
        return await self._query(job_id, FlowWorkflow.history)

    async def record(self, job_id, event_id, node, kind, *, revision, ref=None,
                     reply_to=None) -> bool:
        data = {"event_id": event_id, "node": node, "kind": kind, "revision": revision}
        if ref is not None:
            data["ref"] = ref
        if reply_to is not None:
            data["reply_to"] = reply_to
        receipt(data, datetime.now(timezone.utc))
        try:
            return await self._handle(job_id).execute_update(FlowWorkflow.record, data)
        except WorkflowUpdateFailedError as exc:
            if isinstance(exc.cause, ApplicationError) and exc.cause.type == "FlowError":
                raise HubError(exc.cause.message) from None
            raise
        except RPCError as exc:
            if exc.status != RPCStatusCode.NOT_FOUND:
                raise
            # Updates cannot run after the closing feedback. Resolve lost replies from
            # retained history without starting another workflow or executing any work.
            for event in await self.history(job_id):
                if event["event_id"] == event_id:
                    check(event == receipt(data, instant(event["at"])), "event_conflict")
                    return False
            raise HubError("node_closed") from None


async def _serve(args):
    client = await Client.connect(args.address, namespace=args.namespace)
    await make_worker(client, task_queue=args.task_queue).run()


def main():
    parser = argparse.ArgumentParser(description="Start a LIVING FLOW Temporal worker")
    parser.add_argument("--address", default="127.0.0.1:7233")
    parser.add_argument("--namespace", default="default")
    parser.add_argument("--task-queue", default=DEFAULT_QUEUE)
    try:
        asyncio.run(_serve(parser.parse_args()))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
