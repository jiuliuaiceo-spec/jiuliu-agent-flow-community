# LIVING FLOW · 玖陆AI · 企业神经系统

[查看原位操作动图和分步截图](quickstart.md)　·　**怎么收起**　点右上角的 ×、底部小星球或按 Esc。查看原文或放大图谱时，先按 Esc 退出这一层。

**多 Agent 协作引擎社区版使用手册**　隶属 LIVING OS · 企业生命系统

[项目首页](../README.md) · [回执对比实测](field-test.md) · [双角色示例](../examples/two_agents.py)

适用于 LIVING FLOW 0.4.2，安装包名为 `jiuliu-agent-flow`。你可以从命令行操作，也可以把 Python 接口嵌进自己的程序。本章的本地模式要求不同进程指向同一台机器上的同一个数据库文件。另见 [Agent SDK、Temporal 服务与 Worker 接入](connect.md)。

先从 [10 分钟无代码操作指南](quickstart.md) 建立自己的企业。从 GitHub 下载联合包，在工作台预览每篇资料、指定两位 Agent 的职责与可用制度，再逐项确认金额条件和岗位。模拟身份只能用于本机演练。

![工作台中的企业流程和岗位](screenshots/v042/hub.png)

## 另一种体验方式 · 车队演练

在“协作工作台”开始续保演练。第一轮保留缺项，看查证 Agent 找到的制度、核验 Agent 指出的缺件和右侧引用。由老板退回，员工在同一任务号补齐上期保单，再查证和核验一次。老板确认后，到“任务记录”核对两轮回执。

页面上每一步的说明对应本单进度。默认演练由本机规则执行，接入模型后需要另行确认发送，模型建议不会改变审批结果。示例角色用于同机演练，不提供企业账号隔离。

[企业架构深度版 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.4.2/docs/depth/enterprise-architecture.pdf)　·　[企业记忆系统 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.4.2/docs/depth/living-knowledge.pdf)　·　[企业神经系统 PDF](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/raw/refs/tags/v0.4.2/docs/depth/living-flow.pdf)

## 1. 安装

**只想试用工作台**，按[项目首页](../README.md)下载并完整解压任一联合包，使用包内启动器即可。两个包都包含协作引擎和知识库，wheel 位于 `JiuliuStudio/packages/`，无需单独下载。

**开发者运行下文示例**，准备 Python 3.11 或更新版本，确认自带 `sqlite3`。另取[协作仓 0.4.2 源码](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/archive/refs/tags/v0.4.2.zip)，解压并进入包含 `examples`、`docs` 和 `tests` 的源码根目录。将联合包中 `JiuliuStudio/packages/` 下两个后缀为 `.whl` 的文件复制到此目录。下文所有安装和测试命令均从此处运行。

Windows PowerShell 可以这样创建并激活虚拟环境。

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Linux 或 macOS 使用以下命令。

```sh
python3 -m venv .venv
. .venv/bin/activate
```

不能激活环境时，可将文中的 `python` 换成 `.\.venv\Scripts\python.exe` 或 `.venv/bin/python`。本章所示基础安装和本地示例都不调用外部服务。

```sh
python -m pip install --no-index --no-deps ./jiuliu_agent_flow-0.4.2-py3-none-any.whl
python -m jiuliu_agent_flow --version
python -I -B examples/two_agents.py
python -I -B examples/compare_receipts.py
```

预期版本号为 `0.4.2`。两个示例分别以 `example01 done writer revision 2` 和 `attempts=22 stored=19 status=done` 结束。示例使用临时数据库，前者在同一进程中重开连接，后者会启动两个顺序运行的子进程。安装包也提供 `jiuliu-agent-flow` 命令，与 `python -m jiuliu_agent_flow` 等效。

### 打开模拟企业工作台

工作台还需要 `jiuliu_knowledge-0.4.2-py3-none-any.whl`。在上述同一虚拟环境中执行以下命令。

```sh
python -m pip install --no-index --no-deps ./jiuliu_knowledge-0.4.2-py3-none-any.whl
python -m jiuliu_agent_flow.studio
```

也可执行 `jiuliu-studio`。按终端中的本机地址访问，Ctrl+C 停止。默认数据目录是当前工作目录下的 `studio-data`。不要把真实业务数据放入模拟环境。安装 `temporal` 可选依赖后，工作台仍默认使用本地 SQLite。通过包内 `Start.cmd` 或 `Start.command` 启动时，数据目录默认为 `JiuliuStudio/data`。两种方式使用不同目录，下文的命令行示例也使用自己的文件。

## 2. 从命令行完成一项任务

