"""Local, single-user companies. Operator names simulate roles; no identity provider."""
from __future__ import annotations

import base64
import re
import secrets
import unicodedata
from contextlib import closing
from decimal import Decimal

from .service import field, require, current_evidence, version, superseded


def identity(s):
    return "".join(unicodedata.normalize("NFKC", s).casefold().split())


def label(data, key, n=45):
    text = field(data, key, n)
    require(all(c.isprintable() for c in text), "名称中请勿加入换行或控制符。")
    return text


def money(data, key):
    s = field(data, key, 16)
    require(re.fullmatch(r"(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,2})?", s), "金额请填写非负数，最多两位小数。")
    return s


def companies(studio):
    with closing(studio.root.connect()) as db:
        return studio.load(db, "companies") or {}


def register(studio, data):
    profile = {k: label(data, k) for k in ("name", "department", "role", "reviewer")}
    require(identity(profile["role"]) != identity(profile["reviewer"]), "经办和复核请分设岗位。")
    root = studio.root
    with root.lock, closing(root.connect()) as db:
        spaces = companies(root)
        for sid, p in spaces.items():
            if profile == p:
                return dict(id=sid)
            require(identity(profile["name"]) != identity(p["name"]), "已存在同名企业，请直接进入。")
        require(len(spaces) < 100, "本机最多创建 100 家演练企业。")
        sid = secrets.token_hex(8)
        root.save(db, "companies", {**spaces, sid: profile})
        return dict(id=sid)


def upload(kb, data):
    from jiuliu_knowledge.batch import import_batch
    rows = data.get("files")
    preview = data.get("preview")
    require(type(preview) is bool and isinstance(rows, list) and 0 < len(rows) <= 100, "每次选择 1 至 100 份文件。")
    files = []
    for row in rows:
        require(isinstance(row, dict), "文档格式无效。")
        item = dict(filename=field(row, "filename", 512),
                    data=base64.b64decode(field(row, "file", 23000000), validate=True))
        if not preview:
            require(isinstance(row.get("document"), str) and type(row.get("expected")) is int,
                    "请先预览文件。")
            require(not row["document"].startswith("QY-"), "任务材料请在原任务内操作。")
            item.update(document=row["document"], expected=row["expected"], source_hash=field(row, "source_hash", 96))
        files.append(item)
    return import_batch(kb, files, preview=preview)


def active(kb, key):
    return (key in kb.documents() and not key.startswith("QY-") and
            any(v["searchable"] for v in kb.history(key)) and not superseded(kb, key))


def agent(studio, db, kb, data):
    agents = studio.load(db, "agents") or {}
    name = label(data, "name")
    kind = field(data, "kind", 12)
    mode = field(data, "mode", 12)
    require(kind in ("research", "check") and mode in ("local", "assist"), "请选择工具和研判方式。")
    docs = data.get("docs")
    require(type(docs) is list and 0 < len(docs) <= 12 and
            all(isinstance(k, str) and active(kb, k) for k in docs), "请为 Agent 指定 1 至 12 份有效资料。")
    entry = dict(name=name, kind=kind, docs=list(dict.fromkeys(docs)), mode=mode,
                 department=label(data, "department"), duty=field(data, "duty", 220))
    if agents.get(name) == entry:
        return entry
    require(not any(identity(key) == identity(name) for key in agents), "同名 Agent 已存在，请另取名称。")
    require(len(agents) < 100, "每个企业最多保存 100 个 Agent。")
    studio.save(db, "agents", {**agents, name: entry})
    return entry


