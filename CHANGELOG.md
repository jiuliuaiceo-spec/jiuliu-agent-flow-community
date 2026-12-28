# LIVING FLOW 发布记录

## 0.2.0

### 本地联合工作台

- 同一套工作台包含知识库与协作引擎。可以切换模拟岗位，体验提交材料、查证依据、按项核验、退回补齐及人工验收。上轮记录随原任务保留。
- 默认离线。支持自配兼容 Chat Completions 的服务，按次预览和确认发送摘录。模型回答只供参考。[模型接入](docs/model.md)
- 提供 Windows 轻量版和开发包。两个包都含同版本的 Python 安装包。Windows 可按需准备运行环境及 PDF、DOCX 解析组件。[Windows 准备说明](docs/windows-local.md)

### 协作开发接口

- 新增 `Agent` 和 `TaskContext`。应用可绑定节点、执行同步函数，按原操作号读取已成功的结果。中断后应先核对外部操作结果。[接入手册](docs/connect.md)
- 新增可选的 Temporal 客户端、工作流与 Worker 入口。支持按原号续办、回执去重、旧版拒收及查询。可在联合工作台启用[独立本机开发服务](docs/studio-temporal.md)。
- 保留 0.1.0 的 `Flow` 接口、命令行及示例。升级前请备份演练数据。默认 SQLite 与 Temporal 使用独立目录，数据不会自动迁移。

## 0.1.0

首次提供本地协作库、命令行、双角色示例和回执对比实验。支持提问、退回、重提、交付与最终确认，重开本地数据库后可恢复任务进度。

[安装说明](docs/guide.md) · [对比实验](docs/field-test.md) · [组件说明](THIRD_PARTY.md)