以下命令创建本地文件 `lesson.sqlite`。首次练习请使用空目录或新的文件名。多终端操作时，请指定同一绝对路径。每条命令都在独立进程中执行。

**建立任务并接单。** `brief-01` 指向由调用方保管的任务材料。程序不会发送材料、执行模型或自动开始工作。

```sh
python -m jiuliu_agent_flow --db lesson.sqlite create lesson-01 writer --task-ref brief-01
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 send-001 writer dispatched --revision 1
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 recv-001 writer received --revision 1
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 take-001 writer accepted --revision 1
```

**重试和提问。** 第一条命令故意重复最后一张回执，应返回 `"recorded": false`。待答问题出现后，任务状态显示 `waiting_answer`，写稿人的节点状态仍为 `accepted`。

```sh
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 take-001 writer accepted --revision 1
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 ask-0001 writer question --revision 1 --ref confirm-date
python -m jiuliu_agent_flow --db lesson.sqlite show lesson-01
```

**验证一次预期失败。** 以下命令应返回 `{"error": "pending_questions"}`，退出码为 1，不会新增事件。请单独运行这条命令。

```sh
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 early-01 writer done --revision 1 --ref draft-01
```

**答复、交付、确认。** `--reply-to` 指向同一节点原问题的事件号。交付后先查看整体状态，应为 `awaiting_feedback`。确认后再查看，预期为 `done`、`terminal=true`、`event_count=7`。

```sh
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 ans-0001 writer answer --revision 1 --reply-to ask-0001 --ref next-week
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 draft-01 writer done --revision 1 --ref draft-01
python -m jiuliu_agent_flow --db lesson.sqlite show lesson-01
python -m jiuliu_agent_flow --db lesson.sqlite record lesson-01 feed-001 writer feedback --revision 1
python -m jiuliu_agent_flow --db lesson.sqlite show lesson-01
python -m jiuliu_agent_flow --db lesson.sqlite history lesson-01
```

`history` 返回按提交顺序排列的有效事件列表，不含创建任务、重复回执和未入账的尝试。CLI 结果以 JSON 写到标准输出，业务错误写到标准错误。`--version` 只打印版本号。

## 3. 从 Python 接入

准备一个新的本地数据库。以下示例演示如何只给一个角色升版。

```python
from jiuliu_agent_flow import Flow, FlowError

job = "revision-01"
with Flow("lesson-revision.sqlite") as flow:
    flow.create(job, ["writer", "editor"], task_ref="brief-02")
    for event_id, kind in [
        ("dispatch1", "dispatched"),
        ("received1", "received"),
        ("accepted1", "accepted"),
        ("delivery1", "done"),
        ("returned1", "returned"),
        ("revision2", "resubmitted"),
    ]:
        flow.record(job, event_id, "writer", kind, revision=1)
    nodes = flow.get(job)["nodes"]
    print(nodes["writer"]["revision"], nodes["editor"]["revision"])  # 2 1
    try:
        flow.record(job, "late-001", "writer", "done", revision=1)
    except FlowError as exc:
        if exc.code != "revision_conflict":
            raise
        print(exc.code)
```

版本号属于节点。`resubmitted` 提交时带退回前的版号，成功后该节点的版号加一，回到 `ready`。再次派单须使用新事件号和新版号。任务号、其他节点的版本和已经入账的历史保持不变。关于重提后的完整流程，请看 [two_agents.py](../examples/two_agents.py)。

| 接口 | 语义 |
| --- | --- |
| `Flow(path)` | 打开或创建 SQLite 文件。推荐 `with` 管理，每线程或进程各开一个实例。 |
| `create(job_id, targets, *, task_ref)` | 首次创建返回 `True`。同号、相同角色顺序和相同任务引用再次创建返回 `False`，变更任一项会触发 `job_conflict`。 |
| `record(job_id, event_id, node, kind, *, revision, ref=None, reply_to=None)` | 新回执成功提交返回 `True`，相同回执重放返回 `False`。重试应保留事件号、节点、事件类型、版号、引用及答复对象。 |
| `get(job_id)` | 整体状态、节点状态、待答问题、事件数量、任务引用、提醒时间及是否终结。 |
| `history(job_id)` | 按提交顺序读取已入账事件。每条包含事件号、节点、事件类型、版本和时间，也可能有引用和答复对象。 |
| `close()` | 不使用上下文管理器时显式关闭连接。 |

## 4. 事件规则速查

