"""LIVING FLOW. Compare three explicit receipt policies on the same synthetic input.

Run after installation: python -I -B examples/compare_receipts.py
The subprocesses use separate connections, local temporary files and no network.
"""
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory

from jiuliu_agent_flow import Flow, FlowError


JOB = "article-01"
NODES = ["writer", "editor"]


@dataclass(frozen=True)
class Receipt:
    event: str
    kind: str
    revision: int
    node: str = "writer"
    ref: str | None = None
    reply_to: str | None = None


def start(node, revision):
    return [
        Receipt(f"{node}-{revision}-{kind}", kind, revision, node)
        for kind in ("dispatched", "received", "accepted")
    ]


ROUND_TWO = start("writer", 2)
FIRST = [
    *start("writer", 1),
    Receipt("draft-01", "done", 1, ref="draft-v1"),
    Receipt("return-01", "returned", 1, ref="fix-title"),
    Receipt("reopen-02", "resubmitted", 1),
    *ROUND_TWO,
]
SECOND = [
    ROUND_TWO[0],  # Exact replay of the round-two dispatch after acceptance.
    Receipt("late-old", "done", 1, ref="draft-v1"),  # Different ID, old revision.
    Receipt("writing2", "working", 2),
    Receipt("question1", "question", 2, ref="confirm-date"),
    Receipt("too-early", "done", 2, ref="draft-v2"),
    Receipt("answer01", "answer", 2, ref="next-week", reply_to="question1"),
    Receipt("draft-02", "done", 2, ref="draft-v2"),
    *start("editor", 1),
    Receipt("edit-end", "done", 1, "editor", ref="review-v1"),
    Receipt("ack-write", "feedback", 2),
    Receipt("ack-edit", "feedback", 1, "editor"),
]


def latest(db, policy, r):
    """One current receipt per node. The versioned variant adds one guard."""
    current = db.execute(
        "SELECT revision FROM latest WHERE policy=? AND job=? AND node=?",
        (policy, JOB, r.node),
    ).fetchone()
    if policy == "versioned" and r.revision != (current[0] if current else 1):
        return "revision_conflict"
    revision = r.revision + int(r.kind == "resubmitted")
    db.execute(
        "INSERT OR REPLACE INTO latest VALUES (?,?,?,?,?,?)",
        (policy, JOB, r.node, r.event, r.kind, revision),
    )
    return "written"


def log_receipt(flow, r):
    try:
        changed = flow.record(
            JOB, r.event, r.node, r.kind, revision=r.revision, ref=r.ref, reply_to=r.reply_to
        )
    except FlowError as exc:
        return exc.code
    return "written" if changed else "duplicate"


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def run(folder, phase):
    db_path = folder / "comparison.sqlite"
    with closing(sqlite3.connect(db_path, isolation_level=None)) as db, Flow(folder / "flow.sqlite") as flow:
        if phase == "first":
            db.execute("""CREATE TABLE latest (
                policy TEXT, job TEXT, node TEXT, event TEXT, kind TEXT, revision INTEGER,
                PRIMARY KEY (policy, job, node))""")
            flow.create(JOB, NODES, task_ref="brief-01")
            batch = FIRST
        else:
            state = flow.get(JOB)["nodes"]["writer"]
            expected = [("accepted", 2)] * 2
            actual = db.execute(
                "SELECT kind,revision FROM latest WHERE job=? AND node='writer'", (JOB,)
            ).fetchall()
            require(actual == expected and (state["status"], state["revision"]) == expected[0],
                    "not all policies recovered the accepted second revision")
            require(len(flow.history(JOB)) == len(FIRST), "unexpected history after restart")
            print("reopen: all three recovered accepted v2")
            print("event | latest | versioned | flow | flow writer")
            batch = SECOND

        probes = {
            "writer-2-dispatched": ("written", "written", "duplicate", "accepted"),
            "late-old": ("written", "revision_conflict", "revision_conflict", "accepted"),
            "too-early": ("written", "written", "pending_questions", "working"),
        }
        for r in batch:
            results = (latest(db, "latest", r), latest(db, "versioned", r), log_receipt(flow, r))
            if phase == "second" and r.event in probes:
                writer = flow.get(JOB)["nodes"]["writer"]
                require((*results, writer["status"]) == probes[r.event] and writer["revision"] == 2,
                        f"unexpected outcome for {r.event}")
                print(" | ".join((r.event, *results, writer["status"] + " v2")))
            else:
                require(results == ("written",) * 3, f"unexpected denial for {r.event}")
            if r.event == "too-early":
                require(flow.get(JOB)["status"] == "waiting_answer", "open question was bypassed")
            if r.event == "edit-end":
                require(flow.get(JOB)["status"] == "awaiting_feedback", "premature closure")
                print("both delivered: awaiting_feedback")

        if phase == "second":
            history = flow.history(JOB)
            state = flow.get(JOB)
            require(len(history) == len(FIRST) + len(SECOND) - len(probes), "wrong event count")
            require(state["status"] == "done", "incomplete job")
            print(f"attempts={len(FIRST) + len(SECOND)} stored={len(history)} status={state['status']}")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        with TemporaryDirectory() as folder:
            for phase in ("first", "second"):
                subprocess.run(
                    [sys.executable, "-I", "-B", str(Path(__file__).resolve()), phase, folder],
                    check=True,
                )
    elif len(sys.argv) == 3 and sys.argv[1] in ("first", "second"):
        run(Path(sys.argv[2]), sys.argv[1])
    else:
        raise SystemExit("Usage: python -I -B examples/compare_receipts.py")
