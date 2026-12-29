# 如果老板不催，公司靠什么运转？

**玖陆AI　/　老板手记　01**　·　LIVING OS　·　[四篇目录](README.md)　·　[下载完整 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/heads/main/docs/stories/jiuliu-living-os-0.2.0.pdf)

我现在管着三家公司。有一段时间，我同时用着好几个 AI，最熟练的动作是复制、粘贴。

把一个 AI 的方案发给另一个，让它干活。干完了，把结果拷回来，请前一个看。它说有两个地方不对，我再把意见送回去。

后来我想，假如这三个窗口后面坐的是三个员工，我会允许他们这样跟我配合吗？

> **他们互相之间一句话都不用说。公司里负责跑腿的，是我。**

## 我想请你故意少交一份材料

我们把车队里常碰到的事，做成了一场能在你电脑上跑的演练。用到的两个项目，我们都开源了。一个叫 **LIVING KNOWLEDGE 企业记忆系统**，管这件事该按什么办。一个叫 **LIVING FLOW 企业神经系统**，管接下来轮到谁办。

你只要下载一次。打开工作台，先去我给你准备的一家虚构企业，栖云示例车队。

![社区版实机画面。点中间的「开始续保演练」，你会接到 028 号车的续保材料核对任务。](../screenshots/v042/home.png)

*社区版实机画面。点中间的「开始续保演练」，你会接到 028 号车的续保材料核对任务。*

### 先试一次，再往下看

假设你是车队专员，手上只有行驶证复印件。上期保单还没送来，就先别勾。点「提交材料单」，依次让查证 Agent 和核验 Agent 接手。

[Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-windows-light.zip)　·　[开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-developer.zip)　·　[启动说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/windows-local.md)

## 换我坐在老板的位置上看

我最不喜欢看到的四个字，是“材料不全”。缺了什么？谁说得交？又得打电话。

这一次我能看到，行驶证复印件已经交了，少的是上期保单。点开下面的出处，《续保交接办法》第 1 版第 3 行写着需要哪两样材料，《岗位分工表》写着谁负责准备、谁来复核。

| 员工首次提交 | 核验后退回 |
| --- | --- |
| ![员工提交材料](images/employee.png) | ![同一任务的核验结果](images/missing.png) |

*左边是员工第一次提交时勾选的材料。右边是核验结果，缺了上期保单，不能直接结案。*

### 这时我只需要说一句话

“请补交上期保单。”我点「退回补充」。你再回到员工的位置，刚才已经交过的材料还在，上面多了我的退回意见。

请把上期保单勾上，重新提交。两位 Agent 再查一遍，材料齐了，最后那一下确认还得由人来点。

> 演练按材料名称、版本和制度引用核对清单，不鉴别保单真伪。这里是同一台电脑上的角色演练。

## 屏幕上写着“已验收”，我还想问一句

新保单在哪儿？从什么时候开始生效？

你点开「查看任务记录」，能查到我退回过一次，也能看到你后来补了什么。两轮用的还是原来的任务号。

![点开第 1 轮，退回意见、当时的材料单和引用都还在。](images/history.png)

*点开第 1 轮，退回意见、当时的材料单和引用都还在。*

可从头到尾，咱们办的都是材料交接。刚才谁也没给这辆车出新保单。

要是我只看一个绿色的“完成”，最要紧的那件事就让我给漏了。

### 所以我给自己留了个问题

我希望在公司的正式流程里，有人专门负责拿回新保单，核对新旧保单的起止时间。材料可以交完，续保结果还得接着查。该由业务系统给出的答案，不能让一张材料单替它答了。

你也可以找一件上个月亲自催了三次的事，问问自己，哪一次真的需要你作决定？

> **剩下那几次，就是我想让这套系统接过去的工作。**

## 在示例车队里试一遍

[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-windows-light.zip)　·　[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.2.0/Jiuliu-Studio-0.2.0-developer.zip)　·　[查看版本说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.2.0)

两个仓库提供同一套联合工作台，任选一个包即可。Windows 解压后进入 `JiuliuStudio`。有 Python 3.11+ 和 SQLite FTS5 时双击 `Start.cmd`。缺少环境时，Windows x64 可先运行 `Prepare-Windows.cmd`，确认后下载所需组件。默认离线，请使用虚构或公开资料。

[企业记忆系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community/blob/v0.2.0/docs/guide.md)　·　[企业神经系统指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/guide.md)　·　[自选模型接入](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.2.0/docs/model.md)

---

下一篇　[去年我特批了一次，怎么就成了公司规定？](02-living-knowledge.md)

玖陆智能科技（内蒙古）有限公司　·　LIVING OS 社区版 0.2.0
