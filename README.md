# LIVING FLOW · 玖陆AI 企业神经系统

**多 Agent 协作引擎社区版 0.3.0**　·　LIVING OS 企业生命系统　·　[Apache-2.0](LICENSE)

[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.3.0/Jiuliu-Studio-0.3.0-windows-light.zip)　｜　[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.3.0/Jiuliu-Studio-0.3.0-developer.zip)　｜　[版本说明](CHANGELOG.md)

两个包都包含协作引擎、知识库和同一套联合工作台。**选一个下载即可**，无需再从知识库项目下载一次。工作台默认离线，无需模型账号。

一次续保申请少交了上期保单。查证 Agent 找出对应条款，核验 Agent 标出缺项，你把申请退回。员工补齐材料后，大家沿原任务号继续。打开任务记录，仍能看到第一轮交了什么、为什么退回、第二轮依据哪一版制度结案。

![联合工作台首页，可从这里开始续保演练或继续原任务](docs/screenshots/home.png)

## 从一条制度到一张完成的任务单

演练里有两位 Agent。查证 Agent 找到本单适用的制度和岗位，核验 Agent 对照材料给出缺项或齐备的结果。老板可以打开引用核实原文，再决定退回或验收。默认由本地规则完成演练，模型建议是可选项。

[企业架构深度版 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.3.0/docs/depth/enterprise-architecture.pdf)　·　[企业记忆系统 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.3.0/docs/depth/living-knowledge.pdf)　·　[企业神经系统 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.3.0/docs/depth/living-flow.pdf)

## 老板手记（0.2.0 存档） · 如果老板不催，公司靠什么运转？

我管着三家公司，同时用着好几个 AI。后来我发现，负责在几个窗口之间跑腿的那个人，是我。

1. [如果老板不催，公司靠什么运转？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/01-without-reminders.md)
2. [去年我特批了一次，怎么就成了公司规定？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/02-living-knowledge.md)
3. [AI 干到一半，系统报超时，老板该不该再派一次？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/03-living-flow.md)
4. [企业的事都进了 ERP，为什么还要靠老板追？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/04-living-os.md)

[图文目录](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/README.md)　·　[下载完整 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/heads/main/docs/stories/jiuliu-living-os-0.2.0.pdf)　·　[在线阅读](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/jiuliu-living-os-0.2.0.pdf)

## 先打开工作台

完整解压，进入 `JiuliuStudio` 目录。请用包内虚构资料演练。

| 使用环境 | 启动方式 |
| --- | --- |
| Windows x64，没有 Python | 双击 `Prepare-Windows.cmd`，选 1 准备本地运行环境，或选 2 同时准备 PDF、DOCX 解析组件。核对来源和许可并确认下载后，再双击 `Start.cmd`。[准备说明](docs/windows-local.md) |
| Windows，已有 Python 3.11+ | 双击 `Start.cmd`。若启动失败，请检查 Python 是否支持 SQLite FTS5。 |
| macOS 或 Linux | 在开发包的 `JiuliuStudio` 目录执行 `sh Start.command`，需要 Python 3.11+ 和 SQLite FTS5。 |
| Docker Compose | 在开发包的 `JiuliuStudio` 目录执行 `docker compose up --build -d`，首次构建需要基础镜像。访问 [本机工作台](http://127.0.0.1:8765/)，停止用 `docker compose down`。 |

直接使用启动器时，如果浏览器没有自动打开，请访问终端显示的本机地址。演练数据保存在 `JiuliuStudio/data`，按 Ctrl+C 停止，之后从同一目录重开可继续办理。Docker 使用独立数据卷。基础版支持 Markdown 和文本导入，Windows 可选解析组件支持文字型 PDF、DOCX。

## 试一次退回与同号续办

1. 选择 **开始续保演练**。第一轮只勾选“行驶证复印件”，提交材料单。
2. 依次选择 **运行查证**、**运行核验**。打开依据原文，核对制度版本、行号以及缺少的材料。
3. 选择 **退回补充**，写下“请补交上期保单”，确认退回。留意任务号没有变化，轮次已更新。
4. 第二轮同时勾选两项材料，再次查证和核验。核对结果后，由你选择 **确认验收并结案**。交付和验收各有自己的记录。

想了解核验依据从哪里来，可以打开[关系图谱](docs/screenshots/graph.png)，查看制度引用了哪份岗位分工、替代了哪个旧版本。若引用版本在验收前发生变化，需要退回原单，按当前版本重新查证。

![同号续办，核验 Agent 指出缺件，老板决定是否退回](docs/screenshots/missing.png)

## 用自己的模型辅助研判

打开 **模型设置**，填入兼容 Chat Completions 的服务地址、模型名和可选密钥。查证后点击 **预览任务研判**，核对目标地址、问题和摘录。只有你确认本次发送后，工作台才会请求模型。也可以在知识库问“续保应该提前多少天？”，沿回答附带的引用回查原文。

![模型研判指出还缺上期保单，并列出续保交接办法与岗位分工表的版本和行号](docs/screenshots/insight.png)

图中第一轮已交行驶证复印件，还缺上期保单。点击引用可核对《续保交接办法》第 3 行，以及《岗位分工表》第 3–4 行。模型建议不改变材料、规则或验收结果。点击 **切回离线**，仍可检索、查证和办理任务。[模型配置、数据范围与错误处理](docs/model.md)

## 把协作引擎接入自己的程序

| 目标 | 入口 |
| --- | --- |
| 让两个 Python 处理函数接续工作 | [Agent SDK](docs/connect.md) 绑定节点和操作号，保存提交结果。成功后用原操作号重试可取回原引用。 |
| 处理重复、迟到及未答复的回执 | [22 次合成提交对照](docs/field-test.md) 包含 19 条有效事件、1 次重复和 2 次拒收，可运行同一脚本复现。 |
| 更换 Worker 后继续工作 | [Temporal 工作流](docs/connect.md) 和[工作台可选模式](docs/studio-temporal.md)需要额外依赖。只安装依赖不会改变默认账本。 |
| 使用容器启动 | [Docker Compose 与部署说明](deploy/README.md) |

两个 Python 安装包都在解压后的 `JiuliuStudio/packages/`。只需协作库时，在虚拟环境中进入 `JiuliuStudio` 目录，运行以下命令。

```sh
python -m pip install --no-index --no-deps ./packages/jiuliu_agent_flow-0.3.0-py3-none-any.whl
python -m jiuliu_agent_flow --version
```

本地 `Flow` 使用 SQLite，单任务支持 1–32 个节点、最多 2,048 条有效事件。节点名由应用声明。接入方负责身份和权限、消息投递、外部写入去重及业务判断。模拟岗位用于演练，不能充当生产账户。

[开发者手册](docs/guide.md) · [组件与许可](THIRD_PARTY.md) · [版权声明](NOTICE)

Copyright 2026 玖陆智能科技（内蒙古）有限公司
