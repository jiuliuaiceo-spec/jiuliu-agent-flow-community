# LIVING FLOW · 玖陆AI 企业神经系统

**社区版 0.4.2**　·　Copyright 2026 玖陆智能科技（内蒙古）有限公司　·　[Apache-2.0](LICENSE)

[玖陆 AI · 生命系统](https://github.com/jiuliuaiceo-spec/living-os)　/　[企业记忆系统](https://github.com/jiuliuaiceo-spec/jiuliu-knowledge-community)　/　[企业神经系统](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community)

**0.4.2 · 材料还没填完，切到知识库查依据，再回原单接着办。**

![实机动图，星球让出工作区，依次展开知识库、关系图谱，收起后再打开协作工作台和任务记录](docs/screenshots/v042/living-os.gif)

**15 秒实机演示**　首页点「知识库」查续保制度，切到「关系图谱」核对引用，收起回到星球，再打开协作工作台看任务记录。动图自动循环，实际操作请启动本地工作台。

**怎么收起**　点右上角的 ×、底部小星球或按 Esc。查看原文或放大图谱时，先按 Esc 退出这一层。 在同一企业里临时收起，重新打开可以继续操作。

## 10 分钟，不写代码，把一条采购制度变成能办完的流程

我给公司定了条规矩，单笔采购达到 5000 元，要拿两份报价给财务主管复核。现在员工申请买一台 6800 元的打印设备，只交了一份报价。**谁能发现少了材料？员工补齐以后，上一轮为什么退回，还能查得到吗？**

在 0.4.2 里，用自己的企业名称、部门和岗位就能试。一个 Agent 查制度，另一个对清单，最后由人确认。两份练习资料、知识库和协作引擎都在一个压缩包内。默认本地运行，不需要模型账号。

[跟着实机截图操作](docs/quickstart.md)　·　[查看版本说明](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.4.2)

![青屿办公用品公司的企业空间，两份资料、两位 Agent 和一条自行配置的采购流程](docs/screenshots/v042/hub.png)

## 第一次打开，先从自己的企业开始

| 建议用时 | 在工作台上做什么 | 完成后能看到什么 |
| --- | --- | --- |
| 0–2 分钟 | 解压，双击 `Start.cmd`，点 **创建我的企业** | 新企业的资料、Agent 和流程数量都是零。可以随时切回车队演示 |
| 2–4 分钟 | 在「导入制度」选择「试用资料」文件夹，预览后确认 | 制度和岗位表各有版本号，图谱中能从制度找到责任岗位 |
| 4–6 分钟 | 配置查证员、核验员，选中两份共同资料 | 看到分工和两人都能使用的制度 |
| 6–8 分钟 | 选「采购审批」或自定义，从制度提取建议，核对 5000 元门槛 | 能逐行对照原文，确认后规则才生效 |
| 8–10 分钟 | 发起 6800 元申请，先交报价 A，再退回补 B | 原任务进入第二轮，另一名模拟复核人可以确认，历史回执留在原单上 |

这是准备好资料时的体验安排。首次下载运行组件、阅读和录入的时间随网络、电脑和操作者而变。

### 员工与两个 Agent 怎么分工

![协作工作台在星空中展开，办理时可从下方切到知识库查依据](docs/screenshots/v042/workspace.png)

给第一位取名「采购制度查证员」，指定查证工具，负责找出制度原文和版本。第二位叫「报价核验员」，负责检查金额条件、勾选的材料和依据版本。流程绑定双方共同获准使用的资料。可以单独新增 Agent，也可以复制一条已有流程改成自己的。

![配置查证员、核验员及共同资料](docs/screenshots/v042/agents.png)

### 老板定规则，交给系统逐笔检查

常规材料填「报价 A」。达到 5000 元，追加「报价 B」。复核岗位选财务主管。启用前把表单条件与制度原文放在一起看，特别注意“达到”和“超过”的区别。当前金额条件按大于等于执行。依据换版后，旧规则不能直接用于新的验收。

![流程预览将金额门槛、复核人和引用行号放在一起](docs/screenshots/v042/rule.png)

### 缺什么、找谁补，写在同一张单上

第一轮只选报价 A。系统列出缺少报价 B，给出原文出处。这时无法直接验收，复核人可以把要求写清楚，退回经办岗位。

![第一轮实测，6800 元采购缺报价 B，不能结案](docs/screenshots/v042/missing.png)

同一个任务号重新打开，报价 A 仍然勾选。再选 B 并提交，两位 Agent 重新查证和核验。申请人不能用相同姓名自行确认，切到错误的岗位也无法完成。选择财务主管并填写不同的模拟姓名，确认后点击「查看回执」，就能找到首轮材料和退回理由。

![第二轮验收后查看原任务两轮办理记录](docs/screenshots/v042/history.png)

## 换成你的业务

例如会展公司可以把「报价」换成「验收记录」，单笔达到 3000 元再追加现场照片，由会展总监确认。返修工坊也可以设置维修单、照片和售后经理。没有金额条件的事项，把金额门槛和追加材料一起留空。**配置的是提交、查证、核验、补件、人工复核这条流程。**

- 资料、岗位和历史按本机工作区分开。姓名和岗位为本机模拟，清单只记录经办人勾选的材料，不判断附件真伪。请用虚构或脱敏资料体验。
- 企业制度可选用自有模型辅助研读。发送前预览目标服务和摘录，模型无权启用规则或代替人验收。[模型接入说明](docs/model.md)
- 想接入自己开发的 Agent，可看 [Python 开发指南](docs/guide.md)、[Agent 接口](docs/connect.md)、[可选 Temporal 工作流](docs/studio-temporal.md) 和 [22 次回执对照实测](docs/field-test.md)。

## 继续阅读

[老板手记 · 四篇在线阅读](docs/stories/README.md)　·　[协作架构分册](docs/depth/living-flow.pdf)　·　[企业架构深度版](docs/depth/enterprise-architecture.pdf)　·　[第三方组件](THIRD_PARTY.md)

## 下载联合工作台 0.4.2

两个社区仓库的同名压缩包内容一致。任选其一，解压到新的可写目录，保留旧版和原数据。Windows x64 缺少运行环境时按提示选择 1，导入 Word 和文字型 PDF 选 2。核对来源后输入 `DOWNLOAD`，完成后再双击启动。[Windows 说明](docs/windows-local.md)

**[下载 Windows 轻量版](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.4.2/Jiuliu-Studio-0.4.2-windows-light.zip)**　·　**[下载开发包](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/download/v0.4.2/Jiuliu-Studio-0.4.2-developer.zip)**

Copyright 2026 玖陆智能科技（内蒙古）有限公司　·　[版权声明](NOTICE)　·　[Apache-2.0](LICENSE)
