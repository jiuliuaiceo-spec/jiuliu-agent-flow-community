# 在本地联合工作台启用 Temporal

默认执行 `jiuliu-studio` 使用 SQLite 记录任务。若想演示“员工已提交材料，关闭应用后，其他岗位如何沿原单继续”，可以显式传入 `--temporal-cli`。工作台会在本机启动独立的 Temporal 开发服务和一个 Worker，复用[协作工作流](connect.md)。无需另开服务或 Worker。

## 准备两个包和本机 CLI

使用 Python 3.11 或更高版本，在同一虚拟环境内安装同版本的知识库和带 `temporal` 选项的协作包。从[项目首页](../README.md)下载任一联合包并解压，在 `JiuliuStudio/packages/` 目录打开终端。以下安装命令使用该目录里的两个 wheel。安装可选依赖需要可用的软件包源，离线环境可添加 `--no-index --find-links ./wheelhouse` 并提前备齐依赖。

```sh
python -m pip install ./jiuliu_knowledge-0.2.0-py3-none-any.whl "./jiuliu_agent_flow-0.2.0-py3-none-any.whl[temporal]"
```

另行准备可信的 [Temporal CLI](https://github.com/temporalio/cli/releases) 可执行文件。本例使用 CLI 1.11.0 和 Python SDK 1.38.0。启动时指定可执行文件路径，工作台不会代为下载。使用全新的本地目录，避免与其他工作台实例混用。

### Windows PowerShell

```powershell
jiuliu-studio --data .\studio-temporal-data --temporal-cli (Get-Command temporal.exe).Source
```

若 CLI 未加入 PATH，可把 `(Get-Command temporal.exe).Source` 替换为带引号的完整文件路径。

### macOS 或 Linux

```sh
jiuliu-studio --data ./studio-temporal-data --temporal-cli "$(command -v temporal)"
```

此模式请使用刚安装的虚拟环境。也可把 `jiuliu-studio` 换成 `python -m jiuliu_agent_flow.studio`。添加 `--no-browser` 可手动打开终端显示的本机网页。`--port` 设置的是工作台网页端口。Temporal 服务始终使用独立的随机回环端口，并禁用其自带的 Web UI。

## 亲手试一次续办

1. 在网页中创建一个模拟任务，勾选模板列出的所有材料，提交员工环节。记下任务号。
2. 在终端按 Ctrl+C，等程序退出。保留整个数据目录。
3. 重新执行同一条启动命令。按原任务号打开记录，检查已提交的材料和下一步。
4. 完成依据查找和复核，确认材料齐全、引用仍有效，再确认交付。示例的一轮完整流程会留下 21 条任务回执。

## 数据、停机和异常

- `temporal.db` 保存 Temporal 开发服务数据。`work.sqlite` 与 `knowledge.sqlite` 分别保存工作台信息及知识材料。工作台的任务状态来自 Temporal，保留操作系统的本地文件访问权限。只使用模拟资料。
- 同一目录只允许一个 Temporal 实例。启动时会独占锁定 `temporal.lock`，退出时释放。锁文件本身可以保留。遇到目录占用时先关闭该目录对应的实例。切回默认模式时另选数据目录，两个模式不会自动迁移数据。
- 工作台仅连接自己启动的回环服务。正常退出时先停止 Worker，再结束子进程。出现启动失败时检查可执行文件、CLI 版本、目录写权限及是否被占用。升级 CLI 若改变启动信息格式，工作台可能拒绝连接。
- 操作超时时，先沿原任务号查询，核对已记录的回执和当前阶段。过期历史受 Temporal 服务保留策略影响。演示覆盖正常关闭与重开，未验证断电、跨主机容灾或生产部署。

## 只运行工作台集成测试

在同版本协作源码根目录运行[单项测试](../tests/test_studio_temporal.py)。需要前述两个包、Python SDK 和 CLI。未设置环境变量时该测试跳过。测试会启动自己的临时服务，在一次员工提交后重开，检查同一运行号、历史记录、最终确认和目录互斥。

```powershell
$env:FLOW_TEST_TEMPORAL_CLI = (Get-Command temporal.exe).Source
python -m unittest discover -s tests -p test_studio_temporal.py -v
```

```sh
FLOW_TEST_TEMPORAL_CLI="$(command -v temporal)" python -m unittest discover -s tests -p test_studio_temporal.py -v
```

## 历史保留

开发服务对已关闭的工作流有保留期限。若查询明确返回任务已不存在，工作台保留本地索引并显示不可用数量，仍可打开其他任务。不要用新任务冒充旧回执。演练结束先正常停机并备份整个数据目录。新的独立演练请用另一个空目录。
