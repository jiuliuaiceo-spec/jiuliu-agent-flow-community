"""Verify a prepared community bundle before opening its local workspace."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
APP = ROOT / "app"
MANIFEST = APP / "studio-sha256.json"
NEED_PYTHON = 23


def check_python():
    if sys.version_info >= (3, 11):
        try:
            import sqlite3
        except (ImportError, OSError):
            pass
        else:
            try:
                db = sqlite3.connect(":memory:")
                try:
                    db.execute("CREATE VIRTUAL TABLE probe USING fts5(body)")
                finally:
                    db.close()
                return
            except sqlite3.Error:
                pass
    print("需要 Python 3.11 或更高版本和 SQLite FTS5。Windows 可运行 Prepare-Windows.cmd。",
          file=sys.stderr)
    raise SystemExit(NEED_PYTHON)


def check_bundle():
    try:
        digests = json.loads(MANIFEST.read_text(encoding="utf8"))
        if not isinstance(digests, dict) or "app/jiuliu_agent_flow/studio/index.html" not in digests:
            raise ValueError
        # A Docker image contains only app/ and launch.py, without wheel archives.
        groups = ["app"]
        if sys.platform == "win32" or (ROOT / "packages").exists():
            groups.append("packages")
        for group in groups:
            expected = {name: value for name, value in digests.items()
                        if name.startswith(group + "/")}
            found = {
                path.relative_to(ROOT).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
                for path in (ROOT / group).rglob("*")
                if path.is_file() and path != MANIFEST and "__pycache__" not in path.parts
            }
            if not expected or found != expected:
                raise ValueError
    except (ValueError, OSError) as exc:
        raise SystemExit("程序文件缺失、混用或校验失败。请保留原 data，核对下载摘要后完整解压到新目录。") from exc


def main():
    parser = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--data", type=Path, default=ROOT / "data")
    args, _ = parser.parse_known_args()
    check_python()
    check_bundle()
    try:
        if args.data.exists() and not args.data.is_dir():
            raise NotADirectoryError
        folder = args.data
        while not folder.exists():
            if folder == folder.parent:
                raise FileNotFoundError
            folder = folder.parent
        with tempfile.TemporaryFile(dir=folder) as f:
            f.write(b"ok")
            f.flush()
    except OSError as exc:
        raise SystemExit("数据目录不可写。请将完整工作台解压到可写的本地短路径，保留原数据。") from exc

    if args.check:
        print("OK · Python 3.11+ / SQLite FTS5 / SHA-256 / 数据目录可写")
        return
    sys.path.insert(0, str(APP))
    if (ROOT / "office").is_dir() and sys.platform == "win32" and sys.version_info[:2] == (3, 14):
        sys.path.insert(1, str(ROOT / "office"))

    from jiuliu_agent_flow.studio import main as run
    if "--data" not in sys.argv and not any(k.startswith("--data=") for k in sys.argv):
        sys.argv += ["--data", str(args.data)]
    run()


if __name__ == "__main__":
    main()
