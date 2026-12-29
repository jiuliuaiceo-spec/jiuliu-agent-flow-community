"""Local teaching workspace. Roles are simulated. Flow owns state, Library owns documents."""
from __future__ import annotations

import json
import re
import sqlite3
import threading
from contextlib import closing, nullcontext
from pathlib import Path

from jiuliu_knowledge import Library
from jiuliu_agent_flow import Agent, Flow, FlowError

SAMPLES = {
    "previous": """# 续保交接办法 · 历史版

这是历史资料，现行要求请查《续保交接办法》。
当时要求提前 7 天提交行驶证复印件。

公司：栖云示例车队
岗位：车队专员
标签：历史制度""",
    "roles": """# 岗位分工表

车队专员负责整理并提交续保材料。运营主管负责核对资料，缺项退回补充。
岗位复核职责不代表特殊延期审批权。

公司：栖云示例车队
岗位：车队专员、运营主管
标签：组织分工""",
    "renewal": """# 续保交接办法

车辆续保请在保单到期前 15 天提交材料。车队专员准备行驶证复印件和上期保单，运营主管复核。

引用：roles
替代：previous
公司：栖云示例车队
岗位：车队专员
标签：车辆续保""",
    "handoff": """# 车辆交接检查表

交车前核对里程记录、外观检查单和钥匙清单。异常由运营主管复核，记录确认后再交接。

引用：roles
公司：栖云示例车队
岗位：运营主管
标签：车辆交接""",
}

TEMPLATES = {
    "renewal": {"title": "核对 028 号车续保材料", "query": "续保", "anchor": "renewal",
                "items": ["行驶证复印件", "上期保单"]},
    "handoff": {"title": "核对 036 号车交接材料", "query": "交接", "anchor": "handoff",
                "items": ["里程记录", "外观检查单", "钥匙清单"]},
}
NODES = ["employee", "research", "check"]
KINDS = {"references": "引用", "supersedes": "替代", "role": "责任岗位", "company": "所属公司", "tag": "标签"}


class Notice(ValueError):
    pass


def require(ok, message):
    if not ok:
        raise Notice(message)


def field(data, name, length, empty=False):
    v = data.get(name, "")
    require(type(v) is str and len(v) <= length and "\x00" not in v and (empty or v.strip()),
            "请检查内容长度及必填项。")
    return v.strip()


