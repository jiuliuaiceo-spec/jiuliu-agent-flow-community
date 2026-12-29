# 运行组件与第三方许可

LIVING FLOW 0.4.2 的协作库使用 Python 标准库和 `sqlite3`。本项目的代码许可见 [Apache-2.0](LICENSE)，版权声明见 [NOTICE](NOTICE)。第三方软件和使用者的数据保留各自适用的授权条件。

## 联合工作台

- 两种联合包均含 `jiuliu-agent-flow` 和 `jiuliu-knowledge` 的同版本程序与 wheel。工作台同时使用两者。基础协作库可单独安装。
- 解释器和数据库由使用者的运行环境提供。参见 [Python 许可](https://docs.python.org/3/license.html)和 [SQLite 版权说明](https://www.sqlite.org/copyright.html)。
- Windows 轻量包提供可选准备工具。用户确认后才从官方来源获取 Python 嵌入版及按需选取的 lxml、pypdf、python-docx、typing_extensions。下载的组件保留各自声明。[版本、下载来源和许可入口](docs/windows-local.md)
- 工作台不附带模型权重或第三方推理账号。自选模型服务的数据处理和使用许可由服务提供方规定。[发送范围](docs/model.md)

## 构建与可选部署

- 源码构建使用 [uv_build](https://github.com/astral-sh/uv)。运行本地示例无需安装该构建工具。
- 使用 `[temporal]` 选项时，包管理器另行获取 [Temporal Python SDK](https://github.com/temporalio/sdk-python)（`temporalio>=1.38,<2`）及其依赖。测试使用的 SDK 1.38.0 标明 MIT 许可。项目提供适配代码，未将上游 SDK、[服务端](https://github.com/temporalio/temporal)或 [CLI](https://github.com/temporalio/cli) 打入 wheel。
- Docker 部署需要自行准备容器运行环境和镜像。请依照实际使用的组件版本核对许可及第三方声明。[部署说明](deploy/README.md)

## 生命系统星球首页

星球首页沿用玖陆 LIVING OS 的光丝球、星空贴图及光带，使用浏览器内置的 Canvas 和 SVG 绘制。社区版适配了拖动旋转、原位展开与收起、动效开关。效果所需的脚本与贴图随包提供，不加载外部图形库或远程素材。 文档动图录自本地工作台，使用虚构企业和演示角色。
