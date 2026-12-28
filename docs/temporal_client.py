"""Local Temporal example. Start the server and worker before running this file."""

import argparse
import asyncio

from temporalio.client import Client

from jiuliu_agent_flow.temporal import TemporalFlow


async def main(port):
    client = await Client.connect(f"127.0.0.1:{port}")
    flow = TemporalFlow(client)
    job = "press-demo-002"
    await flow.create(job, ["editor"], task_ref="brief-A")
    steps = [
        ("dispatched", {}), ("received", {}), ("accepted", {}),
        ("question", {"ref": "question-A"}),
        ("answer", {"ref": "answer-A", "reply_to": "receipt-04"}),
        ("done", {"ref": "edited-A"}), ("feedback", {"ref": "confirm-A"}),
    ]
    for index, (kind, options) in enumerate(steps, 1):
        await flow.record(job, f"receipt-{index:02d}", "editor", kind, revision=1, **options)
    print(job, (await flow.get(job))["status"], len(await flow.history(job)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=7233)
    asyncio.run(main(parser.parse_args().port))
