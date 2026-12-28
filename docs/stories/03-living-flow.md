# AI 干到一半，系统报超时，老板该不该再派一次？

**玖陆AI　/　老板手记　03**　·　LIVING FLOW　·　[四篇目录](README.md)　·　[下载完整 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/heads/main/docs/stories/jiuliu-living-os-0.2.0.pdf)

我们内部做 AI 协作，遇到过一个很具体的毛病。一个入口最多同步等 420 秒。时间一到，这边给我报超时。

> **这时候我只想知道一件事。另一头究竟干没干？**

要是已经干了，我再发一次，谁知道会不会干两遍？要是根本没接到，我等到明天也没用。

后来我们把提交和等待拆开。先拿到任务号。我关了窗口，回来还能沿着原号查，谁接了、现在卡在哪儿、有没有最终回执。

![这是另一次内部技术协作的时间线。它记录一次中途修改要求的过程，和前面报超时的那笔分开。](images/timeline.png)

*这是另一次内部技术协作的时间线。它记录一次中途修改要求的过程，和前面报超时的那笔分开。*

那次我发出任务 77 秒后改了要求。执行方接手时，明确说收到了修订。从发出任务到收到完成回执，一共 28 分 16 秒，包括中间的等待。

## 我改了要求，旧稿晚到怎么办？

我们拿办公室里常见的交稿流程做了个实验。一个 Agent 写稿，编辑负责复核。初稿的标题不合适，退回去改。第二稿已经有人接手，第一稿的“已完成”这时候才送到。

只看最后一条消息，进度就倒回去了。我们把同一组 22 次回执提交交给三种记法，看看它们各自会记下什么。

- **只记最后状态**　旧稿的完成消息来得最晚，就覆盖了正在办的第二稿。
- **先检查版本**　旧稿被挡住了。但同一份派单来了两次，仍然能记两遍。写稿 Agent 问的发布日期还没得到答复，稿子也能往下交。
- **LIVING FLOW**　认出了重复派单，拦下迟到的旧稿，也拦下了问题还没回答就要交付的那一次。最后留下 19 条有效记录。

这次我们还在中间关掉了一个进程，换另一个接着跑。三种记法都能找回原来的进度。真正拉开差距的地方，是下一条消息来了以后，哪些该收、哪些得挡住。

> 本次为本机合成交稿实验。22 次提交中，1 次重复、2 次拒收、19 条入账。读者可按相同脚本复现。

[查看三组对照](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/field-test.md)　·　[打开实验脚本](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/examples/compare_receipts.py)

## 再回来看那张续保材料单

在示例车队里，我先退回一张缺上期保单的材料单。经办人回来，能看到我上次留的话。他补一份材料，沿用原任务号，两位 Agent 重新查证和核验，我再打开看。

| 员工沿原单补交 | 人工确认验收 |
| --- | --- |
| ![员工提交材料](images/return.png) | ![同一任务的核验结果](images/done.png) |

*同一笔模拟任务。左图是员工补交上期保单，右图是材料核齐后由人确认的结果。*

### 我还要防着另一种“完成”

假如复核人问，新旧两份保单的生效时间衔接得上吗？经办人回了一句，“等出单再核对，这次只确认材料交接。”

> **问题有人答了。可问题解决了吗？**

我会把“核对正式保单”另留一个负责人和期限，等新保单回来再核对。交接结束了，这件事还得有人惦记。光靠协作记录证明不了保险已经生效。

## Temporal 和我们各自做什么？

有人问我，既然有了 Temporal，为什么还做 LIVING FLOW？我拿刚才那张单子说。

![企业接入示意。等待、交接和业务核实分别处理，真实身份和业务系统由企业接入。](images/handoff.png)

*企业接入示意。等待、交接和业务核实分别处理，真实身份和业务系统由企业接入。*

等员工补件，程序中间要重启，**Temporal** 可以依据保留下来的工作流历史接着跑。第二稿来了，第一稿的回执还能不能收，谁的问题没答，归 **LIVING FLOW** 的交接规则管。

我不想让试用的人先搭一套服务。社区工作台默认在本机用 SQLite。需要接自己的 Agent，可以用 SDK。想试中断续办，再按指南准备 Temporal CLI 和适配依赖。

> 公开的恢复演练覆盖本机更换 Worker 和开发服务正常重启。跨机部署、消息通知、支付核账和组织授权要结合企业现有系统处理。

[使用手册](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/guide.md)　·　[Agent SDK 与恢复测试](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/connect.md)　·　[本机 Temporal 演练](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/studio-temporal.md)

## 在示例车队里试一遍

[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-windows-light.zip)　·　[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-developer.zip)　·　[查看版本说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.2.0)

两个仓库提供同一套联合工作台，任选一个包即可。Windows 解压后进入 `JiuliuStudio`。有 Python 3.11+ 和 SQLite FTS5 时双击 `Start.cmd`。缺少环境时，Windows x64 可先运行 `Prepare-Windows.cmd`，确认后下载所需组件。默认离线，请使用虚构或公开资料。

[企业记忆系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/guide.md)　·　[企业神经系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/guide.md)　·　[自选模型接入](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/model.md)

---

上一篇　[去年我特批了一次，怎么就成了公司规定？](02-living-knowledge.md)　　下一篇　[企业的事都进了 ERP，为什么还要靠老板追？](04-living-os.md)

玖陆智能科技（内蒙古）有限公司　·　LIVING OS 社区版 0.2.0
