"""Deterministic task, receipt and revision rules. No transport or agent execution.

Community adaptation: named targets and ordinary receipts only.
"""
import copy
from datetime import datetime, timedelta, timezone
import hashlib
import json
import re

NODE = re.compile(r"[A-Za-z][A-Za-z0-9_-]{0,63}")
MAX_TARGETS = 32
IDENT = re.compile("[A-Za-z0-9_-]{8,96}")
REF = re.compile("[A-Za-z0-9_.:-]{1,128}")
ISO = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?(?:Z|\+00:00)")
INTERVAL = timedelta(minutes=30)
MAX_REMINDERS = 24
MAX_EVENTS = 2048
FINAL = ("done", "failed")
ACTIVE = ("received", "accepted", "working")
STEPS = {
    "dispatched": ("ready",), "received": ("dispatched",), "accepted": ("received",),
    "working": ("accepted",), "question": ACTIVE + ("blocked",) + FINAL,
    "answer": ACTIVE + ("blocked",) + FINAL, "reviewed": ("done",),
    "blocked": ("dispatched",) + ACTIVE, "resumed": ("blocked",),
    "returned": FINAL, "resubmitted": ("returned",),
    "done": ("accepted", "working"), "failed": ("dispatched",) + ACTIVE,
    "feedback": FINAL, "reminder": ("dispatched", "blocked") + ACTIVE + ("returned",) + FINAL,
}


class HubError(Exception):
    """Only stable codes cross the public interface."""
    def __init__(self, code: str):
        self.code = code
        super().__init__(code)


def check(condition, code):
    if not condition:
        raise HubError(code)


def ident(value):
    check(type(value) is str and IDENT.fullmatch(value), "invalid_id")
    return value


def instant(text):
    check(type(text) is str and ISO.fullmatch(text), "invalid_time")
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        raise HubError("invalid_time") from None


def stamp(t):
    return t.astimezone(timezone.utc).isoformat(timespec="microseconds").replace("+00:00", "Z")


def job_input(value):
    check(type(value) is dict and set(value) == {"job_id", "targets", "created_at"}, "invalid_job")
    nodes = value["targets"]
    check(type(nodes) is list and 1 <= len(nodes) <= MAX_TARGETS
          and all(type(n) is str and NODE.fullmatch(n) for n in nodes)
          and len(nodes) == len(set(nodes)), "invalid_targets")
    return {"job_id": ident(value["job_id"]), "targets": list(nodes),
            "created_at": stamp(instant(value["created_at"]))}


def event_input(value):
    required = {"event_id", "node", "kind", "at"}
    check(type(value) is dict and required <= set(value) <= required | {"ref", "revision", "reply_to"},
          "invalid_event")
    e = dict(value)
    ident(e["event_id"])
    check(type(e["node"]) is str and NODE.fullmatch(e["node"]), "invalid_node")
    check(type(e["kind"]) is str and e["kind"] in STEPS, "invalid_kind")
    e["at"] = stamp(instant(e["at"]))
    if "revision" in e:
        check(type(e["revision"]) is int and 1 <= e["revision"] <= MAX_EVENTS, "invalid_revision")
    if "ref" in e:
        check(type(e["ref"]) is str and REF.fullmatch(e["ref"]), "invalid_ref")
    if e["kind"] == "reviewed":
        check("ref" in e,"review_ref_required")
    if e["kind"] == "answer":
        ident(e.get("reply_to"))
    else:
        check("reply_to" not in e, "unexpected_reply_to")
    return e


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def initial_node(t):
    return {"status":"ready", "ready":True, "revision":1, "last_event_id":None,
            "last_at":None, "last_ref":None, "pending_questions":[], "feedback":False,
            "reminders":0, "progress_at":stamp(t), "paused_from":None,
            "reviewed":False, "review_ref":None}


def can_remind(n):
    return not n["feedback"] and n["status"] in STEPS["reminder"] and n["reminders"] < MAX_REMINDERS


