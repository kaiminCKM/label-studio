---
name: storage-provider
description: 当新增或修改云存储连接器（导入/导出 storage provider）时使用；覆盖开源与企业落点、后端模型/序列化/接口、前端配置与验证清单。
---

# 新增 Storage Provider

完整细则与示例见 `.cursor/rules/storage-provider.mdc`，先读 `label_studio/io_storages/README.md`。

## 1. 先定范围

- 与需求方确认目标版本：
  - Open Source：`label_studio/io_storages/`，适用于标准认证、常见文件格式（JSON/JSONL/图片等）、社区功能；
  - Enterprise：`label_studio_enterprise/lse_io_storages/`，适用于 IAM/WIF/跨账号、加密/ACL/审计、复杂格式或企业计费与审查流程。
- 未明确时先向用户确认，不自行假定。
- 查阅目标 provider 官方文档：是否支持预签名 URL、是否支持写入、Python SDK 的读取/写入/列举接口（有 SDK 优先用 SDK）。

## 2. 后端清单

- 参考同目录既有 provider（如 `s3`）复制目录结构，新增 provider 目录与 `README.md`，记录配置步骤与官方文档链接。
- 实现共享 mixin/字段：bucket、prefix、regex_filter、use_blob_urls（预签名开关）、recursive_scan、presign_ttl、凭据字段、endpoint 等；提供 `get_client()`、`validate_connection()`。
- 导入 storage：`iter_objects()`、`get_data()`、`generate_http_url()`、`can_resolve_url()`、`validate_connection()`（含 prefix 检查）。
- 导出 storage：`save_annotation()`、`delete_annotation()`（可选）、`validate_connection()`（只校验凭据与 bucket，不要求 prefix 有文件）。
- 实现 provider 专属 Import/Export 模型与 `ImportStorageLink` / `ExportStorageLink` 追踪模型。
- **所有具体（非 abstract）storage 与 link 模型的 `Meta` 必须声明 `app_label = 'io_storages'`**，否则 Django 注册报错；企业侧按其应用配置处理。
- 新增 serializer 与校验；API 视图沿用同目录模式；在 storage URL 配置中注册。
- 需要自动导出时补 `post_save` / `pre_delete` 信号与异步导出处理（沿用既有模式）。
- 凭据字段只允许写入，不得在详情/列表/日志中回显或泄露。
- 错误处理：
  - 导入列举/读取失败要可归因，不让整个同步任务无提示崩溃；
  - 导出保存/删除不得让 `RequestException` 直接打断 RQ worker，捕获后记录日志并写入 `Storage.meta` / `Storage.traceback`，任务以带错误状态结束以便用户查看。
- 迁移由 `uv run python label_studio/manage.py makemigrations` 生成，不手写迁移文件；若引入 SDK，先说明依赖变更理由并按红线区流程确认。
- 更新文档并在 `README.md` 写清配置步骤；API 文档沿用项目现有 DRF/OpenAPI 约定。

## 3. 前端清单

- Provider 配置放在 `web/apps/labelstudio/src/pages/Settings/StorageSettings/providers/`，对照既有 provider（如 `s3`）。
- 补齐字段类型、Zod 校验、label/placeholder、布局；凭据字段标记为敏感（如 `accessKey: true`）。
- 在集中注册表中注册；确认新建、编辑（凭据不回显）、校验错误与保存后的提示行为。

## 4. 测试与手工验证

- 测试放 `label_studio/io_storages/tests/`，参考既有 `test_import_storage_list_files_api.py`、`test_proxy_api.py`、`test_get_bytes_stream.py`。
- 覆盖：连接校验、对象列举与过滤、任务数据加载、导出/删除、凭据隐藏、错误状态与日志记录；前端覆盖表单渲染、校验与编辑模式。
- 运行改动范围测试：`DJANGO_DB=sqlite uv run pytest label_studio/io_storages/tests/<test_file> -q`；静态检查见 `.codebuddy/skills/project-verification/SKILL.md`。
- 提醒用户手工验收：
  - 新建/编辑导入 storage，同步后 Data Manager 出现文件；
  - 新建导出 storage，提交标注后同步并确认对象出现，删除标注后同步删除；
  - 预签名 URL 与 proxy 两种模式都能打开数据；
  - 故意配置错误凭据，页面能通过失败日志看到错误描述；
  - 凭据在编辑页不回显，接口响应与日志不泄露。

## 5. 常见问题

- `Model class doesn't declare an explicit app_label`：给所有具体模型 `Meta` 补 `app_label = 'io_storages'`。
- `Conflicting '...' models in application 'io_storages'`：检查 URL include 与内部 import 是否混用 `io_storages.*` 与 `label_studio.io_storages.*`；统一导入路径，优先使用完整路径 include（`label_studio.io_storages.urls`）并保持 provider 内相对导入一致。
- 修改核心 `label_studio/core/urls.py` 属红线区，必须先向用户说明影响与回滚方式并获批。
