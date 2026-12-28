"""Deterministic state. Application code and business effects stay outside workflows."""

from temporalio import workflow
from temporalio.exceptions import ApplicationError

from ._machine import HubError, Machine, REF, check, event_input, ident, instant, public, stamp


def receipt(data, now):
    """Validate the full envelope, including the mandatory revision."""
    required = {"event_id", "node", "kind", "revision"}
    check(type(data) is dict and required <= set(data) <= required | {"ref", "reply_to"},
          "invalid_event")
    return event_input({**data, "at": stamp(now)})


@workflow.defn(name="JiuliuAgentFlowV1")
class FlowWorkflow:
    @workflow.init
    def __init__(self, task: dict):
        now = workflow.now()
        info = workflow.info()
        try:
            check(type(task) is dict and set(task) == {"job_id", "targets", "task_ref"},
                  "invalid_job")
            check(task["job_id"] == info.workflow_id, "job_conflict")
            self.task_ref = task["task_ref"]
            check(type(self.task_ref) is str and REF.fullmatch(self.task_ref), "invalid_ref")
            self.machine = Machine({"job_id": task["job_id"], "targets": task["targets"],
                                    "created_at": stamp(now)}, info.run_id, now)
        except HubError as exc:
            raise ApplicationError(exc.code, type="FlowError", non_retryable=True) from None
        self.events = {}

    @workflow.run
    async def run(self, task: dict) -> dict:
        await workflow.wait_condition(
            lambda: self.machine.closed() and workflow.all_handlers_finished()
        )
        return self.snapshot()

    @workflow.update
    def record(self, data: dict) -> bool:
        try:
            check(type(data) is dict, "invalid_event")
            previous = self.events.get(ident(data.get("event_id")))
            now = workflow.now() if previous is None else instant(previous["at"])
            event = receipt(data, now)
            if not self.machine.apply(event, now):
                return False
            self.events[event["event_id"]] = event
            return True
        except HubError as exc:
            raise ApplicationError(exc.code, type="FlowError", non_retryable=True) from None

    @workflow.query
    def snapshot(self) -> dict:
        return {**public(self.machine.snapshot(), workflow.now()), "task_ref": self.task_ref}

    @workflow.query
    def history(self) -> list[dict]:
        return list(self.events.values())
