# 企业的事都进了 ERP，为什么还要靠老板追？

**玖陆AI　/　老板手记　04**　·　LIVING OS　·　[四篇目录](README.md)　·　[下载完整 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/heads/main/docs/stories/jiuliu-living-os-0.2.0.pdf)

我对 ERP 有一个挺具体的要求。

早上打开它，看见一件事出了问题。我点进去，能看到前因后果，知道谁在处理。需要我作决定，我就在这里把意见给了，最好就能去干下一件事。

要是点进去还得再开一套老系统，重新搜一遍单号，找个人把材料发给我，最后回到群里说“同意”，那我花钱做的这个首页到底帮了我什么？

![LIVING OS 三维交互样片，采用示意数据。这里展示的是经营入口的设计，和社区版模拟车队的操作界面分开。](images/living-os.png)

*LIVING OS 三维交互样片，采用示意数据。这里展示的是经营入口的设计，和社区版模拟车队的操作界面分开。*

我们把三家公司放在一片星空里。我想先知道哪家公司有事，再沿着它找到部门、岗位和业务记录。员工每天打开的第一张单，可能恰恰是我一路找到的最后一张单。

> **我叫它“生命系统”，是因为我希望公司有了变化，工作就能跟着往下走。**

## 我没打开对话框，工作从哪儿开始？

比如一笔保险快到询价日期了。我希望到了那天，即使没有人提醒我，系统也知道该找谁。要做到这一步，下面四层先得把事认准。

![LIVING OS 的八层分工。这里的 L2 指业务接入网关，知识库里的第二层图谱是另一套分层。](images/eight-layers.png)

*LIVING OS 的八层分工。这里的 L2 指业务接入网关，知识库里的第二层图谱是另一套分层。*

- **L1　业务来源**　保单日期看正式原件，付款看财务记录，任命看生效的人事文件。群里说付过款了，先当一条核对线索。
- **L2　接入网关**　经办人只需要核对这笔款，原系统就按授权返回这一笔的结果，不用把整本账给他。
- **L3　业务关系**　从保单找到车辆、公司、岗位，再查今天谁在岗。经办人调走了，事情也得有人接。
- **L4　权限与任务**　谁能看、谁能办、谁能批，分开记录。派过的任务查原号，不要每天新派一次。

## 同一张单，三个人各看什么？

![这是我希望在企业里接通的工作方式。经办人补证据，AI 找缺口，超出授权再交给我。](images/three-roles.png)

*这是我希望在企业里接通的工作方式。经办人补证据，AI 找缺口，超出授权再交给我。*

- **L5　企业 AI**　把台账、制度和材料放在一起核对。碰到两份规定互相冲突，把原文摆出来，找负责人定。
- **L6　场景规划**　员工先看要补什么，主管看哪里不一致。轮到我时，先告诉我超了多少预算、有哪些选择、最晚哪天得定。
- **L7　场景运行**　我从公司点进一辆车，再看它的保单。关掉详情，还能回到刚才那家公司，接着看下一件事。
- **L8　客户端**　员工在岗位工作台交材料，我在经营页面作决定。两边用同一个业务编号，各自看到获准处理的部分。

我点下“同意”，系统还得核对这次授权，再由网关请求原业务系统办理。等对方返回结果，页面才有依据更新。

## 我怎么知道自己少跑了一趟？

员工提交，我在原来的页面给出决定。他能不能在原单看到、接着办，最后我还能查到真正的结果？要是兜一圈仍要我另发一条微信，这里就还没做完。

![在 028 号车的续保任务里，我能看到查证 Agent 找到了哪两份制度，点开引用就能核对原文。最后的验收仍然由我来做。](../screenshots/v042/insight.png)

*在 028 号车的续保任务里，我能看到查证 Agent 找到了哪两份制度，点开引用就能核对原文。最后的验收仍然由我来做。*

今天你能下载到的，是企业记忆系统和企业神经系统，以及把两者放在一起的模拟车队。默认用本地规则，不需要模型账号。真实业务接口、审批身份和完整生产 ERP，要结合自己的企业另行接入。

> **我想批的是例外。那些早就有规矩的事，公司得有能力自己往下办。**

[生命系统样片](https://github.com/jiuliuaiceo-spec/living-os)　·　[八层架构原文](https://github.com/jiuliuaiceo-spec/living-os/blob/main/docs/architecture-v1.2.1.md)　·　[模型接入说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/model.md)

## 在示例车队里试一遍

[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-windows-light.zip)　·　[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-developer.zip)　·　[查看版本说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.2.0)

两个仓库提供同一套联合工作台，任选一个包即可。Windows 解压后进入 `JiuliuStudio`。有 Python 3.11+ 和 SQLite FTS5 时双击 `Start.cmd`。缺少环境时，Windows x64 可先运行 `Prepare-Windows.cmd`，确认后下载所需组件。默认离线，请使用虚构或公开资料。

[企业记忆系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/guide.md)　·　[企业神经系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/guide.md)　·　[自选模型接入](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/model.md)

---

上一篇　[AI 干到一半，系统报超时，老板该不该再派一次？](03-living-flow.md)　　回到开篇　[如果老板不催，公司靠什么运转？](01-without-reminders.md)

玖陆智能科技（内蒙古）有限公司　·　LIVING OS 社区版 0.2.0
