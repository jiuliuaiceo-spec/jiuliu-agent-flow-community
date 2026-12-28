"""Single-file SQLite event journal. One Flow per thread or process."""

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from ._machine import (
    Machine, REF, check, event_input, ident, instant, job_input, public, stamp,
)


def _now():
    return datetime.now(timezone.utc)


def _encode(value):
    return json.dumps(value, separators=(",", ":"), sort_keys=True)


class Flow:
    """Store tasks and validated node receipts in a local database.

    A submission returns True on commit and False on an identical retry.
    A reused ID with a different request raises FlowError.
    """

    def __init__(self, path):
        self._db = sqlite3.connect(path, isolation_level=None, timeout=10)
        try:
            self._db.execute("PRAGMA foreign_keys = ON")
            self._db.execute("PRAGMA synchronous = FULL")
            with self._transaction(write=True):
                self._db.execute("""
                    CREATE TABLE IF NOT EXISTS flow_tasks (
                        job_id TEXT PRIMARY KEY NOT NULL,
                        spec TEXT NOT NULL,
                        task_ref TEXT NOT NULL,
                        event_count INTEGER NOT NULL DEFAULT 0
                    )
                """)
                self._db.execute("""
                    CREATE TABLE IF NOT EXISTS flow_events (
                        job_id TEXT NOT NULL REFERENCES flow_tasks(job_id),
                        seq INTEGER NOT NULL,
                        event_id TEXT NOT NULL,
                        body TEXT NOT NULL,
                        PRIMARY KEY (job_id, seq),
                        UNIQUE (job_id, event_id)
                    )
                """)
        except BaseException:
            self.close()
            raise

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def close(self):
        self._db.close()

    @contextmanager
    def _transaction(self, *, write=False):
        with self._db:
            # Take the write lock BEFORE looking up an idempotency key.
            self._db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield

    def create(self, job_id, targets, *, task_ref):
        """Create one task. Keep the ordered target list and ref stable on retries."""
        check(type(task_ref) is str and REF.fullmatch(task_ref), "invalid_ref")
        with self._transaction(write=True):
            spec = job_input({"job_id": job_id, "targets": targets, "created_at": stamp(_now())})
            existing = self._db.execute(
                "SELECT spec, task_ref FROM flow_tasks WHERE job_id=?", (job_id,)
            ).fetchone()
            if existing is not None:
                check(json.loads(existing[0])["targets"] == targets and existing[1] == task_ref,
                      "job_conflict")
                return False
            self._db.execute(
                "INSERT INTO flow_tasks(job_id,spec,task_ref) VALUES(?,?,?)",
                (job_id, _encode(spec), task_ref),
            )
            return True

    def _load(self, job_id):
        task = self._db.execute(
            "SELECT spec,task_ref,event_count FROM flow_tasks WHERE job_id=?", (ident(job_id),)
        ).fetchone()
        check(task is not None, "unknown_job")
        spec = json.loads(task[0])
        check(spec["job_id"] == job_id, "journal_mismatch")
        machine = Machine(spec, job_id, instant(spec["created_at"]))
        events = {}
        for seq, key, body in self._db.execute(
            "SELECT seq,event_id,body FROM flow_events WHERE job_id=? ORDER BY seq", (job_id,)
        ):
            event = json.loads(body)
            check(seq == len(events) + 1 and key == event["event_id"], "journal_mismatch")
            check(machine.apply(event, instant(event["at"])), "journal_mismatch")
            events[key] = event
        check(task[2] == len(events), "journal_mismatch")
        return machine, events, task[1]

    def record(self, job_id, event_id, node, kind, *, revision, ref=None, reply_to=None):
        """Append a receipt for one node's current revision, retryable by event ID."""
        with self._transaction(write=True):
            machine, events, _ = self._load(job_id)
            previous = events.get(ident(event_id))
            # Use the original acceptance time when a caller retries after a lost response.
            now = _now() if previous is None else instant(previous["at"])
            event = {
                "event_id": event_id, "node": node, "kind": kind,
                "at": stamp(now), "revision": revision,
            }
            if ref is not None:
                event["ref"] = ref
            if reply_to is not None:
                event["reply_to"] = reply_to
            event = event_input(event)
            if not machine.apply(event, now):
                return False
            self._db.execute(
                "INSERT INTO flow_events(job_id,seq,event_id,body) VALUES(?,?,?,?)",
                (job_id, len(events) + 1, event_id, _encode(event)),
            )
            self._db.execute(
                "UPDATE flow_tasks SET event_count=event_count+1 WHERE job_id=?", (job_id,)
            )
            return True

    def get(self, job_id):
        """Rebuild the current state from committed events in one read snapshot."""
        with self._transaction():
            machine, _, task_ref = self._load(job_id)
            return {**public(machine.snapshot(), _now()), "task_ref": task_ref}

    def history(self, job_id):
        """Return committed receipts in arrival order, including their original timestamps."""
        with self._transaction():
            _, events, _ = self._load(job_id)
            return list(events.values())
