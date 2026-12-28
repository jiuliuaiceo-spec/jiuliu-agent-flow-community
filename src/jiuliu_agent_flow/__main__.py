"""Command line entry point for local coordination."""

import argparse
import json
import sqlite3
import sys

from . import Flow, FlowError, __version__


def main():
    parser = argparse.ArgumentParser(prog="jiuliu-agent-flow")
    parser.add_argument("--version", action="version", version=__version__)
    parser.add_argument("--db", required=True, help="local SQLite file")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("create", "record", "show", "history"):
        command = commands.add_parser(name)
        command.add_argument("job_id")
        if name == "create":
            command.add_argument("targets", nargs="+")
            command.add_argument("--task-ref", required=True)
        elif name == "record":
            command.add_argument("event_id")
            command.add_argument("node")
            command.add_argument("kind")
            command.add_argument("--revision", type=int, required=True)
            command.add_argument("--ref")
            command.add_argument("--reply-to")
    args = parser.parse_args()
    try:
        with Flow(args.db) as flow:
            if args.command == "create":
                changed = flow.create(args.job_id, args.targets, task_ref=args.task_ref)
                result = {"created": changed, "job_id": args.job_id}
            elif args.command == "record":
                changed = flow.record(
                    args.job_id, args.event_id, args.node, args.kind,
                    revision=args.revision, ref=args.ref, reply_to=args.reply_to,
                )
                result = {"recorded": changed, "event_id": args.event_id}
            elif args.command == "history":
                result = flow.history(args.job_id)
            else:
                result = flow.get(args.job_id)
    except (FlowError, sqlite3.Error, ValueError) as exc:
        code = exc.code if isinstance(exc, FlowError) else "storage_error"
        print(json.dumps({"error": code}), file=sys.stderr)
        return 1
    print(json.dumps(result, sort_keys=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
