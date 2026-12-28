![LIVING FLOW · 玖陆AI · 企业神经系统](docs/header.svg)

# LIVING FLOW · 玖陆AI 企业神经系统

LIVING OS · 企业生命系统　/　多 Agent 协作引擎社区版

`jiuliu-agent-flow` · 0.1.0 · Python 3.11+ · SQLite · [Apache-2.0](LICENSE)

写稿 Agent 交了初稿，编辑退回修改，第二版已经接单，第一版的“已完成”却迟到了。你会让任务变成已完成吗？

LIVING FLOW 把派单、收件、提问、退回、交付和确认记在同一任务号下。编辑在自己的应用里给出反馈，应用将回执写入本地数据库。写稿 Agent 的程序重开后，仍能查到**要改哪一版、谁在等答复、哪一步已经完成**，从原任务继续。

社区版把协作规则封装成 Python 库和命令行工具，可由同一台机器上的多个受信程序调用。界面、模型调用和消息传输由接入方提供。

[下载 v0.1.0](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.1.0) · [使用手册](docs/guide.md) · [22 次回执对比实测](docs/field-test.md) · [Python 示例](examples/two_agents.py)

## 先看一次退回和重提

从 [GitHub Release](https://github.com/jiuliuaiceo-spec/jiuliu-agent-flow-community/releases/tag/v0.1.0) 下载 wheel 和同版本源码，解压源码。以下命令从含有 `examples/` 的源码根目录执行，假定已激活 Python 虚拟环境，并把 wheel 放在当前目录。运行时仅依赖 Python 标准库，无需模型账号或后台服务。

```sh
python -m pip install --no-index --no-deps ./jiuliu_agent_flow-0.1.0-py3-none-any.whl
python -m jiuliu_agent_flow --version
python -I -B examples/two_agents.py
```

示例使用临时数据库。撰写者初稿被退回，复核者暂停。程序关闭连接后重新打开，重放同一条回执，再沿用原任务号补交第二版。

```text
Saved: returned
Duplicate changed state: False
Both delivered: awaiting_feedback
example01 done writer revision 2
```

`False` 表示这条回执已写过。`awaiting_feedback` 表示双方都已交付，仍待确认。只有每个参与者都收到 `feedback`，这项任务才结束。

## 一张状态表够用吗？

把同样的 22 次回执提交给三种规则。三种方案都写入本地 SQLite，第一次进程退出后，都能恢复第二版已接单的进度。差别出现在随后三次异常输入。

| 输入 | 只保留最后回执 | 再加版本校验 | LIVING FLOW |
| --- | --- | --- | --- |
| 第二版接单后，原派发事件再次送达 | 覆盖为已派发 | 覆盖为已派发 | 识别重复，保留已接单 |
| 第一版交付迟到，使用新事件号 | 覆盖为第一版已交付 | 拒绝旧版 | 拒绝旧版 |
| 当前版还有问题未答，却收到交付 | 写入已交付 | 写入已交付 | 拒绝交付，保留待答问题 |

```sh
python -I -B examples/compare_receipts.py
```

最后一行应为 `attempts=22 stored=19 status=done`。一条重复、两条被拒绝，另外 19 条组成有效历史。两张对照表都由示例脚本实现。[实测文章](docs/field-test.md)列出了规则、完整过程和适用边界。

## 接入自己的程序

```python
from jiuliu_agent_flow import Flow

with Flow("notes.sqlite") as flow:
    flow.create("article-42", ["writer", "editor"], task_ref="brief-42")
    for kind in ("dispatched", "received", "accepted"):
        flow.record("article-42", f"writer-{kind}", "writer", kind, revision=1)
    print(flow.get("article-42")["nodes"]["writer"]["status"])  # accepted
```

另一个进程可以使用同一数据库路径查看进度和已入账事件。

```sh
python -m jiuliu_agent_flow --db notes.sqlite show article-42
python -m jiuliu_agent_flow --db notes.sqlite history article-42
```

- **回执可重试。** 同一任务中，事件号和内容相同的重试返回 `False`。同号改内容会报 `event_conflict`。
- **参与者独立推进。** 撰写者重提后升到第二版，复核者可以继续第一版。提问、答复、暂停、恢复和退回都有明确条件。
- **进度可回查。** `get()` 读取当前状态，`history()` 查看已写入事件。程序重开后根据本地记录恢复。失败和成功分别结算。

## 什么时候适合用

适合单机脚本、多人审核原型、桌面工具，或多个受信进程共同跟踪短任务。单任务支持 1–32 个节点，最多 2048 条事件，部分操作会为收尾预留空间。

社区版不调用模型、不发送任务、不判断内容质量。节点名由调用方声明。身份认证、跨主机通信、访问控制和外部操作的去重由接入方负责。数据库保存明文引用，请勿写入密钥或敏感正文。

[完整命令、状态转换、错误排查和测试](docs/guide.md) · [许可全文](LICENSE) · [版权声明](NOTICE)

## 项目信息

[快速使用与接口](docs/guide.md) · [实测与对比](docs/field-test.md) · [第三方组件说明](THIRD_PARTY.md) · [版本记录](CHANGELOG.md)

Copyright 2026 玖陆智能科技（内蒙古）有限公司
