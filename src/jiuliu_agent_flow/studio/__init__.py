"""Loopback-only demonstration console for the two community packages."""
import argparse
import json
import os
import re
import sys
import threading
import webbrowser
from contextlib import ExitStack
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).parent
ASSETS = {"/enterprise.js": ("enterprise.js", "text/javascript"),
          "/enterprise.css": ("enterprise.css", "text/css"),
          "/": ("index.html", "text/html"), "/app.js": ("app.js", "text/javascript"),
          "/graph.js": ("graph.js", "text/javascript"), "/graph.css": ("graph.css", "text/css"),
          "/cabin.js": ("cabin.js", "text/javascript"), "/cabin.css": ("cabin.css", "text/css"),
          "/orbit.js": ("orbit.js", "text/javascript"), "/orbit.css": ("orbit.css", "text/css"),
          "/stellar.js": ("stellar.js", "text/javascript"),
          "/life.js": ("life.js", "text/javascript"),
          "/nebula-motion.js": ("nebula-motion.js", "text/javascript"),
          "/sky.webp": ("sky.webp", "image/webp"),
          "/app.css": ("app.css", "text/css"), "/mark.svg": ("mark.svg", "image/svg+xml")}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Do not persist document text, queries or request lines.

    def _local(self):
        hosts = {f"{name}:{self.server.server_port}" for name in ("127.0.0.1", "localhost")}
        host = self.headers.get("Host")
        return (host in hosts and len(self.headers.get_all("Host", [])) == 1 and
                self.headers.get("Origin", "http://" + host) == "http://" + host and
                self.headers.get("Sec-Fetch-Site", "none") in ("same-origin", "none"))

    def send(self, code, data, kind="application/json"):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        if getattr(self, "_model_cookie", None):
            self.send_header("Set-Cookie", self._model_cookie)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; "
                         "base-uri 'none'; object-src 'none'; form-action 'self'")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self._local():
            return self.send(403, {})
        if self.path == "/health":
            return self.send(200, {"service": "jiuliu-studio", "mode": "local"})
        if self.path not in ASSETS:
            return self.send(404, {})
        name, mime = ASSETS[self.path]
        self.send(200, (HERE / name).read_bytes(), mime)

    def _model(self, length):
        from .model import ModelError
        if not 0 < length <= 16384:
            return self.send(413, {"error": "模型请求长度超限。"})
        try:
            name = f"jiuliu_model_{self.server.server_port}"
            browser = self.headers.get("X-Studio-Session")
            if browser is not None:
                if not re.fullmatch(r"[A-Za-z0-9_-]{32,64}", browser):
                    return self.send(400, {"error": "工作台会话无效，请刷新。"})
                # Origin-scoped tab identifier. No cookies sent back or consumed.
                sid = "tab:" + browser
            else:
                cookies = SimpleCookie(self.headers.get("Cookie", ""))
                sid = cookies[name].value if name in cookies else ""
                if not re.fullmatch(r"[0-9a-f]{48}", sid):
                    sid = None
            data = json.loads(self.rfile.read(length))
            current, result = self.server.models.request(
                self.active, self.path[len("/api/model/"):], data, sid)
            if browser is None and current != sid:
                self._model_cookie = f"{name}={current}; Path=/api/model/; HttpOnly; SameSite=Strict"
        except ModelError as exc:
            return self.send(400, {"error": str(exc)})
        except Exception:
            return self.send(400, {"error": "模型操作未完成。请检查当前任务、依据或模型配置。"})
        return self.send(200, result)

    def do_POST(self):
        if (not self._local() or self.headers.get("X-Studio") != "local" or
                self.headers.get_content_type() != "application/json"):
            return self.send(403, {"error": "仅接受当前本地工作台的请求。"})
        if not self.path.startswith("/api/"):
            return self.send(404, {})
        try:
            space = self.headers.get("X-Workspace", "")
            self.active = self.server.studio.space(space) if space else self.server.studio
            length = int(self.headers.get("Content-Length", "0"))
            if self.path.startswith("/api/model/"):
                return self._model(length)
            if not 0 < length <= (46 if self.path == "/api/batch" else 24) * 1024 * 1024:
                return self.send(413, {"error": "文件过大，请检查大小限制。"})
            data = json.loads(self.rfile.read(length))
            result = self.active.request(self.path[5:], data)
        except (KeyError, ValueError, TypeError, UnicodeError, RuntimeError, ImportError) as exc:
            msg = str(exc)
            if not msg or len(msg) > 180 or any(c in msg for c in ("\\", "/", "\n")):
                msg = "无法完成操作，请检查文档格式、版本或依赖。"
            return self.send(400, {"error": msg})
        except Exception:
            return self.send(500, {"error": "本地读写未完成，请检查当前目录和磁盘空间后刷新。"})
        self.send(200, result)


def make_server(home, port=0, container=False, ledger=None):
    from .service import Studio
    address = ("0.0.0.0" if container else "127.0.0.1", port)
    server = ThreadingHTTPServer(address, Handler)
    try:
        from .model import ModelService
        server.studio = Studio(home, ledger=ledger)
        server.models = ModelService()
    except Exception:
        server.server_close()
        raise
    return server


def hold_lock(home):
    """Prevent two processes serving the same local redo log."""
    home.mkdir(parents=True, exist_ok=True)
    file = (home / ".studio.lock").open("a+b")
    try:
        if os.name == "nt":
            import msvcrt
            file.seek(0)
            msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(file, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        file.close()
        raise SystemExit("此数据目录已在使用，请返回已启动的窗口。") from None
    return file


def main():
    parser = argparse.ArgumentParser(description="玖陆AI · 社区版模拟企业")
    parser.add_argument("--data", type=Path, default=Path.cwd() / "studio-data")
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--temporal-cli", type=Path, help="Path to an installed Temporal CLI for isolated local development")
    args = parser.parse_args()
    with hold_lock(args.data), ExitStack() as stack:
        ledger = None
        if args.temporal_cli:
            if not args.temporal_cli.is_file():
                sys.exit("没有找到指定的 Temporal CLI。")
            try:
                from .backend import TemporalLedger
                ledger = stack.enter_context(TemporalLedger(args.data.resolve(), args.temporal_cli.resolve()))
            except ImportError:
                sys.exit("请先为协作包安装 temporal 扩展。")
            except (RuntimeError, ValueError) as exc:
                sys.exit(str(exc))
        try:
            server = make_server(args.data, args.port, os.environ.get("JIULIU_CONTAINER") == "1", ledger)
        except ValueError as exc:
            sys.exit(str(exc))
        except ImportError:
            sys.exit("请同时安装 0.4.2 的 jiuliu-knowledge 与 jiuliu-agent-flow。")
        except OSError:
            sys.exit("启动失败，请检查端口占用与数据目录权限。")
        with server:
            url = f"http://127.0.0.1:{server.server_port}/"
            print(f"玖陆AI · 生命系统社区版 0.4.2  {url}\n© 2026 玖陆智能科技（内蒙古）有限公司 · Apache-2.0\nCtrl+C 停止。数据保留在选定的本地目录。", flush=True)
            if not args.no_browser:
                threading.Timer(.5, webbrowser.open, args=(url,)).start()
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
