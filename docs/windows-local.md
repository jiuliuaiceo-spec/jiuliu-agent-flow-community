# Windows 轻量版如何在本机准备运行环境

使用 0.4.0 对应的 Windows 轻量版或开发包。完整解压后进入 `JiuliuStudio` 目录。轻量版已包含知识库、协作引擎、启动器和可选准备工具。两个 Python 安装包位于 `packages`，直接使用启动器时无需手动安装。Python 解释器及文字型 PDF、DOCX 解析组件由你决定是否另行获取。准备工具仅面向 Windows x64，使用 Windows PowerShell 5.1。无需管理员权限，不改系统 Python、PATH、注册表或脚本执行策略。

## 从双击启动开始

双击 `Start.cmd`。程序会优先查找本目录中已准备好的运行环境，再查找本机 Python。缺少合适版本时会显示准备菜单。启动前检查 SQLite FTS5、工作台核心文件和本地数据目录的可写性。想单独检查时可以在该目录的终端执行 `.\Start.cmd --check`，不会打开浏览器或下载文件。

## 选择一种方式

- **已有合适的 Python**。如果电脑已装有 Python 3.11 或更高版本，并支持 SQLite FTS5，可以先直接双击 `Start.cmd`。读取文字型 PDF、DOCX 还需对应解析组件。
- **希望把运行环境放在工作台目录**。按下面的步骤选择 1 或 2。你可以保留现有的系统 Python。
- **之前只准备了运行环境，现在想读取文字型 PDF、DOCX**。再次打开准备工具，选择 3。工具会核对本版解释器的关键文件，不会替换已有的 `runtime`。

## 首次使用

1. 核对发布方提供的压缩包摘要，把整个轻量包解压至可写的本地短路径，例如 `D:\应用\玖陆工作台`。保留 `Start.cmd`、`launch.py`、`app`、`Prepare-Windows.cmd` 与 `Prepare-Windows.ps1` 的同级结构。不要从压缩文件预览窗口中直接双击。
2. 若准备菜单已经打开，请直接进入第 3 步。也可以关闭使用这一目录的工作台，双击 `Prepare-Windows.cmd`。若单位策略限制脚本，请按本单位流程申请核准，或使用已经获准的 Python 环境。工具不会绕过执行策略。
3. 选择下表中的范围。工具会先显示写入目录，以及每个文件的完整下载地址、许可链接和 SHA-256。请根据自己的使用场景查阅许可。未确认时直接回车退出，此时不会联网。
4. 仅在你同意本次下载和本地解压时输入大写 `DOWNLOAD`。这项操作需要直连清单中的 HTTPS 站点。工具不读取账号密码，不调用 pip，不跟随重定向。若网络要求代理或另行认证，请联系单位软件管理人员。
5. 看到“本地准备完成”后关闭准备窗口，自行双击 `Start.cmd`。准备工具不会自动执行下载的解释器或启动工作台。

| 选项 | 下载和放置内容 | 适用情况 |
| --- | --- | --- |
| 1 | Python 3.14.11 嵌入版，约 12.7 MB，写入 `runtime` | 首次使用基础功能 |
| 2 | Python 和四个解析组件，合计约 17.6 MB，写入 `runtime` 与 `office` | 首次使用并需要文字型 PDF、DOCX |
| 3 | 仅下载四个解析组件，约 4.9 MB，写入 `office` | 已用选项 1 准备本版运行环境 |

启动器优先使用同一目录的 `runtime\python.exe`。本地解析目录由启动器在 Windows Python 3.14 进程中加入搜索路径。工作台的本地演示不需要模型账号。模型服务和 Temporal 等可选功能各有独立的接入要求。

## 文件来源与许可

运行环境只从 `www.python.org` 获取，解析组件只从 PyPI 的 `files.pythonhosted.org` 获取。版本、文件长度与 SHA-256 均固定在准备脚本中。下面列出各组件的许可入口，具体版本随包提供的许可和附加声明一并保留。

| 组件 | 版本 | 许可入口 | 本地声明 |
| --- | --- | --- | --- |
| Python Windows embeddable AMD64 | 3.14.11 | [Python 许可](https://docs.python.org/3.14/license.html) | `runtime\LICENSE.txt` |
| lxml | 6.2.1 | [lxml 许可说明](https://lxml.de/intro.html#license) | `office\lxml-6.2.1.dist-info\licenses` |
| pypdf | 7.4.2 | [pypdf 许可](https://github.com/py-pdf/pypdf/blob/main/LICENSE) | `office\pypdf-7.4.2.dist-info\licenses` |
| python-docx | 1.2.0 | [python-docx 许可](https://github.com/python-openxml/python-docx/blob/master/LICENSE) | `office\python_docx-1.2.0.dist-info\licenses` |
| typing_extensions | 4.16.0 | [typing_extensions 许可](https://github.com/python/typing_extensions/blob/main/LICENSE) | `office\typing_extensions-4.16.0.dist-info\licenses` |

## 遇到中断或已有目录

下载的文件先在内存中验证长度和 SHA-256，全部匹配后才解压到本次私有的临时目录。工具校验布局后将完整目录逐个放到目标位置。目标已存在时不会合并或覆盖。选项 2 的两个目录分两步放置。

| 当前情况 | 处理方式 |
| --- | --- |
| 工作台文件校验失败 | 先保留原 data。核对下载的压缩包 SHA-256 后，在空目录完整解压。请勿单独替换 app、packages 或校验清单。 |
| 下载、地址或摘要校验失败 | 不要手工修改哈希或替换文件。核对轻量包来源与网络条件后，再用原工具准备。 |
| 中断后未出现 `runtime` 或 `office` | 重新运行工具。上次异常退出遗留的 `.jl-prep-` 目录不会被当作已准备的组件使用。 |
| 已有完整 `runtime`，没有 `office` | 需要解析组件时选择 3。 |
| `runtime` 校验不符、`office` 已存在或怀疑旧版混用 | 保留原目录与工作数据，另选一个新的短路径重新解压并准备。不要把多个版本覆盖解压到一起。 |
| 目录权限不足、路径过长或系统禁止脚本 | 选用获准的本地短路径，按单位软件运行规定处理。 |

准备器只负责本地组件，无法修复业务数据或替你判断第三方使用条件。再次分享软件时，请使用原始轻量包，避免把自己的工作数据和已下载的组件一并打包。
