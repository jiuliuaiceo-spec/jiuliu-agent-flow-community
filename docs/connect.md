# 把两个 Agent 接到 LIVING FLOW

适用于 0.4.1。按[安装手册](guide.md)将联合包 `JiuliuStudio/packages/` 中的 wheel 放到同版本协作源码根目录，安装协作包并在该目录运行示例。SQLite 账本与 Temporal 工作流的数据不会自动互通。

| 你的目标 | 入口 | 需要什么 |
| --- | --- | --- |
| 同一台电脑上，让两个 Python 函数处理同一任务 | `Agent` + `Flow` | 标准库和本地 SQLite |
| 让应用向持久工作流提交进度，替换 Worker 后继续 | `TemporalFlow` + `make_worker` | Python SDK、Temporal 服务和一个持续运行的 Worker |
| 看模拟企业的网页演示 | `jiuliu-studio` | 同版本 `jiuliu-knowledge` 和 `jiuliu-agent-flow`。网页默认使用本地 SQLite，另可[显式启用 Temporal](studio-temporal.md) |

## 1. 让两个程序实际处理材料

```sh
python docs/agent_sdk.py
```

预期输出为 `press-demo-001 awaiting_feedback NEWS: SPRING RELEASE`。第一个函数从示例材料生成初稿，第二个函数读取初稿并改为大写。任务停在“等待确认”，便于由使用者决定是否接受交付。示例通过字典交换材料，退出即清空，账本只保留引用。[查看完整代码](agent_sdk.py)

```python
from jiuliu_agent_flow import Agent, Flow

with Flow("press.sqlite") as flow:
    flow.create("press-001", ["writer"], task_ref="brief-A")
    writer = Agent(flow, "writer")
    writer.record("press-001", "dispatch-01", "dispatched", revision=1)
    result = writer.run("press-001", "draft-001", lambda ctx: "draft-A", revision=1)
    print(result, writer.state("press-001")["status"])  # draft-A done
```

### 把函数换成自己的处理程序

- `Agent(flow, node)` 固定写入的节点名。`state(job_id)` 返回该节点的进度字典。`record(job_id, event_id, kind, *, revision, ref=None, reply_to=None)` 与 [Flow 接口](guide.md)使用同样的回执规则。
- `run(job_id, operation_id, handler, *, revision)` 要求节点已派发。它依次写入 `received`、`accepted`、`working`，随后在调用进程中执行同步函数 `handler(ctx)`。函数返回有效引用后写入 `done`。处理代码由你提供，运行权限与调用进程相同。
- `ctx` 包含只读字段 `job_id`、`node`、`task_ref`、`revision` 和 `operation_id`。操作号与任务号同样要求 8–96 个英文字母、数字、下划线或连字符。引用只能包含 1–128 个英文字母、数字及 `_.:-`。业务正文、用户权限和访问凭据请留在业务系统中。
- 同一任务、节点、版号、操作号的成功重试返回原引用，不再次执行处理函数。外部写入也应使用这些字段组成的幂等键。换了程序或材料，不应复用旧操作号来索取新的结果。
- 函数抛出异常或返回无效引用时，SDK 尝试写入 `blocked` 并抛回异常。中断后同号重试若没有成功记录，返回 `operation_needs_review`。先查 `history()`、节点状态和外部操作结果。若已落地，按状态补记 `resumed`、`done` 等必要回执。若尚未执行，核实原调用已停止后，由应用明确接续。SDK 不会把外部操作与本地记录合并成一个事务。
- 需要等待人工答复、异步任务或跨进程消息时，直接调用 `record`，按需提交 `question` 和带 `reply_to` 的 `answer`。`run` 适合一段可同步返回结果的处理过程。

## 2. 用 Temporal 保存工作流

这条路径单独启动。下面以本机新建的开发服务为例。请在隔离目录使用空闲端口，开发服务只监听回环地址。示例使用默认命名空间 `default` 和任务队列 `jiuliu-flow-v1`。端口已占用时，更换三个终端中对应的端口，避免连接其他服务。

### 准备依赖

