"""Offline launch for a prepared community bundle. Never installs to the host."""
import sys
from pathlib import Path

if sys.version_info < (3, 11):
    raise SystemExit("Python 3.11+ is required.")
root = Path(__file__).resolve().parent
if not (root / "app/jiuliu_agent_flow/studio/index.html").is_file():
    raise SystemExit("Extract the complete Studio bundle before starting it.")
sys.path.insert(0, str(root / "app"))
if (root / "office").is_dir() and sys.platform == "win32" and sys.version_info[:2] == (3, 14):
    sys.path.insert(1, str(root / "office"))

from jiuliu_agent_flow.studio import main

if "--data" not in sys.argv and not any(k.startswith("--data=") for k in sys.argv):
    sys.argv += ["--data", str(root / "data")]
main()
