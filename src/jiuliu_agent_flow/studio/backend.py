"""Synchronous Studio bridge to a private, loopback-only Temporal dev server."""

import asyncio
from concurrent.futures import Future
from contextlib import ExitStack, contextmanager
import os
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import threading


@contextmanager
def _lease(home):
    """Only one dev server may own this data directory, including across processes."""
    with (home / "temporal.lock").open("a+b") as handle:
        try:
            if os.name == "nt":
                import msvcrt
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise RuntimeError("Temporal 数据目录正被占用或无法锁定。") from exc
        yield


def _stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def _server(stack, home, cli):
    stack.enter_context(_lease(home))
    private = stack.enter_context(tempfile.TemporaryDirectory(dir=home))
    # Do not pass through account settings, proxy variables or user CLI profiles.
    env = {k: os.environ[k] for k in ("SystemRoot", "WINDIR") if k in os.environ}
    env.update(dict.fromkeys(("HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA",
                              "XDG_CONFIG_HOME", "TEMP", "TMP", "TMPDIR"), private))
    database = home / "temporal.db"
    if database.is_symlink():
        raise ValueError("Temporal 数据库不能是符号链接。")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    process = subprocess.Popen(
        [str(cli), "server", "start-dev", "--ip", "127.0.0.1", "--port", str(port),
         "--db-filename", str(database), "--headless", "--disable-config-env",
         "--disable-config-file"],
        cwd=private, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    stack.callback(process.stdout.close)
    # Wait for *our child* to confirm the assigned port. Fail closed on a bind race.
    ready = Future()

    def drain():
        for line in process.stdout:
            match = re.search(rb"Temporal Server:\s+(?:localhost|127\.0\.0\.1):(\d+)\s*$", line)
            if match and int(match[1]) == port and not ready.done():
                ready.set_result(True)
        if not ready.done():
            ready.set_result(False)

    reader = threading.Thread(target=drain, daemon=True)
    reader.start()
    stack.callback(reader.join, 3)
    stack.callback(_stop, process)
    try:
        confirmed = ready.result(timeout=25)
    except TimeoutError:
        confirmed = False
    if not confirmed or process.poll() is not None:
        raise RuntimeError("本机 Temporal 开发服务未启动。请检查 CLI 版本和数据目录。")
    return process, f"127.0.0.1:{port}"


class TemporalLedger:
    """Own a development server and one worker for the lifetime of the Studio context."""

    def __init__(self, home: Path, cli: Path):
        self.home = Path(home).resolve()
        self.cli = Path(cli).resolve(strict=True)
        self._stack = None

    def __enter__(self):
        if self._stack is not None:
            raise RuntimeError("TemporalLedger 已启动。")
        if not self.cli.is_file() or (os.name == "nt" and self.cli.suffix.lower() != ".exe"):
            raise ValueError("请提供可信的本机 Temporal CLI 可执行文件。")
        from temporalio.client import Client
        from ..temporal import TemporalFlow, make_worker

        self.home.mkdir(parents=True, exist_ok=True)
        with ExitStack() as stack:
            self._process, address = _server(stack, self.home, self.cli)
            started = Future()
            self._loop = asyncio.new_event_loop()
            self._stop = asyncio.Event()

            async def serve():
                async with asyncio.timeout(15):
                    client = await Client.connect(address)
                self._flow = TemporalFlow(client)
                async with make_worker(client):
                    started.set_result(None)
                    await self._stop.wait()

            def run():
                try:
                    with asyncio.Runner(loop_factory=lambda: self._loop) as runner:
                        runner.run(serve())
                except BaseException as exc:
                    if not started.done():
                        started.set_exception(exc)
                    else:
                        self._error = exc

            self._error = None
            self._thread = threading.Thread(target=run, name="studio-temporal", daemon=True)
            self._thread.start()
            stack.callback(self._shutdown)
            started.result(timeout=25)
            self._stack = stack.pop_all()
        return self

    def _shutdown(self):
        if not self._loop.is_closed():
            self._loop.call_soon_threadsafe(self._stop.set)
        self._thread.join(timeout=15)
        if self._thread.is_alive():
            raise RuntimeError("Temporal Worker 未及时退出。")
        if self._error:
            raise RuntimeError("Temporal Worker 异常结束。") from self._error

    def __exit__(self, *exc):
        stack, self._stack = self._stack, None
        stack.close()

    def _call(self, method, *args, **kwargs):
        if not self._stack or self._process.poll() is not None or not self._thread.is_alive():
            raise RuntimeError("本机 Temporal 服务不可用。")
        coro = getattr(self._flow, method)(*args, **kwargs)
        future = asyncio.run_coroutine_threadsafe(coro, self._loop)
        try:
            return future.result(timeout=30)
        except TimeoutError:
            future.cancel()
            raise TimeoutError("操作超时。请按原任务号查询进度，避免重复执行。") from None

    def create(self, job_id, targets, *, task_ref):
        return self._call("create", job_id, targets, task_ref=task_ref)

    def record(self, job_id, event_id, node, kind, *, revision, ref=None, reply_to=None):
        return self._call("record", job_id, event_id, node, kind, revision=revision,
                          ref=ref, reply_to=reply_to)

    def get(self, job_id):
        return self._call("get", job_id)

    def history(self, job_id):
        return self._call("history", job_id)