先安装 [Temporal CLI](https://github.com/temporalio/cli/releases)，确认 `temporal --version` 可用。在虚拟环境中安装带 `temporal` 选项的本地 wheel。此步骤需要能获取 Python 依赖，离线可用 `--no-index --find-links ./wheelhouse` 指向已准备的完整依赖目录。

```sh
python -m pip install "./jiuliu_agent_flow-0.4.1-py3-none-any.whl[temporal]"
```

### 启动服务、Worker 和客户端

终端一，启动本机开发服务。使用独立文件保留历史。请勿把该文件用于其他服务或放在同步盘。

```sh
temporal server start-dev --ip 127.0.0.1 --port 7233 --headless --db-filename ./temporal-demo.db
```

终端二，启动 Worker。它从任务队列获取工作流任务，应用状态规则并回答查询。也可运行 `python -m jiuliu_agent_flow.temporal`。

```sh
jiuliu-flow-worker --address 127.0.0.1:7233 --namespace default --task-queue jiuliu-flow-v1
```

终端三，运行[异步示例](temporal_client.py)。

```sh
python docs/temporal_client.py --port 7233
```

预期输出为 `press-demo-002 done 7`。七条事件涵盖派发、收件、接单、提问、答复、交付和确认。重跑同一命令仍得到七条。完成后先在终端二、再在终端一按 Ctrl+C。要继续查询历史，保留数据文件，用相同路径和队列重新启动服务与 Worker。

### 接入现有应用

```python
from temporalio.client import Client
from jiuliu_agent_flow.temporal import TemporalFlow

async def dispatch():
    client = await Client.connect("127.0.0.1:7233", namespace="default")
    flow = TemporalFlow(client, task_queue="jiuliu-flow-v1")
    await flow.create("article-002", ["editor", "writer"], task_ref="brief-B")
    await flow.record("article-002", "dispatch-editor", "editor", "dispatched", revision=1)
    return await flow.get("article-002"), await flow.history("article-002")
```

- `create` 用原任务号作为 Workflow ID。已存在的同号任务要求目标列表、顺序和材料引用一致。`True` 表示启动请求被服务接受，Worker 和业务节点还需各自接单。
- `record` 使用 Workflow Update，确认后返回 `True`。同号同内容重复提交返回 `False`。同号不同内容报 `event_conflict`。过期回执报 `revision_conflict`。退回和重提沿用原任务号，只有相应节点版号递增。
- `get` 与 `history` 使用 Query，分别读取当前进度和已入账事件。Worker 可用时，已关闭任务在服务保留期内仍可查询。最后一个节点的 `feedback` 关闭工作流。超过保留期后，请由应用维护长期任务标识和档案。
- 网络中断时，原任务号、事件号和事件内容都要保留。先回查，再用相同参数重试。应用需要自行设置请求期限和重试策略。Worker 不在线时，更新和查询可能等待或失败。服务未持久化或历史已不可用时，本适配器不能重建丢失的记录。
- `make_worker(client, task_queue=...)` 接受应用创建的 Temporal 客户端。团队环境应使用独立命名空间、受控网络和按部署要求配置的客户端。内置命令面向本地开发。节点名不能证明调用人身份。跨机部署、访问策略、业务消息、模型、自动催办和外部副作用仍由接入方负责。
- 工作流只执行确定性的状态更新。`Agent.run` 仅用于本地 `Flow`。不要在 Temporal 工作流中直接执行它或调用外部系统。远程业务处理由自己的程序或 Activity 完成，再用 `TemporalFlow.record` 报告进度。每单最多 2,048 个有效事件，另受服务的历史、载荷与保留期限限制。

## 3. 验证 Worker 和服务重启

在已安装可选依赖的环境中，指定本地 CLI 文件的完整路径，运行隔离测试。测试只使用临时目录和随机回环端口，自行启停开发服务，无需连接任何已有服务。没有设置变量时，普通单元测试跳过这两项。

```powershell
$env:FLOW_TEST_TEMPORAL_CLI = (Get-Command temporal).Source
python -m unittest discover -s tests -p test_temporal.py -v
```

```sh
FLOW_TEST_TEMPORAL_CLI="$(command -v temporal)" python -m unittest discover -s tests -p test_temporal.py -v
```

[测试源文件](../tests/test_temporal.py)检查两种中断。第一项在等待答复时替换 Worker，核对相同运行号和待答问题，再走退回、重提与确认。第二项关闭开发服务，使用同一磁盘文件重新启动，核对原运行号并追加回执，最后另起客户端进程核对七条事件。样例结果只覆盖本机正常停启，未验证集群故障转移、断电恢复或生产吞吐。