def packed(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def version(kb, key):
    return next(v["version"] for v in kb.history(key) if v["selected"])


def superseded(kb, key):
    return any(edge["resolved"] for edge in kb.graph(
        key, direction="in", kind="supersedes", limit=1))


def current_evidence(kb, versions):
    return all(version(kb, k) == v and not superseded(kb, k) for k, v in versions.items())


def verify_sources(kb, case):
    """An explicit, conservative check. Never infer authority from a fuzzy hit."""
    template = TEMPLATES[case["template"]]
    anchor = template["anchor"]
    hits = kb.search(template["query"], limit=50)
    evidence = []
    for hit in hits:
        if hit["citation"]["document"] == anchor:
            cited = kb.cite(hit["citation"])
            if any(item in cited["excerpt"] for item in template["items"]):
                evidence.append(cited)
    links = kb.graph(anchor, direction="out", kind="references")
    linked = any(edge["target"] == "roles" and edge["resolved"] for edge in links)
    for hit in kb.search("运营主管", limit=50):
        if linked and hit["citation"]["document"] == "roles" and "复核" in hit["excerpt"]:
            evidence.append(kb.cite(hit["citation"]))
            break
    # Keep both primary sources before applying any display limit. Never turn
    # a term match into a decision about arbitrary free-form business rules.
    evidence = ([x for x in evidence if x["citation"]["document"] == anchor][:7] +
                [x for x in evidence if x["citation"]["document"] == "roles"][:1])
    refs = {x["citation"]["document"] for x in evidence}
    anchor_text = kb.read(anchor).strip()
    if anchor == "renewal":
        anchor_text = re.sub(r"保单到期前 [1-9][0-9]{0,2} 天", "保单到期前 15 天",
                             anchor_text, count=1)
    known = (anchor_text == SAMPLES[anchor].strip()
             and kb.read("roles").strip() == SAMPLES["roles"].strip())
    rule = "\n".join(x["excerpt"] for x in evidence if x["citation"]["document"] == anchor)
    checks = list(template["items"])
    active = not (superseded(kb, anchor) or superseded(kb, "roles"))
    ok = known and active and refs == {anchor, "roles"} and all(i in rule for i in checks)
    return {"sources": evidence, "linked": linked, "supported": ok, "items": checks, "known": known,
            "versions": {k: version(kb, k) for k in (anchor, "roles")}}


class Studio:
    def __init__(self, location, ledger=None, *, root=None, sid="", profile=None):
        self.root = root or self
        self.sid = sid
        self.profile = profile
        self.spaces = {}
        self.shared = ledger
        home = Path(location)
        home.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.index = home / "work.sqlite"
        self.lib = home / "knowledge.sqlite"
        self.flow = home / "flow.sqlite"
        self.engine = "temporal" if ledger is not None else "sqlite"
        self.ledger = (lambda: nullcontext(ledger)) if ledger is not None else (lambda: Flow(self.flow))
        with Library(self.lib) as kb, closing(self.connect()) as db:
            db.execute("CREATE TABLE IF NOT EXISTS workspace (k TEXT PRIMARY KEY, value TEXT NOT NULL)")
            mode = self.load(db, "engine") or ("sqlite" if self.flow.exists() else self.engine)
            require(mode == self.engine, "本目录已绑定另一任务引擎。请选择单独的数据目录。")
            self.save(db, "engine", mode)
            if not self.sid and self.load(db, "seed") is None:
                known = set(kb.documents())
                for key, text in SAMPLES.items():
                    if key not in known:
                        kb.put(key, text, expected=0)
                self.save(db, "seed", True)
            with self.ledger() as f:
                self.resume(db, kb, f)

    def space(self, sid):
        if not sid:
            return self.root
        from .company import companies
        with self.root.lock:
            require(type(sid) is str and re.fullmatch("[a-f0-9]{16}", sid), "企业编号无效。")
            if sid not in self.root.spaces:
                profile = companies(self.root).get(sid)
                require(profile, "请选择已有企业。")
                self.root.spaces[sid] = Studio(self.root.index.parent / "spaces" / sid,
                                               self.root.shared, root=self.root, sid=sid, profile=profile)
            return self.root.spaces[sid]

    def templates(self, db):
        return (self.load(db, "rules") or {}) if self.sid else TEMPLATES

    def connect(self):
        return sqlite3.connect(self.index, isolation_level=None)

    @staticmethod
    def save(db, key, value):
        db.execute("INSERT OR REPLACE INTO workspace VALUES (?,?)", (key, packed(value)))

    @staticmethod
    def load(db, key):
        row = db.execute("SELECT value FROM workspace WHERE k=?", (key,)).fetchone()
        return json.loads(row[0]) if row else None

    def case_data(self, db, kb, flow, job):
        case = self.load(db, "case/" + job)
        require(case, "没有这条任务。请刷新列表。")
        state = flow.get(job)
        turn = state["nodes"]["employee"]["revision"]
        record = self.load(db, f"round/{job}/{turn}") or {}
        old = self.load(db, f"round/{job}/{turn-1}") if turn > 1 else None
        stale = not current_evidence(kb, record.get("versions", {}))
        stage = ("done" if state["terminal"] else "review" if "decision" in record
                 else "check" if "sources" in record else "research" if "provided" in record else "employee")
        if "rule" in case:
            from .company import valid
            stale = stale or not valid(kb, case["rule"])
        return dict(case, turn=turn, stage=stage, state=state, history=flow.history(job),
                    result=record, stale=stale, advice=(old or {}).get("reason", ""),
                    previous=old or {}, earlier=[self.load(db, f"round/{job}/{n}") for n in range(1, turn)])

    def snapshot(self, db, kb, flow, job=None):
        keys = [row[0][5:] for row in db.execute(
            "SELECT k FROM workspace WHERE k LIKE 'case/%' ORDER BY rowid DESC")]
        jobs, missing = [], []
        for key in keys:
            info = self.load(db, "case/" + key)
            try:
                state = flow.get(key)
            except FlowError as exc:
                if self.engine != "temporal" or str(exc) != "unknown_job":
                    raise
                missing.append(key)
                continue
            jobs.append(dict(info, status=state["status"], terminal=state["terminal"]))
        cur = (self.case_data(db, kb, flow, job if job and job not in missing else jobs[0]["job"])
               if jobs else None)
        docs = []
        for key in kb.documents():
            title = next((s.strip().lstrip("# ") for s in kb.read(key).splitlines() if s.strip()), key)
            docs.append(dict(id=key, title=title[:60], version=version(kb, key)))
        from .company import companies
        return dict(sid=self.sid, company=self.profile, companies=companies(self),
                    agents=self.load(db, "agents") or {}, jobs=jobs, current=cur, docs=docs, templates=self.templates(db), engine=self.engine, missing=missing,
                    edges=kb.graph(limit=200), kinds=KINDS)

    def request(self, op, data):
        require(isinstance(data, dict), "请求格式不正确。")
        from . import company
        if op == "company":
            return company.register(self, data)
        with self.lock, closing(self.connect()) as db, Library(self.lib) as kb, self.ledger() as flow:
            self.resume(db, kb, flow)
            if op == "batch":
                return company.upload(kb, data)
            if self.sid:
                if op == "agent":
                    return company.agent(self, db, kb, data)
                if op == "workflow":
                    return company.workflow(self, db, kb, data)
                if op == "suggest":
                    return company.suggest(kb, field(data, "source", 80))
            if op == "state":
                return self.snapshot(db, kb, flow, field(data, "job", 48, True))
            if op == "doc":
                key = field(data, "key", 80)
                require(key in kb.documents(), "文档不存在。")
                v = data.get("version")
                require(v is None or type(v) is int, "版本号无效。")
                return dict(text=kb.read(key, v), history=kb.history(key))
            if op == "cite":
                ref = data.get("citation")
                require(isinstance(ref, dict), "引用格式不正确。")
                return kb.cite(ref)
            if op == "search":
                return kb.search(field(data, "q", 240), limit=15)
            if op == "rebuild":
                return dict(count=kb.rebuild_graph())
            if op in ("write", "use", "import"):
                return self.change_doc(kb, op, data)
            require(op in ("create", "employee", "research", "check", "return", "accept"), "没有这项操作。")
            job = field(data, "job", 48)
            require(re.fullmatch(r"QY-[0-9a-f]{12}", job), "任务编号不正确。")
            if op == "create":
                templates = self.templates(db)
                if self.load(db, "case/" + job):
                    c = self.load(db, "case/" + job)
                    require(c["title"] == data.get("title", "").strip() and c["template"] == data.get("template"),
                            "任务号已使用，请刷新。")
                    if self.sid:
                        require(data.get("applicant") == c["applicant"] and data.get("amount") == c["amount"],
                                "任务号已使用，请刷新。")
                    return self.snapshot(db, kb, flow, job)
                require(data.get("template") in templates, "请选择任务模板。")
                cmd = dict(job=job, op=op, turn=1, case=dict(job=job, template=data["template"],
                                                             title=field(data, "title", 80)))
                if self.sid:
                    cmd["case"].update(company.bind(kb, templates[data["template"]], data))
            else:
                case = self.case_data(db, kb, flow, job)
                turn = case["turn"]
                stage = "review" if op in ("return", "accept") else op
                require(data.get("turn") == turn and case["stage"] == stage,
                        "进度已经变化。请刷新，避免重复操作。")
                require(len(case["history"]) < 1980 or op != "return",
                        "单个任务接近 2048 条事件上限，请另建一单。")
                cmd = dict(job=job, op=op, turn=turn)
                if op == "employee":
                    provided = data.get("provided")
                    rule = case["rule"] if self.sid else TEMPLATES[case["template"]]
                    items = rule["items"]
                    require(type(provided) is list and all(v in items for v in provided), "材料清单不正确。")
                    cmd["provided"] = [v for v in items if v in provided]
                    cmd["note"] = field(data, "note", 380, True)
                if op == "return":
                    cmd["reason"] = field(data, "reason", 380)
                if op == "accept":
                    if self.sid:
                        cmd.update(company.sign(case, data))
                    require(not case["stale"], "依据已更新，请退回并按新版复核。")
                    require(case["result"]["decision"] == "ready", "材料或依据不完整，请先退回。")
            self.save(db, "pending", cmd)
            self.resume(db, kb, flow)
            return self.snapshot(db, kb, flow, job)

    @staticmethod
    def change_doc(kb, op, data):
        import base64
        key = field(data, "key", 80)
        require(not key.startswith("QY-"), "任务材料由员工补交生成，不能直接覆盖。")
        require(re.fullmatch(r"[\w][\w.-]{0,79}", key), "编号可用中英文、数字、点、下划线或短横线。")
        exp = data.get("expected")
        require(type(exp) is int and exp >= 0, "缺少预期版本。")
        if op == "write":
            result = kb.put(key, field(data, "text", 2097152), expected=exp)
        elif op == "use":
            require(type(data.get("version")) is int, "版本号不正确。")
            kb.use(key, data["version"], expected=exp)
            result = version(kb, key)
        else:
            filename = field(data, "filename", 160)
            blob = base64.b64decode(field(data, "file", 23_000_000), validate=True)
            result = kb.ingest_bytes(key, blob, filename=filename, expected=exp)
        return dict(key=key, version=result)

    def resume(self, db, kb, flow):
        # A local redo log bridges the case metadata and the authoritative Flow ledger.
        # All handlers below are pure or idempotent; never replay third-party actions here.
        cmd = self.load(db, "pending")
        if not cmd:
            return
        op, job, rev = cmd["op"], cmd["job"], cmd["turn"]
        key = f"round/{job}/{rev}"
        snapshot = self.load(db, key) or {}

        def emit(node, kind, ref=None, revision=rev):
            agent = Agent(flow, node)
            event = f"{job}-{node}-{revision}-{kind}"
            agent.record(job, event, kind, revision=revision, ref=ref)

        if op == "create":
            flow.create(job, NODES, task_ref=job + "-brief")
            self.save(db, "case/" + job, cmd["case"])
            for node in NODES:
                emit(node, "dispatched")
        elif op == "return":
            snapshot["reason"] = cmd["reason"]
            self.save(db, key, snapshot)
            for node in NODES:
                emit(node, "returned", job + "-return-" + str(rev))
                emit(node, "resubmitted")
                emit(node, "dispatched", revision=rev + 1)
        elif op == "accept":
            if self.sid:
                snapshot.update(signer=cmd["signer"], role=cmd["role"])
                self.save(db, key, snapshot)
            for node in NODES:
                emit(node, "reviewed", job + "-review-" + str(rev))
                emit(node, "feedback", job + "-accepted-" + str(rev))
        else:
            case = self.load(db, "case/" + job)
            for action in ("received", "accepted", "working"):
                emit(op, action)
            if op == "employee":
                snapshot.update(provided=cmd["provided"], note=cmd["note"])
                materials = "、".join(cmd["provided"]) or "无"
                note = " ".join(cmd["note"].splitlines())
                rule = case["rule"] if self.sid else TEMPLATES[case["template"]]
                body = (f"# {job} 材料单 · 第 {rev} 轮\n\n"
                        f"已提交材料：{materials}。\n补充说明：{note or '无'}\n\n"
                        f"引用：{rule['anchor']}\n岗位：{rule.get('submit','车队专员')}")
                if job not in kb.documents() or kb.read(job) != body:
                    kb.put(job, body, expected=rev-1)
                snapshot["submission"] = dict(key=job, version=version(kb, job))
            elif op == "research":
                from .company import evidence
                snapshot.update(evidence(kb, case) if self.sid else verify_sources(kb, case))
            elif op == "check":
                # Re-read every cited paragraph. An old quote is genuine but can be obsolete.
                valid = all(kb.cite(row["citation"])["excerpt"] == row["excerpt"]
                            for row in snapshot["sources"])
                current = current_evidence(kb, snapshot["versions"])
                submission = kb.read(job, snapshot["submission"]["version"])
                material_line = submission.splitlines()[2]
                missing = [v for v in snapshot["items"] if v not in snapshot["provided"]
                           or v not in material_line]
                snapshot.update(missing=missing, verified=valid,
                                decision="ready" if valid and current and snapshot["supported"]
                                and not missing else "revise")
            self.save(db, key, snapshot)
            emit(op, "done", f"{job}-{op}-v{rev}")
        self.save(db, "pending", None)