def workflow(studio, db, kb, data):
    require(data.get("confirmed") is True, "请先核对并确认规则。")
    agents = studio.load(db, "agents") or {}
    rules = studio.load(db, "rules") or {}
    pair = {}
    for kind in ("research", "check"):
        actor = agents.get(label(data, kind))
        require(actor and actor["kind"] == kind, "请分别选择查证和核验 Agent。")
        pair[kind] = actor
    anchor = field(data, "source", 80)
    allowed = [k for k in pair["research"]["docs"] if k in pair["check"]["docs"]]
    require(anchor in allowed, "主制度必须同时授权给两位 Agent。")
    keys = [anchor] + [k for k in allowed if k != anchor]
    versions = {k: version(kb, k) for k in keys if active(kb, k)}
    require(len(versions) == len(keys) and data.get("versions") == versions,
            "依据已经变更，请刷新并核对新版本。")
    base, extra = data.get("base"), data.get("extra")
    require(type(base) is list and type(extra) is list and 0 < len(base) <= len(base+extra) <= 20,
            "请至少设置一份常规材料，合计最多 20 份。")
    items = base+extra
    require(all(type(s) is str and 0 < len(s) <= 48 and s.strip() == s and s.isprintable()
                for s in items) and len({identity(s) for s in items}) == len(items), "请检查空白项或重复材料。")
    title = label(data, "name")
    rule = dict(title=title, anchor=anchor, base=base, extra=extra, versions=versions, actors=pair,
                threshold=money(data, "threshold") if extra else "0", submit=label(data, "submit"),
                reviewer=label(data, "reviewer"), query=title, items=items)
    require(identity(rule["submit"]) != identity(rule["reviewer"]), "经办和复核须分岗。")
    for key, existing in rules.items():
        if existing == rule:
            return dict(id=key)
        require(identity(title) != identity(existing["title"]), "该流程已存在。请另取名称保留历史。")
    require(len(rules) < 100, "每个企业最多保存 100 套流程。")
    tid = "wf-" + secrets.token_hex(6)
    studio.save(db, "rules", {**rules, tid: rule})
    return dict(id=tid)


def bind(kb, rule, data):
    amount = money(data, "amount")
    require(valid(kb, rule), "依据已更新，请复制流程并重新确认规则。")
    items = rule["base"] + (rule["extra"] if Decimal(amount) >= Decimal(rule["threshold"]) else [])
    return dict(amount=amount, applicant=label(data, "applicant"), rule={**rule, "items": items})


def valid(kb, rule):
    return current_evidence(kb, rule["versions"]) and all(active(kb, k) for k in rule["versions"])


def sign(case, data):
    signer = label(data, "signer")
    role = label(data, "role")
    require(role == case["rule"]["reviewer"], "须由指定复核岗位确认。")
    require(identity(signer) != identity(case["applicant"]), "申请人不能自行审批。")
    return dict(signer=signer, role=role)



def passages(kb, key, terms=()):
    """Use the same paragraph boundaries as Library.cite. Return only selected originals."""
    from jiuliu_knowledge.library import _passages
    head = next(v for v in kb.history(key) if v["selected"])
    rows = list(_passages(kb.read(key)))
    rows.sort(key=lambda row: -sum(t in row[3] for t in terms if t))
    return [kb.cite(dict(document=key, source_hash=head["source_hash"], version=head["version"],
                         first_line=a, last_line=b)) for a,b,_,_ in rows[:3]]


def evidence(kb, case):
    rule = case["rule"]
    sources = []
    terms = [rule["reviewer"], rule["threshold"], *rule["items"]]
    for key in [rule["anchor"], *(k for k in rule["versions"] if k != rule["anchor"])]:
        sources.extend(passages(kb, key, terms)[:2 if key == rule["anchor"] else 1])
    ok = valid(kb, rule) and any(s["citation"]["document"] == rule["anchor"] for s in sources)
    return dict(sources=sources, linked=True, supported=ok, items=rule["items"],
                known=ok, versions=rule["versions"])


def suggest(kb, key):
    require(active(kb, key), "请选择有效的主制度。")
    rows = passages(kb, key, ["复核", "元", "报价", "须", "提交", "材料"])
    require(rows, "制度中需要有正文段落，请补充后再试。")
    text = "\n".join(r["excerpt"] for r in rows)[:4000]
    price = re.search(r"(?:达到|不低于|满|自|≥|大于等于)?\s*(\d{1,12}(?:\.\d{1,2})?)\s*元", text)
    role = re.search(r"(?:交给|由|交|送)([\u4e00-\u9fa5]{2,12}?)(?:负责)?(?:复核|审批|审查|确认)", text)
    double = re.search(r"(?:两|二|2)\s*份报价", text)
    hint = {"threshold": price[1] if price else "", "reviewer": role[1] if role else "",
            "sources": rows, "base": [], "extra": []}
    if double:
        hint.update(base=["报价 A"], extra=["报价 B"])
    else:
        more = re.search(r"(?:另需|补充提交|追加|额外提供|还须提交|另附|另须提供)\s*([^。；，\n]{1,80})", text)
        if more:
            hint["extra"] = [s.strip() for s in re.split("[、和及]", more[1]) if s.strip()]
        entry = re.search(r"(?:须提供|需提供|提交|上传|材料[：:])([^。；\n，]{1,100})", text)
        if entry:
            hint["base"] = [s.strip() for s in re.split("[、和及]", entry[1]) if 0 < len(s.strip()) <= 48]
    return hint
