import base64
import importlib.util
import tempfile
import unittest


@unittest.skipUnless(importlib.util.find_spec("jiuliu_knowledge"), "requires jiuliu-knowledge 0.4")
class CompanyTest(unittest.TestCase):
    def setUp(self):
        from jiuliu_agent_flow.studio.service import Studio
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Studio(tmp.name)
        self.org = dict(name="青屿办公", department="运营部", role="采购专员", reviewer="财务主管")
        self.sid = self.root.request("company", self.org)["id"]
        self.ws = self.root.space(self.sid)
        self.ask = self.ws.request
        self.doc = dict(key="purchase", expected=0, text="# 采购管理\n\n满5000元须提供两份报价，由财务主管复核。")
        self.j = "QY-aabbccddeeff"

    def init(self):
        self.ask("write", self.doc)
        for kind in ["research", "check"]:
            self.ask("agent", dict(kind=kind, name=kind, docs=["purchase"], department="采购部",
                                   duty="办理采购", mode="assist"))
        self.rule = dict(name="采购审批", source="purchase", base=["报价 A"], extra=["报价 B"],
                         threshold="5000", submit="采购专员", reviewer="财务主管",
                         research="research", check="check", confirmed=True, versions={"purchase":1})
        self.t = self.ask("workflow", self.rule)["id"]

    def start(self, amount="6800"):
        return self.ask("create", dict(job=self.j, template=self.t, title="办公设备", amount=amount,
                                      applicant="甲"))

    def advance(self, provided, turn=1):
        d = dict(job=self.j, turn=turn)
        self.ask("employee", dict(d, provided=provided))
        self.ask("research", d)
        return self.ask("check", d)["current"]

    def test_space(self):
        from jiuliu_agent_flow.studio.service import Studio
        self.assertEqual(self.ask("state", {})["docs"], [])
        self.init()
        self.assertEqual(len(self.root.request("state", {})["docs"]), 4)
        self.assertEqual(len(Studio(self.root.index.parent).space(self.sid).request("state", {})["docs"]), 1)
        with self.assertRaises(ValueError):
            self.root.space("../demo")
        with self.assertRaises(ValueError):
            self.ask("create", dict(job=self.j, template="renewal", title="错单"))

    def test_rounds(self):
        self.init()
        self.start()
        self.assertEqual(self.advance(["报价 A"])["result"]["missing"], ["报价 B"])
        d = dict(job=self.j, turn=1, signer="乙", role="财务主管")
        with self.assertRaises(ValueError):
            self.ask("accept", d)
        self.ask("return", dict(d, reason="补报价"))
        d["turn"] = 2
        self.assertEqual(self.advance(["报价 A","报价 B"], 2)["result"]["decision"], "ready")
        for bad in [dict(signer="甲"), dict(role="采购专员"), dict(signer=" 甲 ")]:
            with self.assertRaises(ValueError):
                self.ask("accept", d | bad)
        final = self.ask("accept", d)["current"]
        self.assertEqual(final["result"]["signer"], "乙")
        self.assertTrue(final["state"]["terminal"])
        self.assertEqual(final["job"], self.j)
        self.assertEqual(len(final["earlier"]), 1)

    def test_threshold_and_refresh(self):
        self.init()
        for amt in ["-1", "nan", "1e4", "1.005"]:
            with self.assertRaises(ValueError):
                self.start(amt)
        self.start("4999.99")
        self.assertEqual(self.advance(["报价 A"])["result"]["decision"], "ready")
        self.ask("write", self.doc | dict(text="# 新的规则\n\n改为三份报价。", expected=1))
        with self.assertRaises(ValueError):
            self.ask("accept", dict(job=self.j, turn=1, signer="乙", role="财务主管"))
        with self.assertRaises(ValueError):
            self.ask("workflow", self.rule | dict(name="旧版"))

    def test_confirm(self):
        self.init()
        for change in [dict(confirmed=False), dict(source="renewal"), dict(check="research"),
                       dict(extra=["报价 A"]), dict(reviewer="采购专员")]:
            with self.assertRaises(ValueError):
                self.ask("workflow", self.rule | dict(name="新规") | change)
        self.start("5000")
        self.assertEqual(self.advance(["报价 A"])["result"]["decision"], "revise")


    def test_cross_company_and_agent_scope(self):
        from jiuliu_agent_flow.studio.model import _basis, ModelError
        self.init()
        self.ask("write", dict(key="manual", expected=0, text="采购另有参考说明，不在授权范围内。"))
        self.start()
        self.advance(["报价 A"])
        for arg in ({"draft":"purchase"}, {"job":self.j}):
            q, refs, _, _ = _basis(self.ws, arg)
            self.assertEqual({x["citation"]["document"] for x in refs}, {"purchase"})
        second=self.root.space(self.root.request("company",self.org|dict(name="云海"))["id"])
        self.assertFalse(second.request("state", {})["jobs"])
        with self.assertRaises(ModelError):
            _basis(second, {"job":self.j})
        self.assertFalse(second.request("search", {"q":"报价"}))

    def test_batch_preview_and_replay(self):
        rows=[dict(filename="合同/购销.md",file=base64.b64encode(self.doc["text"].encode()).decode())]
        item, = self.ask("batch", dict(files=rows, preview=True))
        self.assertEqual(item["status"], "created")
        self.assertEqual(self.ask("state", {})["docs"], [])
        confirm = rows[0] | {k:item[k] for k in ("expected","document","source_hash")}
        self.assertEqual(self.ask("batch",dict(files=[confirm],preview=False))[0]["status"], "created")
        self.assertEqual(self.ask("batch",dict(files=rows,preview=True))[0]["status"], "skipped")
        self.assertEqual(len(self.ask("state", {})["docs"]), 1)

    def test_advice_requires_human(self):
        self.ask("write", self.doc)
        hint=self.ask("suggest", dict(source="purchase"))
        self.assertEqual((hint["reviewer"],hint["threshold"]),("财务主管","5000"))
        self.assertEqual(self.ask("state", {})["templates"], {})
        self.assertEqual(self.ask("state", {})["agents"], {})

    def test_model_condition_is_never_rewritten(self):
        from jiuliu_agent_flow.studio.model import grounded_draft
        text = "单笔采购达到5000元须有两份报价，由财务主管复核。"
        sources = [{"excerpt": text}]
        response, notice = grounded_draft("常规材料为两份报价，无需追加。", sources)
        self.assertNotIn("无需追加", response)
        self.assertIn("未采用", notice)
        response, notice = grounded_draft(text + " 还需要保单。", sources)
        self.assertIn(text, response)
        self.assertNotIn("保单", response)
