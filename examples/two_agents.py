"""Two local participants. Each open simulates a new client process."""

from pathlib import Path
from tempfile import TemporaryDirectory

from jiuliu_agent_flow import Flow


def run(path):
    task = "example01"
    with Flow(path) as client:
        client.create(task, ["writer", "reviewer"], task_ref="brief-01")
        for role in ("writer", "reviewer"):
            for kind in ("dispatched", "received", "accepted", "working"):
                client.record(task, f"{role}-{kind}", role, kind, revision=1)
        client.record(task, "draft-v1", "writer", "done", revision=1, ref="draft-01")
        client.record(task, "fixes-01", "writer", "returned", revision=1, ref="notes-01")
        client.record(task, "pause-01", "reviewer", "blocked", revision=1)
        print("Saved:", client.get(task)["status"])

    with Flow(path) as client:
        retry = client.record(task, "pause-01", "reviewer", "blocked", revision=1)
        print("Duplicate changed state:", retry)
        client.record(task, "retry-01", "writer", "resubmitted", revision=1)
        for kind in ("dispatched", "received", "accepted", "done"):
            client.record(task, f"second-{kind}", "writer", kind, revision=2, ref="draft-02")
        client.record(task, "resume-01", "reviewer", "resumed", revision=1)
        client.record(task, "report-01", "reviewer", "done", revision=1, ref="decision-01")
        print("Both delivered:", client.get(task)["status"])
        client.record(task, "check-01", "writer", "reviewed", revision=2, ref="decision-01")
        for role, revision in (("writer", 2), ("reviewer", 1)):
            client.record(task, f"ack-{role}", role, "feedback", revision=revision)
        state = client.get(task)
        print(task, state["status"], "writer revision", state["nodes"]["writer"]["revision"])
        return state


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        run(Path(folder) / "example.db")
