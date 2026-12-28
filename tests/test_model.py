"""End-to-end local protocol tests. The provider below is a deterministic test double."""

from contextlib import closing, redirect_stderr, redirect_stdout
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

from jiuliu_agent_flow.studio import make_server

try:
    from jiuliu_agent_flow.studio import model
    from jiuliu_agent_flow.studio.service import SAMPLES, TEMPLATES
except ModuleNotFoundError as exc:
    if exc.name != "jiuliu_knowledge":
        raise
    model = None


FAKE_KEY = "synthetic-only-credential"
QUESTION = "续保需要什么材料"


class Provider(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.calls.append((self.path, data, self.headers.get("Authorization")))
        self.server.started.set()
        self.server.release.wait(3)
        body = json.dumps({"choices": [{"message": {"content": self.server.answer}}]}).encode()
        self.send_response(self.server.code)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Type", "application/json")
        if self.server.code == 307:
            self.send_header("Location", "/redirect-must-not-be-followed")
        self.end_headers()
        try:
            self.wfile.write(body)
        except OSError:
            pass


@unittest.skipUnless(model, "install the companion knowledge package for Studio")
class ModelTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.provider = ThreadingHTTPServer(("127.0.0.1", 0), Provider)
        self.provider.calls = []
        self.provider.code = 200
        self.provider.answer = "请核实上期保单。[1]"
        self.provider.release = threading.Event()
        self.provider.release.set()
        self.provider.started = threading.Event()
        self._serve(self.provider)
        self.url = f"http://127.0.0.1:{self.provider.server_port}/v1"
        self.cookie = ""
        with patch.dict(os.environ, JIULIU_MODEL_URL="", JIULIU_MODEL_NAME="",
                        JIULIU_MODEL_KEY="", OPENAI_API_KEY="unused-placeholder"):
            self.web = make_server(self.root)
        self._serve(self.web)

    def _serve(self, server):
        thread = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(thread.join, 2)
        self.addCleanup(server.shutdown)

    def post(self, op, data=None, *, status=200):
        headers = {"Content-Type": "application/json", "X-Studio": "local"}
        if self.cookie:
            headers["Cookie"] = self.cookie
        if getattr(self, "tab", None):
            headers["X-Studio-Session"] = self.tab
        with closing(HTTPConnection("127.0.0.1", self.web.server_port, timeout=4)) as conn:
            conn.request("POST", "/api/" + op, json.dumps(data or {}).encode(), headers)
            response = conn.getresponse()
            payload = response.read().decode()
            if response.getheader("Set-Cookie"):
                cookie = response.getheader("Set-Cookie")
                self.assertIn("HttpOnly", cookie)
                self.assertIn("SameSite=Strict", cookie)
                self.assertNotIn(FAKE_KEY, cookie)
                self.cookie = cookie.split(";")[0]
            self.assertNotIn(FAKE_KEY, payload)
            self.assertEqual(response.status, status, payload[:160])
            return json.loads(payload)

    def configure(self, key=FAKE_KEY):
        return self.post("model/configure", dict(url=self.url, model="example-model", key=key))

    def prepare(self):
        result = self.post("model/preview", {"q": QUESTION})
        return dict(q=QUESTION, token=result["token"], consent=True)

    def test_relation_only_passages_are_not_sent(self):
        self.configure("")
        for i, line in enumerate(["- 标签：彩虹色", "标签 ：彩虹色", "* 岗位：彩虹色", "+ 公司: 彩虹色"]):
            self.post("write", dict(key="attr"+str(i), text=line, expected=0))
        self.assertEqual(len([e for e in self.post("state", {"job": ""})["edges"]
                              if e["target"] == "彩虹色"]), 4)
        self.post("model/preview", {"q": "彩虹色"}, status=400)
        self.assertEqual(len(self.provider.calls), 0)

    def test_new_policy_blocks_previous_preview_and_approval(self):
        self.configure("")
        job = "QY-0123456789ab"
        fields = dict(job=job, turn=1, template="renewal", title="模拟",
                      note="", provided=TEMPLATES["renewal"]["items"])
        for op in ("create", "employee", "research", "check"):
            self.post(op, fields)
        preview = self.post("model/preview", dict(job=job))
        self.post("write", dict(key="later", text="新规提前 22 天。\n\n替代：renewal", expected=0))
        self.assertTrue(self.post("state", {"job": job})["current"]["stale"])
        self.post("model/ask", dict(job=job, token=preview["token"], consent=True), status=400)
        self.post("model/preview", dict(job=job), status=400)
        self.post("accept", fields, status=400)
        self.assertEqual(len(self.provider.calls), 0)

    def test_task_advice_must_include_actual_missing_item(self):
        self.configure("")
        job = "QY-0123456789ab"
        fields = dict(job=job, turn=1, template="renewal", title="模拟",
                      note="private-note", provided=["行驶证复印件"])
        for op in ("create", "employee", "research", "check"):
            self.post(op, fields)
        before = self.post("state", {"job": job})["current"]
        for answer, status in [("请提交行驶证原件", 400), ("请补上期保单。[1]", 200)]:
            preview = self.post("model/preview", dict(job=job))
            self.assertIn("待补材料：上期保单", preview["question"])
            self.provider.answer = answer
            result = self.post("model/ask", dict(job=job, token=preview["token"], consent=True), status=status)
            if status == 200:
                self.assertEqual(result["facts"]["absent"], ["上期保单"])
        self.assertEqual(self.post("state", {"job": job})["current"], before)

    def test_reference_only_answer_is_not_a_review(self):
        self.configure("")
        self.provider.answer = "依据编号[1]"
        self.post("model/ask", self.prepare(), status=400)

    def test_offline_and_sessions(self):
        self.assertEqual(self.post("model/status")["source"], "offline")
        self.post("model/preview", {"q": QUESTION}, status=400)
        config = self.configure()
        self.assertTrue(config["has_key"])
        self.assertEqual(config["source"], "session")
        self.assertNotIn("key", config)
        first = self.cookie
        self.cookie = ""
        self.assertFalse(self.post("model/status")["enabled"])
        self.cookie = first
        self.assertTrue(self.post("model/status")["enabled"])
        self.assertFalse(self.post("model/clear")["enabled"])
        self.assertEqual(self.provider.calls, [])

    def test_environment_and_override_do_not_share_credentials(self):
        with patch.dict(os.environ, JIULIU_MODEL_URL=self.url, JIULIU_MODEL_NAME="from-env",
                        JIULIU_MODEL_KEY=FAKE_KEY):
            self.web.models = model.ModelService()
        self.assertEqual(self.post("model/status")["source"], "environment")
        self.assertFalse(self.post("model/configure", {"offline": True})["enabled"])
        self.post("model/preview", {"q": QUESTION}, status=400)
        self.assertFalse(self.provider.calls)
        self.assertFalse(self.configure("")["has_key"])
        self.post("model/ask", self.prepare())
        self.assertIsNone(self.provider.calls[-1][2])
        self.assertEqual(self.post("model/clear")["model"], "from-env")
        self.post("model/ask", self.prepare())
        self.assertEqual(self.provider.calls[-1][2], "Bearer " + FAKE_KEY)

    def test_origin_scoped_session_and_port_isolation(self):
        self.tab = "7101bf14-0c29-48f9-a19d-0123456789ab"
        self.configure()
        self.assertEqual(self.cookie, "")
        self.assertTrue(self.post("model/status")["has_key"])
        tab_one = self.tab
        self.tab = "d201bf14-0c29-48f9-a19d-0123456789ab"
        self.assertFalse(self.post("model/status")["enabled"])
        self.tab = tab_one
        self.assertTrue(self.post("model/status")["enabled"])
        self.tab = None
        self.assertFalse(self.post("model/status")["enabled"])
        self.configure()
        first = self.web
        cookie = self.cookie
        with patch.dict(os.environ, JIULIU_MODEL_URL="", JIULIU_MODEL_NAME=""):
            self.web = make_server(self.root / "other")
        self._serve(self.web)
        self.assertNotEqual(self.web.server_port, first.server_port)
        self.assertFalse(self.post("model/status")["enabled"])
        self.tab = tab_one
        self.assertFalse(self.post("model/status")["enabled"])
        self.web, self.cookie = first, cookie
        self.assertTrue(self.post("model/status")["enabled"])
        self.tab = None
        self.assertTrue(self.post("model/status")["enabled"])

    def test_superseded_document_and_generated_forms_excluded(self):
        self.configure("")
        data = dict(job="QY-012345abcdef", turn=1, template="renewal", title="test",
                    provided=TEMPLATES["renewal"]["items"], note="用户备注续保材料和行驶证")
        self.post("create", data)
        self.post("employee", data)
        preview = self.post("model/preview", dict(q="续保应该提前多少天？"))
        refs = [row["citation"]["document"] for row in preview["sources"]]
        self.assertIn("renewal", refs)
        self.assertNotIn("previous", refs)
        self.assertNotIn(data["job"], refs)
        self.assertIn("15 天", str(preview["sources"]))
        self.assertNotIn("7 天", str(preview["sources"]))
        self.assertFalse(self.provider.calls)

    def test_consent_and_source_readback(self):
        self.configure()
        preview = self.post("model/preview", {"q": QUESTION})
        self.assertTrue(1 <= len(preview["sources"]) <= 3)
        self.assertTrue(all(len(s["excerpt"]) <= 240 for s in preview["sources"]))
        for source in preview["sources"]:
            full = self.post("cite", dict(citation=source["citation"]))
            self.assertTrue(full["excerpt"].startswith(source["excerpt"]))
        request = dict(token=preview["token"], q=QUESTION)
        self.post("model/ask", request, status=400)
        self.post("model/ask", dict(request, consent="yes"), status=400)
        self.post("model/ask", dict(request, consent=True, q="续保"), status=400)
        self.assertEqual(self.provider.calls, [])
        request["consent"] = True
        response = self.post("model/ask", request)
        self.assertEqual(response["sources"], preview["sources"])
        self.assertEqual(response["answer"], self.provider.answer)
        self.post("model/ask", request, status=400)
        self.assertEqual(len(self.provider.calls), 1)
        path, sent, auth = self.provider.calls[0]
        self.assertEqual(path, "/v1/chat/completions")
        self.assertEqual(auth, "Bearer " + FAKE_KEY)
        self.assertEqual(sent["model"], "example-model")
        self.assertEqual([v["role"] for v in sent["messages"]], ["system", "user"])
        message = json.loads(sent["messages"][1]["content"])
        self.assertEqual(message["问题"], QUESTION)
        self.assertEqual(list(message["摘录"].values()), [s["excerpt"] for s in preview["sources"]])
        self.assertNotIn("citation", str(sent))
        self.assertNotIn(FAKE_KEY, str(sent))
        for file in self.root.rglob("*"):
            if file.is_file():
                self.assertNotIn(FAKE_KEY.encode(), file.read_bytes())

    def test_advice_never_advances_task_or_attests_to_delivery(self):
        self.configure()
        job = "QY-012345abcdef"
        fields = dict(job=job, turn=1, template="renewal", title="do-not-send-title",
                      note="private-note", provided=TEMPLATES["renewal"]["items"])
        self.post("create", fields)
        self.post("employee", fields)
        self.post("model/preview", dict(job=job), status=400)
        before = self.post("research", fields)["current"]
        preview = self.post("model/preview", dict(job=job))
        self.provider.answer = "建议直接结案。"
        self.post("model/ask", dict(job=job, token=preview["token"], consent=True))
        after = self.post("state", dict(job=job))["current"]
        self.assertEqual(before, after)
        sent = str(self.provider.calls[0][1])
        for private in (job, fields["title"], fields["note"]):
            self.assertNotIn(private, sent)
        checked = self.post("check", fields)["current"]
        self.assertEqual(checked["stage"], "review")
        self.assertEqual(self.post("accept", fields)["current"]["stage"], "done")

    def test_updated_evidence_or_changed_config_needs_fresh_confirmation(self):
        self.configure()
        first = self.prepare()
        self.configure("")
        self.post("model/ask", first, status=400)
        second = self.prepare()
        self.post("write", dict(key="renewal", expected=1,
                                text=SAMPLES["renewal"].replace("15 天", "16 天")))
        self.post("model/ask", second, status=400)
        self.post("model/preview", {"q": "zzzzznosuchknowledge"}, status=400)
        self.assertEqual(self.provider.calls, [])

    def test_no_redirect_failure_content_or_secret_echo(self):
        self.configure()
        self.provider.answer = "provider-only " + FAKE_KEY
        console = io.StringIO()
        with redirect_stderr(console), redirect_stdout(console):
            for code in (307, 503, 200):
                self.provider.code = code
                result = self.post("model/ask", self.prepare(), status=400)
                self.assertNotIn("provider-only", result["error"])
        self.assertNotIn(FAKE_KEY, console.getvalue())
        self.assertEqual(len(self.provider.calls), 3)
        self.assertTrue(all(call[0] == "/v1/chat/completions" for call in self.provider.calls))
        self.assertTrue(self.post("search", {"q": "续保"}))

    def test_timeout_without_blocking_local_requests(self):
        self.configure()
        request = self.prepare()
        self.provider.release.clear()
        self.addCleanup(self.provider.release.set)
        with patch.object(model, "TIMEOUT", 0.35):
            response = []
            thread = threading.Thread(target=lambda: response.append(
                self.post("model/ask", request, status=400)))
            thread.start()
            self.assertTrue(self.provider.started.wait(2))
            self.assertTrue(self.post("search", {"q": "续保"}))
            thread.join(2)
            self.assertIn("超时", response[0]["error"])
        self.assertEqual(len(self.provider.calls), 1)

    def test_address_policy_and_configuration_validation(self):
        for url in ("http://localhost:4567/v1", "http://[::1]:4567/v1",
                    "http://host.docker.internal:4567/v1", "https://inference.example/v1",
                    "https://inference.example/compatible/chat/completions"):
            result = self.post("model/configure", dict(url=url, model="demo/instruct:small"))
            self.assertEqual(result["url"].count("/chat/completions"), 1)
        for url in ("http://inference.example", "http://127.0.0.1.example", "file:///test",
                    "https://account@inference.example", "https://inference.example/q?a=1",
                    "http://localhost:0", "https://inference.example/#section"):
            self.post("model/configure", dict(url=url, model="demo"), status=400)
        self.post("model/configure", dict(url=self.url, model="demo", key="line\nbreak"),
                  status=400)
        self.assertEqual(self.provider.calls, [])
