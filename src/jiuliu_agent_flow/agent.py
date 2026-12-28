"""Bind application handlers to named nodes without running code in the journal."""

from dataclasses import dataclass
from typing import Callable

from ._machine import NODE, REF, HubError, check, fingerprint, ident
from .flow import Flow


@dataclass(frozen=True)
class TaskContext:
    job_id: str
    node: str
    task_ref: str
    revision: int
    operation_id: str


class Agent:
    """A node-scoped client, not an authentication or permission boundary."""

    def __init__(self, flow: Flow, node: str):
        check(type(node) is str and NODE.fullmatch(node), "invalid_node")
        self.flow = flow
        self.node = node

    def state(self, job_id: str) -> dict:
        nodes = self.flow.get(job_id)["nodes"]
        check(self.node in nodes, "not_a_target")
        return nodes[self.node]

    def record(self, job_id, event_id, kind, *, revision, ref=None, reply_to=None) -> bool:
        return self.flow.record(job_id, event_id, self.node, kind, revision=revision,
                                ref=ref, reply_to=reply_to)

    def run(self, job_id: str, operation_id: str, handler: Callable[[TaskContext], str],
            *, revision: int) -> str:
        """Claim a dispatched node once. Never blindly repeat a handler after a crash."""
        ident(operation_id)
        check(callable(handler), "invalid_handler")
        check(type(revision) is int and revision > 0, "invalid_revision")
        state = self.state(job_id)
        check(state["revision"] == revision, "revision_conflict")
        key = fingerprint([job_id, self.node, revision, operation_id])

        def step(kind, ref=None):
            return self.record(job_id, key + "-" + kind, kind, revision=revision, ref=ref)

        # The SQLite write transaction serializes concurrent attempts to claim the node.
        if not step("received"):
            for event in self.flow.history(job_id):
                if event["event_id"] == key + "-done" and event["kind"] == "done":
                    return event["ref"]
            raise HubError("operation_needs_review")

        step("accepted")
        step("working")
        ctx = TaskContext(job_id, self.node, self.flow.get(job_id)["task_ref"],
                          revision, operation_id)
        try:
            result = handler(ctx)
            check(type(result) is str and REF.fullmatch(result), "invalid_ref")
        except Exception as exc:
            try:
                step("blocked", "handler_failed")
            except Exception:
                exc.add_note("Could not record blocked. Check node state before resuming.")
            raise
        step("done", result)
        return result