| 事件 | 适用条件与结果 |
| --- | --- |
| `dispatched → received → accepted` | 从 `ready` 出发，依次表示派发、收件、接单。三个阶段不可省略。 |
| `working` | 已接单的节点进入工作中。允许从 `accepted` 直接交付。 |
| `question / answer` | 收件、接单、工作中、暂停、已交付或失败时可以发问和答复。用 `reply_to` 指向同一节点未答问题的事件号。每个节点同时最多 16 个待答问题。 |
| `blocked / resumed` | 从已派发、收件、接单或工作中暂停，恢复时回到暂停前状态。 |
| `done / failed` | 从接单或工作中交付成功。失败也可从已派发或已收件报告。仍有问题未答时两者都被拒绝。 |
| `reviewed` | 节点交付成功后可记录一次复核，必须指定 `ref`。该事件本身不判断交付质量，也不自动确认。 |
| `returned / resubmitted` | 成功或失败的交付均可在确认前退回。重提后该节点的版本加一，需要重新派发。 |
| `feedback` | 确认某个节点的成功或失败交付。该节点关闭，不再接受新事件。确认前须答完问题。 |
| `reminder` | 节点到期时可以登记提醒。用 `reminder_due` 与 `next_reminder_at` 判断时机，间隔 30 分钟，每个节点最多 24 次。发送通知须由接入程序负责。 |

节点状态和整项任务的状态分开看。所有节点都交付成功或失败，且没有未答问题时，任务进入 `awaiting_feedback`。全部确认后 `terminal` 才为 `true`。有任何一个节点最终失败，整项任务就显示 `failed`。如果业务要求必须先复核再确认，请在接入层校验 `reviewed` 和 `review_ref`。

## 5. 标识、错误和恢复

- 任务号与事件号为 8–96 个 ASCII 字母、数字、下划线或连字符。事件号在同一任务内唯一，跨节点也不能复用。
- 参与者列表含 1–32 个不同名称。名称以 ASCII 字母开头，随后可用 ASCII 字母、数字、下划线或连字符，总长 1–64 个字符。
- `task_ref` 和 `ref` 为 1–128 个字符，可用 ASCII 字母、数字、下划线、点、冒号或连字符。存放无敏感内容的稳定引用，材料正文由调用方管理。
- 每项任务最多 2048 条事件。某些操作会为结案留出余量，可能提前返回 `history_limit`。每次读写都需要重放这项任务的历史，适合短流程。

| 错误或返回值 | 处理建议 |
| --- | --- |
| `False` 或 `recorded: false` | 同样的回执已经入账。查看历史，不再生成新事件号重试。 |
| `event_conflict` | 事件号相同，内容不同。核对最初的参数，判断是否确实是另一件事。 |
| `revision_conflict` | 读取该节点当前版号。不要直接给旧交付换上新版号。 |
| `invalid_transition` | 当前阶段不允许这一步。先看 `nodes` 和 `history`，按实际业务补齐遗漏。 |
| `pending_questions / unknown_question` | 核对当前节点的 `pending_questions`，答复须引用对应的未答事件号。 |
| `node_closed` | 已确认的节点不可再退回。新工作请创建新任务。 |
| `journal_mismatch / storage_error` | 暂停写入，核实磁盘、文件路径、权限和历史完整性，必要时从可用备份恢复。不要手动拼接或删除事件行。 |

写入结果不明时，先用同一数据库的 `history` 回查。确认需要重试时，保持原事件号和全部业务参数不变。程序在同一写事务中校验并记录事件。它只能保证本地账本中的重复事件不会再入账。发邮件、向其他系统提交任务等外部操作仍需业务方处理去重与补偿。

使用支持 SQLite 文件锁的本地磁盘，不要把运行中的库放在同步目录或网络共享上。数据库存储明文任务引用和回执，文件访问者可读写其中的内容，历史校验不能证明调用者身份。只允许受信进程访问，按需要设计文件权限、备份与保留策略。单机程序重开演示不等于断电恢复或跨机高可用验证。

## 6. 运行测试或从源码构建

安装好 wheel 后，在源码根目录执行以下命令。普通测试使用合成数据、临时本地文件和回环端口。未安装配套知识库时，相关工作台测试会跳过。需要本地 Temporal CLI 的测试默认跳过，启用方法见[工作流重启验证](connect.md)及[工作台重启验证](studio-temporal.md)。

```sh
python -I -B -m unittest discover -s tests -p "test_*.py" -v
```

需要自行构建时，使用满足 `pyproject.toml` 要求的 `uv` 工具。已备好构建环境时可执行以下离线命令，产物在 `dist/`。

```sh
uv build --offline --no-config --no-cache
```

项目采用 [Apache License 2.0](../LICENSE)，版权声明见 [NOTICE](../NOTICE)。