def next_due(n):
    return instant(n["progress_at"]) + INTERVAL if can_remind(n) else None


def status(nodes):
    states = {n["status"] for n in nodes.values()}
    if all(n["feedback"] for n in nodes.values()):
        return "failed" if "failed" in states else "done"
    if any(n["pending_questions"] for n in nodes.values()):
        return "waiting_answer"
    if "returned" in states:
        return "returned"
    if "blocked" in states:
        return "blocked"
    if states <= set(FINAL):
        return "awaiting_feedback"
    return next(iter(states)) if len(states) == 1 else "working"


def public(raw, now):
    """Compute clock-based hints at the read boundary. No scheduled wake or resend."""
    value = copy.deepcopy(raw)
    value.pop("_digests", None)
    for n in value["nodes"].values():
        deadline = next_due(n)
        n["next_reminder_at"] = stamp(deadline) if deadline else None
        n["reminder_due"] = bool(deadline and now >= deadline)
    return value


class Machine:
    def __init__(self, job, run_id, now):
        self.job = job_input(job)
        self.run_id = run_id
        self.nodes = {n:initial_node(now) for n in self.job["targets"]}
        self.digests = {}

    def closed(self):
        return all(n["feedback"] for n in self.nodes.values())

    def snapshot(self):
        return {**self.job, "workflow_id":self.job["job_id"], "run_id":self.run_id,
                "nodes":copy.deepcopy(self.nodes), "status":status(self.nodes),
                "ready":[k for k,n in self.nodes.items() if n["ready"]],
                "terminal":self.closed(), "feedback_complete":self.closed(),
                "event_count":len(self.digests), "event_ids":list(self.digests),
                "_digests":dict(self.digests)}

    def apply(self, event, now):
        e = event_input(event)
        eid, kind, node = e["event_id"], e["kind"], e["node"]
        digest = fingerprint(e)
        if eid in self.digests:
            check(self.digests[eid] == digest, "event_conflict")
            return False
        check(node in self.nodes, "not_a_target")
        n = self.nodes[node]
        check(not n["feedback"], "node_closed")
        check(e.get("revision", n["revision"]) == n["revision"], "revision_conflict")
        check(n["status"] in STEPS[kind], "invalid_transition")
        # Leave room for outstanding answers, results, and explicit feedback on every node.
        reserve = sum(len(v["pending_questions"]) + 6 for v in self.nodes.values() if not v["feedback"])
        if kind in ("question", "reminder", "returned", "working", "blocked", "reviewed"):
            check(len(self.digests) + reserve + 2 < MAX_EVENTS, "history_limit")
        check(len(self.digests) < MAX_EVENTS, "history_limit")
        if kind in FINAL + ("reviewed","returned","feedback"):
            check(not n["pending_questions"], "pending_questions")
        if kind == "question":
            check(len(n["pending_questions"]) < 16, "question_limit")
            n["pending_questions"].append(eid)
        elif kind == "answer":
            check(e["reply_to"] in n["pending_questions"], "unknown_question")
            n["pending_questions"].remove(e["reply_to"])
        elif kind == "blocked":
            n["paused_from"] = n["status"]
            n["status"] = "blocked"
        elif kind == "reviewed":
            check(not n["reviewed"], "already_reviewed")
            n.update(reviewed=True,review_ref=e["ref"])
        elif kind == "returned":
            n.update(status="returned",reviewed=False,review_ref=None)
        elif kind == "resumed":
            n["status"] = n["paused_from"]
            n["paused_from"] = None
        elif kind == "resubmitted":
            n["revision"] += 1
            n["status"] = "ready"
        elif kind == "feedback":
            n["feedback"] = True
        elif kind == "reminder":
            due = next_due(n)
            check(due and now >= due, "reminder_not_due")
            n["reminders"] += 1
        else:
            n["status"] = kind
        n.update(last_event_id=eid, last_at=e["at"], last_ref=e.get("ref"),
                 ready=n["status"] == "ready", progress_at=stamp(now))
        self.digests[eid] = digest
        return True
