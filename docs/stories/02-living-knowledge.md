# 去年我特批了一次，怎么就成了公司规定？

**玖陆AI　/　老板手记　02**　·　LIVING KNOWLEDGE　·　[四篇目录](README.md)　·　[下载完整 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/heads/main/docs/stories/jiuliu-living-os-0.2.0.pdf)

假设去年有个客户情况特殊，我同意他晚一个月付款。今年销售问 AI，这个客户的账期是多少天？

AI 把我去年的原话找了出来，连时间、会议纪要和出处都对得上。销售一看，老板批过，照办吧。

> **这时候，AI 把资料找得越准，我越担心。**

因为我去年同意的是那一笔。这里面差了四个字，**仅限本次**。

![企业管理设计。一次特批留在那张单上，员工的建议经过核实和授权，才可能成为新规定。](images/exception.png)

*企业管理设计。一次特批留在那张单上，员工的建议经过核实和授权，才可能成为新规定。*

我给企业记忆系统 LIVING KNOWLEDGE 提的第一个要求，是让接手的人分得清，公司今天认哪一条，当时又为什么破了一次例。

## 我会先拿哪几份东西进知识库？

假如今天让我跟车队一起搭知识库，我先找一笔办过的续保，请经办人带上三样东西。

- **正式制度**　比如《续保交接办法》，要看谁发布、何时生效、适用哪个岗位。今天办事，从这里找依据。
- **业务原件**　那一次实际签了什么、哪天付款、保障从几点开始，要回到合同、财务记录和正式保单核对。
- **历史经验**　请老员工讲一讲，上次为什么坚持多看一眼保障开始时间。这个判断值得留下来，是否写进制度得另作决定。

### 第一层先把原文和版本留好

拿公开或虚构的资料练手。在工作台打开「知识库」，选「新建文档」或「导入文件」。我给每份文件一个固定编号，改版时沿用它。譬如分工表编号是 roles，就在交接办法里单列一行「引用：roles」，两份文件便连起来了。PDF 和 Word 的本地解析需要另装相应组件。

应用为了方便查找，另建了检索索引。搜到一句话，我得能回到当时的文件、版本和行号。真正接企业资料前，还要接好员工身份和查阅权限，先限定他能看的范围。

> 社区版用于可信本机演练，不带正式组织认证和多租户隔离。请勿把真实客户资料、合同和保单放进示例库。

[知识库安装指南](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/guide.md)　·　[导入与图谱示例](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/relations.md)

## 第二层图谱，帮我找漏改的地方

假设我要换个岗位来复核。人事把《岗位分工表》改了，我还想知道，有没有别的文件仍按老办法让员工交材料？

![以《续保交接办法》为中心。左侧能看到引用它的材料单、它引用的分工表和它替代的历史版。](images/graph.png)

*以《续保交接办法》为中心。左侧能看到引用它的材料单、它引用的分工表和它替代的历史版。*

进「关系图谱」，把中心文档换成《岗位分工表》，方向选「反向查找」。我本来只在想续保，这时却多看到一份《车辆交接检查表》。

![实机反查得到两条引用，分别在《车辆交接检查表》和《续保交接办法》的第 5 行。](images/backlink.png)

*实机反查得到两条引用，分别在《车辆交接检查表》和《续保交接办法》的第 5 行。*

这两份都值得打开核对。图上的线来自原文明写的关系，点开能查出处。要不要改、改哪一句，由负责人读完再定。

## 今天查到 45 天，去年查到 30 天

回头查去年经办人有没有耽误询价，能拿今年的新规定去考核他吗？

我们用社区版做了一个小实验。先把“到期前 30 天启动询价”写进第 1 版第 3 行，把搜到的完整引用存下来。再改成提前 45 天启动询价。

![企业接入设计与版本实验。上方权限由企业系统接入，下方两次回查用社区版即可验证。](images/versions.png)

*企业接入设计与版本实验。上方权限由企业系统接入，下方两次回查用社区版即可验证。*

再搜一次，查到的是 **45 天**。拿旧引用回查，还是 **30 天**。历史库和完整引用都得留着，单存一段 AI 答复不够。

这里说的是启动询价。工作台里提前 15 天，指的是提交材料。两个动作，都是虚构的示例规则。

> **员工不用再去几千条聊天记录里证明，自己当时为什么那么办。**

<details>

<summary>自己试一次，看新版和旧引用各返回什么</summary>

按上文安装指南装好 0.2.0 的知识库包后，在 Python 中运行以下示例。使用临时目录，不改动现有资料。

```python
from jiuliu_knowledge import Library
from tempfile import TemporaryDirectory
from pathlib import Path
with TemporaryDirectory() as tmp, Library(Path(tmp)/"sample.db") as kb:
    kb.put("policy","# 保险询价\n\n到期前30天启动询价。",expected=0)
    hit=kb.search("启动询价",limit=1)[0]
    kb.put("policy","# 保险询价\n\n到期前45天启动询价。",expected=1)
    current=kb.search("启动询价",limit=1)[0]
    historical=kb.cite(hit["citation"])
    for r,days,v in [(current,"45天",2),(historical,"30天",1)]:
        assert days in r["excerpt"] and r["citation"]["version"]==v and r["citation"]["first_line"]==3
        print("PASS",v,r["citation"]["first_line"],r["excerpt"])
```

</details>

## 在示例车队里试一遍

[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-windows-light.zip)　·　[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-developer.zip)　·　[查看版本说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.2.0)

两个仓库提供同一套联合工作台，任选一个包即可。Windows 解压后进入 `JiuliuStudio`。有 Python 3.11+ 和 SQLite FTS5 时双击 `Start.cmd`。缺少环境时，Windows x64 可先运行 `Prepare-Windows.cmd`，确认后下载所需组件。默认离线，请使用虚构或公开资料。

[企业记忆系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/guide.md)　·　[企业神经系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/guide.md)　·　[自选模型接入](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/model.md)

---

上一篇　[如果老板不催，公司靠什么运转？](01-without-reminders.md)　　下一篇　[AI 干到一半，系统报超时，老板该不该再派一次？](03-living-flow.md)

玖陆智能科技（内蒙古）有限公司　·　LIVING OS 社区版 0.2.0
