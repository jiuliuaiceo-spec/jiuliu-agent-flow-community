"""Build a disconnected local Studio folder from the two trusted community wheels."""
import argparse
from hashlib import sha256
from pathlib import Path
import json
import shutil
from zipfile import ZipFile


VERSION = "0.4.1"


def assemble(wheels, target):
    here = Path(__file__).parent
    target.mkdir(parents=True, exist_ok=False)
    for name in ("Start.cmd","Start.command","Prepare-Windows.cmd","Prepare-Windows.ps1","launch.py","README.md","Dockerfile","compose.yaml",".dockerignore"):
        shutil.copyfile(here / name, target / name)
    for doc in ("model.md","windows-local.md"):
        shutil.copyfile(here.parent / "docs" / doc, target / doc)
    # Make each installed project's legal files accessible without opening a wheel.
    (target/"Start.command").chmod(0o755)
    (target/"packages").mkdir()
    for pkg in ("jiuliu_knowledge", "jiuliu_agent_flow"):
        src = wheels / (pkg + f"-{VERSION}-py3-none-any.whl")
        with ZipFile(src) as z:
            for item in z.namelist():
                allowed = (pkg + "/", pkg + f"-{VERSION}.dist-info/")
                if not item.startswith(allowed) or ".." in item.split("/") or "\\" in item or ":" in item:
                    raise ValueError("Unexpected wheel entry")
            z.extractall(target / "app")
        shutil.copyfile(src, target / "packages" / src.name)
    if not (target/"app/jiuliu_agent_flow/studio/index.html").is_file():
        raise RuntimeError("Missing Studio frontend")
    files = sorted((target/"packages").glob("*.whl"))
    (target/"packages/SHA256SUMS").write_text("".join(
        sha256(f.read_bytes()).hexdigest()+"  "+f.name+"\n" for f in files),encoding="utf8")

    # Check files from both wheels, including static assets. The Docker build
    # copies app/ only. Human-facing files at the top level stay editable.
    digest = {
        path.relative_to(target).as_posix(): sha256(path.read_bytes()).hexdigest()
        for group in ("app", "packages")
        for path in sorted((target / group).rglob("*")) if path.is_file()
    }
    (target / "app" / "studio-sha256.json").write_text(
        json.dumps(digest, sort_keys=True, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("wheels", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    assemble(args.wheels, args.target)
