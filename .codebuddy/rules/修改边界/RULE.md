# 修改边界

> 改动前先判断目标文件属于红线 / 谨慎 / 正常哪一层，按对应流程执行。
> 本文件是三级目录划分的唯一权威，其余文档只引用不复制。

## 1. 三级权限矩阵

| 级别 | 目录 / 文件 |
| --- | --- |
| **红线** | `label_studio/core/settings/**`、`label_studio/core/urls.py`、`label_studio/core/api_permissions.py`、`label_studio/core/permissions.py`、`label_studio/jwt_auth/auth.py` |
| **红线** | 根依赖清单与锁文件：`pyproject.toml`、`uv.lock`、`web/package.json`、`web/bun.lock` |
| **红线** | CI/部署/环境配置：`.github/workflows/**`、`Dockerfile*`、`docker-compose*.yml`、`deploy/**`、`.env*` |
| **谨慎** | `label_studio/core/utils/**`、各业务域 `models.py` 与 `migrations/**` |
| **谨慎** | 前端共享层：`web/libs/core/**`、`web/libs/ui/**`、`web/libs/editor/**`、共享请求/鉴权封装（如 `web/apps/labelstudio/src/services/**`） |
| **谨慎** | 既有测试文件（改动断言或 fixture 前确认影响面） |
| **正常** | 各业务功能域中除模型/迁移外的代码（projects、tasks、data_manager、data_export、data_import、io_storages、ml、users、organizations、webhooks 等） |
| **正常** | `web/apps/labelstudio/src/` 下的功能页面与组件、`openspec/` 变更产物、`.codebuddy/` 团队协作资产 |

## 2. 红线区规则

- 未经用户**明确要求**，一律不修改红线区文件。
- 即使用户要求，也须在回复中说明：对启动/配置、认证与权限、接口契约、构建与 CI 的影响面；向后兼容结论与回滚方式；得到确认后再实施，并更新 `.codebuddy/changelog.md`。
- 禁止为绕过统一权限、异常处理、配置加载而修改红线区核心逻辑；禁止把红线区核心代码复制到业务目录后魔改。
- 修改依赖、锁文件、CI 或部署配置时，必须单独说明理由与影响，不顺带升级无关依赖。

## 3. 谨慎区规则

- 修改前先检索所有引用方，评估调用链、前端消费方与测试影响。
- 保持对外契约：函数签名、返回结构、错误语义、模型字段与既有行为不因顺手重构而改变；新增能力优先用新函数、可选参数或扩展字段。
- 涉及 `models.py` / `migrations/**` 时同步检查迁移、数据兼容与回滚方案；迁移由 `manage.py makemigrations` 生成，不手写迁移文件。
- 修改后更新 `.codebuddy/changelog.md`，并执行改动范围验证。

## 4. 正常区规则

- 按项目现有结构、命名与代码风格开发，只改与任务直接相关的部分。
- 遵循现有分层与目录习惯，不为了单次需求另起一套模式。
- 不顺手格式化、重排 import 或重构无关代码。

## 5. 通用禁止项

- 禁止批量格式化、全局重命名、大规模无关重构。
- 禁止删除或重命名既有公共符号而不做调用方迁移。
- 禁止新增未声明依赖、升级依赖版本（尤其红线区依赖清单）。
- 禁止创建任务范围外的文件（尤其 README、临时脚本）；任务需要的测试、迁移、注册文件除外。
- 禁止在测试或验证中跳过、删除、放宽断言来制造通过。
