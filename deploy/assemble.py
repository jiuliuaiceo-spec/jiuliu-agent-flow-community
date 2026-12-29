"""Build a disconnected local Studio folder from the two trusted community wheels."""
import argparse
from hashlib import sha256
from pathlib import Path
import shutil
from zipfile import ZipFile


def assemble(wheels, target):
    here = Path(__file__).parent
    target.mkdir(parents=True, exist_ok=False)
    for name in ("Start.cmd","Start.command","Prepare-Windows.cmd","Prepare-Windows.ps1","launch.py","README.md","Dockerfile","compose.yaml",".dockerignore"):
        shutil.copyfile(here / name, target / name)
    for doc in ("model.md","windows-local.md"):
        shutil.copyfile(here.parent / "docs" / doc, target / doc)
    (target/"Start.command").chmod(0o755)
    (target/"packages").mkdir()
    for pkg in ("jiuliu_knowledge", "jiuliu_agent_flow"):
        src = wheels / (pkg + "-0.3.0-py3-none-any.whl")
        with ZipFile(src) as z:
            for item in z.namelist():
                allowed = (pkg + "/", pkg + "-0.3.0.dist-info/")
                if not item.startswith(allowed) or ".." in item.split("/") or "\\" in item or ":" in item:
                    raise ValueError("Unexpected wheel entry")
            z.extractall(target / "app")
        shutil.copyfile(src, target / "packages" / src.name)
    if not (target/"app/jiuliu_agent_flow/studio/index.html").is_file():
        raise RuntimeError("Missing Studio frontend")
    files = sorted((target/"packages").glob("*.whl"))
    (target/"packages/SHA256SUMS").write_text("".join(
        sha256(f.read_bytes()).hexdigest()+"  "+f.name+"\n" for f in files),encoding="utf8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("wheels", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    assemble(args.wheels, args.target)
