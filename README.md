# LIVING FLOW · 玖陆AI 企业神经系统

**多 Agent 协作引擎社区版 0.3.0**　·　LIVING OS 企业生命系统　·　[Apache-2.0](LICENSE)

## 028 号车的续保材料，为什么被退回了？

“材料昨天就交了。”“还差一份。”两句话都对。作为老板，我想知道的是，**到底缺什么，谁说必须交，补齐以后谁来确认？**

在玖陆AI 企业神经系统里，员工交材料，查证 Agent 找制度，核验 Agent 对清单。每次退回、补交和验收都沿用一个任务号。下面是 **0.3.0 社区版 · 栖云示例车队** 的两轮实机演练。默认用本地规则查证和核验，不需要模型账号。

### 01　第一轮，员工只交一份材料

在星空首页点「开始续保演练」。我派出“核对 028 号车续保材料”这张单。换到员工这一步，保留默认勾选的行驶证复印件，先不勾上期保单。这样，后面的人就知道第一轮到底交了什么。

![员工提交页，行驶证复印件已勾选，上期保单未勾选，上方显示五个办理步骤](docs/screenshots/round1-submit.png)

### 02　两个 Agent 分工，给出退回的理由

点「运行查证 Agent」，它从共用知识库找出《续保交接办法》和《岗位分工表》。再点「运行核验 Agent」，它会比对员工的材料单。**已提交行驶证复印件，缺少上期保单。**

![第一轮核验指出缺少上期保单，列出制度和岗位分工原文，供老板决定是否退回](docs/screenshots/round1-review.png)

我点开《续保交接办法》v1 第 3 行核对要求，再选「退回补充」，写下“请补交上期保单”。员工打开原任务就能看到这条意见。

### 03　第二轮，员工接着办，我来决定能不能结案

员工补勾上期保单，再跑一次查证和核验。**任务号没换，材料单从 v1 变成了 v2。** 按钮现在显示「确认验收并结案」。清单齐备只说明两项都已勾选，证件真伪和实际内容仍要由人核实。

![同一任务的第二轮，两项材料均已提交，系统提示由老板核对并确认结案](docs/screenshots/round2-review.png)

### 04　过一周再问，第一轮的依据还在吗？

结案后打开「任务记录」，展开第一轮。退回意见、当时的材料单、引用的制度版本和行号都还在。即使接手的人没看过当天的群聊，也能查清为什么退回、后来补了什么。

![第二轮任务记录中展开第一轮，能看到退回意见、原材料单、两条引用和角色回执](docs/screenshots/round2-history.png)

## 我们公司遇到过一次中途改要求

12 月 24 日，我发出一项技术任务，**77 秒后修改了要求**。执行方接手时沿原任务号确认收到了修订。从我派单到收到完成回执，一共 28 分 16 秒，包含等待时间。靠这个任务号，我能核对对方收到的是哪一版要求。

这是一笔[玖陆内部历史记录](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/03-living-flow.md)，用途是说明修订怎么追踪。单笔耗时不能用来推算节省了多少工时。

**如果上一轮的回执迟到了呢？** 在另一个[可复现的社区版实验](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/field-test.md)里，两个进程先后提交 22 次。系统保留 19 条有效记录，识别 1 次重复，拒收 2 次不符合条件的提交。你可以运行同一份示例，检查旧回执会不会把新进度覆盖掉。

## 换到你公司的业务里

| 你遇到的情况 | 可以怎么做 |
| --- | --- |
| 车辆交接换了经办人 | 用内置的车辆交接模板试办，接手人沿任务号查材料、意见和待办。 |
| 审批之前制度改了 | 当引用版本发生变化，先退回原单，按当前版本重新查证，再由人决定。 |
| 想把自己的两个 Agent 接起来 | 用 [Python SDK](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/connect.md) 接入处理函数。需要跨 Worker 恢复流程时，再配置 [Temporal 适配](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/studio-temporal.md)。 |

这是单机角色演练。接入其他业务要自行定义材料清单和核验规则，并对接真实身份、权限与外部系统。

