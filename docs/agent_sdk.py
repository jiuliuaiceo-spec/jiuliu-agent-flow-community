"""Two local handlers, no external requests. Run with python docs/agent_sdk.py."""

from pathlib import Path
from tempfile import TemporaryDirectory

from jiuliu_agent_flow import Agent, Flow, TaskContext


def main():
    job = "press-demo-001"
    materials = {"brief-A": "Spring release"}

    def draft(task: TaskContext) -> str:
        materials["draft-A"] = "News: " + materials[task.task_ref]
        return "draft-A"

    with TemporaryDirectory() as temp, Flow(Path(temp) / "example.db") as flow:
        flow.create(job, ["writer", "editor"], task_ref="brief-A")
        writer, editor = Agent(flow, "writer"), Agent(flow, "editor")
        writer.record(job, "dispatch-writer", "dispatched", revision=1)
        draft_ref = writer.run(job, "make-draft", draft, revision=1)

        def edit(task: TaskContext) -> str:
            materials["edited-A"] = materials[draft_ref].upper()
            return "edited-A"

        editor.record(job, "dispatch-editor", "dispatched", revision=1, ref=draft_ref)
        edited_ref = editor.run(job, "edit-copy", edit, revision=1)
        print(job, flow.get(job)["status"], materials[edited_ref])
        # The sample stops at delivery. Acceptance belongs to the application.


if __name__ == "__main__":
    main()