[看两位 Agent 共用的制度从哪里来 → 企业记忆系统](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community)　·　[星空首页实拍](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/screenshots/home.png)

<details>
<summary>安装细节、开发接口和使用边界</summary>

### 开发接入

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

**本机启动方式**

| 使用环境 | 启动方式 |
| --- | --- |
| Windows x64，没有 Python | 双击 `Prepare-Windows.cmd`，选 1 准备本地运行环境，或选 2 同时准备 PDF、DOCX 解析组件。核对来源和许可并确认下载后，再双击 `Start.cmd`。[准备说明](docs/windows-local.md) |
| Windows，已有 Python 3.11+ | 双击 `Start.cmd`。若启动失败，请检查 Python 是否支持 SQLite FTS5。 |
| macOS 或 Linux | 在开发包的 `JiuliuStudio` 目录执行 `sh Start.command`，需要 Python 3.11+ 和 SQLite FTS5。 |
| Docker Compose | 在开发包的 `JiuliuStudio` 目录执行 `docker compose up --build -d`，首次构建需要基础镜像。访问 本机地址 `http://127.0.0.1:8765/`，停止用 `docker compose down`。 |

直接使用启动器时，如果浏览器没有自动打开，请访问终端显示的本机地址。演练数据保存在 `JiuliuStudio/data`，按 Ctrl+C 停止，之后从同一目录重开可继续办理。Docker 使用独立数据卷。基础版支持 Markdown 和文本导入，Windows 可选解析组件支持文字型 PDF、DOCX。

**可选模型研判**

打开「模型设置」，配置兼容 Chat Completions 的地址与模型名。查证后点「预览任务研判」，核对目标地址和摘录后按次确认发送。模型建议不会改变材料和验收结果。可随时切回离线。查看[研判实拍](docs/screenshots/insight.png)或[配置说明](docs/model.md)。

</details>

### 继续阅读

[老板手记 · 四篇图文](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/README.md)　·　[企业架构深度版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/depth/enterprise-architecture.pdf)　·　[知识分册](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/depth/living-knowledge.pdf)　·　[协作分册](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/depth/living-flow.pdf)

[使用指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/guide.md)　·　[Windows 环境准备](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/windows-local.md)　·　[模型配置与发送范围](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/model.md)　·　[版本记录](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/CHANGELOG.md)

<details>
<summary>展开四篇老板手记目录</summary>

1. [如果老板不催，公司靠什么运转？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/01-without-reminders.md)
2. [去年我特批了一次，怎么就成了公司规定？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/02-living-knowledge.md)
3. [AI 干到一半，系统报超时，老板该不该再派一次？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/03-living-flow.md)
4. [企业的事都进了 ERP，为什么还要靠老板追？](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/04-living-os.md)

[0.2.0 老板手记合订本](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/stories/jiuliu-living-os-0.2.0.pdf)

</details>

Copyright 2026 玖陆智能科技（内蒙古）有限公司　·　[Apache-2.0](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/LICENSE)

## 下载联合工作台 · 0.3.0

两个项目提供**同一套工作台**，选一个包就能体验知识库和协作引擎。默认离线运行，使用虚构资料。模型问答需自行配置服务并逐次确认发送。

- **Windows 轻量版**　完整解压到可写目录。已有 Python 3.11+ 和 SQLite FTS5，双击 `JiuliuStudio/Start.cmd`。Windows x64 缺少环境时先运行 `Prepare-Windows.cmd`，确认后联网获取所选组件。
- **开发包**　包含两个项目的源码、wheel、源码分发包、测试、示例和容器配置。先读[开发指南](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/blob/v0.3.0/docs/guide.md)。

首次打开，点「开始续保演练」，第一轮只勾选行驶证复印件。数据保存在本机，社区版没有企业账号和租户隔离。升级前请先停用旧副本并完整备份数据，解压到新目录体验。

[版本说明与 SHA-256](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.3.0)

[**下载 Windows 轻量版**](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.3.0/Jiuliu-Studio-0.3.0-windows-light.zip)　·　[**下载开发包**](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.3.0/Jiuliu-Studio-0.3.0-developer.zip)
