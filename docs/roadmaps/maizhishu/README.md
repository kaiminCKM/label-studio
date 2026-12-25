# 迈智数平台 · 长期开发总纲

> 本文件是 `docs/roadmaps/maizhishu/` 下所有任务的**唯一共享上下文**。任何任务进入实施前必须先读本文件，再读自己的任务文件。
> 任务文件只写「本任务特有的东西」；凡是跨任务共享的事实、约定、边界、验证口径，一律以本文件为准，不在任务文件里重复。

## 1. 这份清单是什么

在 Label Studio 上游能力（多模态标注编辑器、标注模板、数据管理、导入导出、项目/任务/用户组织、ML 后端接入）之上，新增 11 项能力。
本目录把它们拆成 19 个可独立交付、可独立进 OpenSpec 变更的任务，并给出依赖顺序。

```
docs/roadmaps/maizhishu/
  README.md          本文件：共享上下文 + 全局约定 + 任务索引
  tasks/T01..T19.md  每个任务一份：目标 / 原型依据 / 源码落点 / 依赖 / 决策点 / 验收 / 风险
```

需求与原型来源（**不在本仓库内**，实施时需按绝对路径打开）：

- 需求说明：`D:\maimai-project-space\迈智数\迈智数开发内容(1)\迈智数开发内容.md`
- 原型截图：`D:\maimai-project-space\迈智数\迈智数开发内容(1)\screenshots\01-home.png` … `16-account-theme-language.png`（共 16 张，2400×1350）

## 2. 代码基线（已核实）

仓库当前状态：`git log` 仅一条提交 `a773baa`（上游 revert），`git diff origin/develop -- label_studio` 为空。
**结论：后端与前端业务代码目前 100% 等于上游 `origin/develop`，本 fork 尚未做任何功能改动。**
已存在的本地改动集中在 `.codebuddy/`、`.cursor/`、`openspec/`、`docs/annotation-guide/`、`docs/roadmaps/maizhishu/`，仓库根与 `label_studio/`、`web/` 下的 `*.zh.md` 中文译文，以及 `CODEBUDDY.md`、`.gitignore`、`start-dev.ps1`。

### 2.1 后端

| 事实 | 落点 |
| --- | --- |
| Django 5.2 + DRF，Python ≥3.11，`uv` 管理依赖 | `pyproject.toml`、`uv.lock`（红线） |
| 异步用 **django-rq / RQ**，没有 Celery | `core/redis.py:326 start_job_async_or_sync` |
| `REDIS_ENABLED = False`（默认），无 Redis 时任务**同步执行** | `core/settings/base.py:398` |
| 队列：`critical` / `high` / `default` / `low`，`RQ_LONG_JOB_TIMEOUT=36000` | `core/settings/base.py:401`、`:947` |
| 应用注册 | `core/settings/base.py:230 INSTALLED_APPS`（红线） |
| 路由平铺挂载，无 `/v1/` 版本前缀 | `core/urls.py:60-72`（红线） |
| DRF 默认权限 `HasObjectPermission` + `IsAuthenticated` | `core/settings/base.py:300-316`（红线） |
| 权限基于 django-rules，当前全部映射 `rules.is_authenticated` | `core/permissions.py`（红线） |
| 组织成员**没有 role 字段**；`UserMixin.get_role()` 固定返回 `None`（注释写明「Roles exist only in Label Studio Enterprise」） | `organizations/models.py:34`、`users/mixins.py:12` |
| ML 后端是**项目级**（`MLBackend.project` FK），不是组织级 | `ml/models.py` |
| ML 连接协议后缀：`health`/`setup`/`validate`/`predict`/`duplicate_model`/`delete`/`job_status`/`versions` | `ml/api_connector.py:143-239` |
| `ml_models.ModelInterface`（组织级、`associated_projects` M2M、`skill_name`、`input_fields`/`output_classes`）与 `ml_model_providers.ModelProviderConnection` **已存在但只有 Django admin，无 API/序列化/URL** | `ml_models/models.py`、`ml_model_providers/models.py` |
| 任务状态分散在 `ProjectImport`/`ProjectReimport`/`Export`/`ConvertedFormat`/`StorageInfo`/`MLBackendTrainJob`，**无统一任务表** | 各 app 的 `models.py` |
| `FileUpload` 只有 `file` 路径，**无文件大小字段** → 存储占用统计需新增 | `data_import/models.py` |
| 统计可复用 `Project.objects.with_counts()`、`/api/projects/counts/`、`/api/projects/<pk>/summary/` | `projects/models.py`、`projects/api.py` |

### 2.2 前端

| 事实 | 落点 |
| --- | --- |
| React + TS + Vite + Tailwind + jotai + TanStack Query v4，`bun` workspaces | `web/` |
| **React Router v5**（`Switch` + `history`），路由非集中表，由页面对象生成 | `web/apps/labelstudio/src/app/App.jsx`、`routes/ProjectRoutes.jsx`、`utils/routeHelpers.jsx` |
| 页面注册入口 | `web/apps/labelstudio/src/pages/index.js`（当前导出 `HomePage`/`ProjectsPage`/`OrganizationPage`/`ModelsPage`/`AccountSettingsPage`） |
| 布局骨架：`Menubar`（顶栏 logo、左侧上下文/面包屑、右侧快捷键、主题、账号 Dropdown）+ `SidebarMenu` | `src/components/Menubar/Menubar.jsx`、`src/components/SidebarMenu/` |
| 面包屑 | `src/components/Breadcrumbs/Breadcrumbs.jsx` + `src/services/breadrumbs.js` + `src/providers/RoutesProvider.jsx` |
| 主题机制**已存在**：`data-color-scheme="light\|dark"` + localStorage `preferred-color-scheme` + jotai `themeAtom` | `web/libs/ui/src/lib/ThemeToggle/ThemeToggle.tsx`、`web/libs/ui/src/tokens/tokens.prefix.css` |
| **完全没有 i18n**：无 i18next/react-i18next/@lingui，文案全部硬编码英文 | `web/package.json` |
| 设计 token 单一来源 | `web/design-tokens.json` → `web/libs/ui/src/tokens/tokens.js` + `tokens.prefix.css` |
| 品牌可替换点 | `src/assets/images/logo.svg`（仅 `Menubar.jsx:152` 使用）、`src/index.html` title、favicon |
| 编辑器 LSF 通过 `window.LabelStudio` / `window.Htx` 驱动；无类型化 hooks | `web/libs/editor/src/LabelStudio.tsx`、`web/libs/datamanager/src/sdk/lsf-sdk.js` |
| 编辑器已有 `fullscreen`（不是「专注模式」），快捷键在 `core/Hotkey.ts` | `web/libs/editor/src/stores/SettingsStore.js`、`src/hooks/useFullscreen.ts` |
| 数据管理器删除任务只有批量动作（`delete_tasks`），**无单行删除入口** | `web/libs/datamanager/src/hooks/useActions.ts`、`components/DataManager/Toolbar/ActionsButton.jsx` |
| API client | `web/libs/core/src/lib/api-proxy/index.ts`、`api-provider/api-instance.ts`、主应用 `src/config/ApiConfig.js` |
| 顶栏**无任务进度/通知中心**，只有 `VersionNotifier`（版本更新提示） | `src/components/VersionNotifier/VersionNotifier.jsx` |
| 依赖方向：`web/apps` → `web/libs`；`web/libs` 之间不得引用 `app-common` | `.codebuddy/rules/前端工程约定/RULE.md` |

## 3. 修改边界（每个任务都会撞上）

按 `.codebuddy/rules/修改边界/RULE.md`，以下路径是**红线**或**谨慎**区。本清单里几乎每个任务都要碰其中一部分，必须提前把授权谈好，不要在实施中途才发现。

| 级别 | 路径 | 哪些任务会碰 |
| --- | --- | --- |
| 红线 | `label_studio/core/settings/**` | 新增 Django app 必须改 `INSTALLED_APPS` → T05 T06 T14 T15 T17 T18 |
| 红线 | `label_studio/core/urls.py` | 新增 app 必须 `include` → 同上 |
| 红线 | `label_studio/core/api_permissions.py`、`core/permissions.py` | T05（RBAC 基座）必然要改 |
| 红线 | `label_studio/jwt_auth/auth.py` | T05 可能需要（接口鉴权统一） |
| 红线 | `pyproject.toml`、`uv.lock`、`web/package.json`、`web/bun.lock` | 任何任务要新增依赖时。**本清单默认不新增依赖**（见 4.4） |
| 红线 | `.github/workflows/**`、`Dockerfile*`、`docker-compose*.yml`、`deploy/**`、`.env*` | T19（运维与安全）整任务都在红线内 |
| 谨慎 | `label_studio/core/utils/**`、各业务域 `models.py`、`migrations/**` | 几乎所有后端任务 |
| 谨慎 | `web/libs/core/**`、`web/libs/ui/**`、`web/libs/editor/**`、主应用 `src/services/**` | 几乎所有前端任务 |
| 谨慎 | 既有测试文件 | 改动断言前先确认影响面 |

**处置要求**：触及红线区前停下，向用户说明影响面（启动/配置、认证与权限、接口契约、构建与 CI）、向后兼容结论与回滚方式，得到确认后再实施，并更新 `.codebuddy/changelog.md`（五段式：依据 / 范围 / 改动内容 / 影响范围与兼容性结论 / 验证）。

**建议**：T05、T06、T19 这三个任务在各自变更的 proposal 阶段就一次性把红线改动范围写清并取得授权，避免后续任务反复申请。

## 4. 全局约定（所有任务必须遵守，避免各造一套）

### 4.1 新增后端应用

- 新建 app 放 `label_studio/<app_name>/`，结构照抄现有业务域（如 `ml/`）：`models.py` / `serializers.py` / `api.py` / `urls.py` / `migrations/`。
- `urls.py` 内自行拼 `api/<域>/...` 前缀并设 `app_name` 命名空间（与现有 app 一致，**不引入 `/v1/`**，避免与上游冲突）。
- 注册：`core/settings/base.py` 的 `INSTALLED_APPS` 追加 + `core/urls.py` 追加 `re_path(r'^', include('<app>.urls'))`（两处红线，一次性改完）。
- 迁移由 `uv run python label_studio/manage.py makemigrations` 生成，**不手写迁移文件**；大表 DDL 走异步迁移（`atomic = False` + `start_job_async_or_sync` + `AsyncMigrationStatus`）。
- 遍历大 QuerySet 用 `core.utils.iterators.iterate_queryset()`，不用 `.iterator()`。
- 权限：新端点必须显式声明权限类，沿用 `HasObjectPermission`；涉及组织/项目数据必须保持作用域过滤。

### 4.2 新增前端页面

- 页面入口 `web/apps/labelstudio/src/pages/<模块>/<页面>/`，并在 `src/pages/index.js` 注册。
- 组件用 `@humansignal/ui` + `@humansignal/icons` + `@humansignal/core` 工具；**禁止**直接引用 `web/libs/ui/src/shad`、禁止原生 `<button>` 替代已有组件、禁止 lodash / 直接 import es-toolkit。
- 样式只用 `web/libs/ui/src/tokens/tokens.js` 的语义 token（如 `p-tight`、`text-body-medium`、`bg-primary-surface`），**禁止**默认 Tailwind 数值/调色类名、禁止硬编码颜色；Canvas/JS 取色用 `getTokenColor`。
- 全局共享状态唯一来源是 jotai，不用 Context 管共享状态。
- 请求走 `@humansignal/core` 的 api 封装，禁止硬编码 URL、绕过拦截器。
- 静态检查 `cd web && bunx biome check <改动路径>`。
- 一屏只允许一个 primary 主按钮；破坏性操作需确认，高风险操作需二次输入校验；无数据用 `EmptyState`。

### 4.3 权限标识命名（T05 已定稿首批清单，任务不得自创）

原型「权限分配」树与「菜单管理」已确定标识形态：`<域>.<动作>`，全小写点分。T05 已通过 `rbac` 迁移落库以下 38 个菜单（4 个目录 + 7 个菜单 + 27 个按钮）与 34 个权限标识；**新增菜单或标识必须先回填本节再实现**。

```text
首页 (菜单 / 10) dashboard.view
数据接入 (目录 20)
└─ 项目 (菜单 /projects 21) projects.view
   ├─ 新建项目 211  projects.create
   ├─ 编辑项目 212  projects.change
   ├─ 删除项目 213  projects.delete
   ├─ 查看任务 214  tasks.view
   ├─ 创建任务 215  tasks.create
   ├─ 编辑任务 216  tasks.change
   ├─ 删除任务 217  tasks.delete
   ├─ 查看标注 218  annotations.view
   ├─ 创建标注 219  annotations.create
   ├─ 编辑标注 220  annotations.change
   ├─ 删除标注 221  annotations.delete
   ├─ 执行预标注 222  prelabel.run
   └─ 管理云存储 223  storages.manage
模型管理 (目录 30)
└─ 模型仓库 (菜单 /models 31) models.view
   └─ 管理模型 311  models.manage
数据集交付 (目录 40)
└─ 交付中心 (菜单 /deliveries 41) deliveries.view
   ├─ 新建导出 411  deliveries.create
   └─ 下载导出 412  deliveries.download
系统管理 (目录 50)
├─ 用户管理 (菜单 /system/users 51) users.view
│  ├─ 新增用户 511  users.create
│  ├─ 编辑用户 512  users.change
│  ├─ 删除用户 513  users.delete
│  └─ 分配角色 514  users.assign_role
├─ 角色管理 (菜单 /system/roles 52) roles.view
│  ├─ 分配权限 521  roles.assign_permissions
│  ├─ 新增角色 522  roles.create
│  ├─ 编辑角色 523  roles.change
│  └─ 删除角色 524  roles.delete
└─ 菜单管理 (菜单 /system/menus 53) menus.view
   ├─ 新增菜单 531  menus.create
   ├─ 编辑菜单 532  menus.change
   └─ 删除菜单 533  menus.delete
```

内置角色 `admin`（超级角色，不依赖菜单授权）、`manager`、`annotator` 的默认授权由 T05 迁移写入；T05 端点鉴权使用的标识为角色 `roles.view/create/change/delete/assign_permissions`、菜单 `menus.view/create/change/delete`、用户角色分配 `users.view/assign_role`。T07 及后续前端按同一清单渲染动态菜单与按钮级控制。

### 4.4 依赖策略

- **默认不新增任何第三方依赖**（`pyproject.toml` / `web/package.json` 是红线）。
- i18n 用自建轻量字典 + jotai，**不引入 i18next**（T04 决策点）。
- 异步继续用 django-rq/RQ，**不引入 Celery**（T06 决策点）。
- 图表用现有能力或纯 SVG/CSS 实现，**不引入图表库**（T08 决策点）。
- 确需新增依赖时：单独说明理由与影响面，取得授权后再动，且不顺带升级无关依赖。

### 4.5 异步任务统一模型（T06 定义，T15 / T17 / T18 复用）

T06 已落地统一任务底座 `label_studio/jobs/`（API 前缀 `/api/jobs/`）。T15、T17 必须通过类型注册表接入，T18 只读任务接口，**不得各自再建任务表**。

**数据模型**
- `jobs_asyncjob`：`organization`、`project`（可空）、`job_type`、`name`、`payload`、`status`、`pause_requested`、`cancel_requested`、`total_count` / `processed_count` / `succeeded_count` / `failed_count`、`execution_mode`（`async` / `sync`）、`error`、`rq_job_id`、`created_by`、`created_at` / `started_at` / `updated_at` / `finished_at` / `deleted_at`。
- `jobs_asyncjobitem`：`job`、`item_key`、`status`（`pending` / `succeeded` / `failed`）、`attempts`、`last_error`；`UNIQUE(job, item_key)`。
- 进度：`processed_count = succeeded_count + failed_count`；`progress_percent = floor(processed_count / total_count * 100)`（`total_count=0` 时未完成取 0、`completed` 取 100）。

**状态机**
- 状态：`pending` / `running` / `paused` / `completed` / `failed` / `cancelled`；终态为 `completed` / `failed` / `cancelled`。
- 合法流转：`pending→running`（认领）、`pending→paused`、`pending→cancelled`、`running→paused`（批边界）、`running→cancelled`（批边界）、`running→completed`、`running→failed`、`paused→pending`（恢复）、`paused→cancelled`、`failed→pending`（重试）、`cancelled→pending`（重试）、`completed→pending`（仅 `failed_count>0` 时重试）。
- 暂停/取消标志在批次边界生效；已处理明细与进度保留。执行器按类型 `batch_size` 取批，条件更新认领防止并发重复执行。
- 失败处理：单条失败记 `failed` 与 `last_error`，批次继续；全部明细失败 → 任务 `failed`；部分失败 → 任务 `completed` 且 `failed_count>0`。
- 重试：`incomplete`（默认，重置 `failed` 为 `pending`，已有 `pending` 继续跑）；`failed_only`（仅当无 `pending` 明细时可用，只重置 `failed`）；`succeeded` 明细不重跑。
- 删除：仅终态可软删除（写 `deleted_at`），列表默认排除，详情/控制返回 404；删除时调用类型 `on_delete(job)` 钩子（异常仅记日志），未声明钩子保留产物。

**接口契约（`/api/jobs/`）**
- `GET /api/jobs/`：组织作用域 + 项目权限过滤；筛选 `job_type`、`status`（逗号分隔多值）、`project`、`created_from`、`created_to`（ISO 8601）；按 `created_at DESC, id DESC`；分页 `page` / `page_size`（默认 20、最大 100），响应 `{count, next, previous, results}`。
- `POST /api/jobs/`：`{job_type, name?, payload?, project?}` → 201 任务详情；同步模式下请求内执行至终态（失败时返回 201 + `failed` 任务，不返回 500）。
- `GET /api/jobs/<id>/`；`DELETE /api/jobs/<id>/`（204，仅终态；非终态 400）。
- `POST /api/jobs/<id>/pause|resume|cancel|retry/` → 200 任务详情；`retry` 入参 `{scope?: "incomplete" | "failed_only"}`。
- 任务详情字段：`id`、`organization_id`、`project`、`job_type`、`name`、`status`、`execution_mode`、`pause_requested`、`cancel_requested`、`total_count`、`processed_count`、`succeeded_count`、`failed_count`、`progress_percent`、`error`、`result_url`、`allowed_actions`、`created_by`、`created_at`、`started_at`、`updated_at`、`finished_at`。
- 错误体 `{"detail": "..."}`；无控制权限 403，跨组织/项目无权/已删除 404，状态非法或同步模式控制操作 400。
- `allowed_actions` 由服务端计算：`pending`/`running` 异步 `["pause","cancel"]`；`paused` 异步 `["resume","cancel"]`；`completed` 含 `delete`、`result_url` 非空时含 `view_result`、`failed_count>0` 且异步含 `retry`；`failed`/`cancelled` 异步 `["retry","delete"]`；同步模式剔除 `pause`/`resume`/`cancel`/`retry`，终态保留 `delete`。
- `result_url`：仅 `completed` 且类型声明跳转规则时由类型回调生成，否则 `null`。

**类型注册协议（T15 / T17）**
- 各 app `AppConfig.ready()` 调 `jobs.registry.register_job_type(JobTypeSpec(...))`：`code`、`label`、`batch_size`（默认 100）、`control_permission`（复用 4.3 既有标识：预标注 `prelabel.run`、交付 `deliveries.create`，由 T15/T17 注册时定稿）、`validate_payload(payload, context)`、`prepare(job)`（批量创建 `AsyncJobItem` 并保持幂等，可用 `bulk_create(ignore_conflicts=True)`）、`process_batch(job, items)`（返回每条 `ItemResult(item_key, succeeded, error)`）、`result_url(job)`（可选）、`on_delete(job)`（可选）。
- `job_type` 存字符串不设枚举 choices；创建时未注册类型返回 400。
- 控制操作校验任务类型的 `control_permission`（超级角色/`is_superuser` 放行）；查看列表/详情仅按组织与项目权限过滤。不新增 `jobs.*` 权限标识。

**运行前置（交 T19 汇入部署与运行说明）**
- 默认 `REDIS_ENABLED=False`：任务同步执行，控制接口返回 400 且 `allowed_actions` 不含执行控制动作；删除仍可用于终态任务。
- 真异步需在部署层启用 Redis（`REDIS_ENABLED=True`）并启动消费 `default` 队列的 rqworker（`DJANGO_SETTINGS_MODULE=core.settings.label_studio uv run rq worker default`，具体命令以部署实际入口为准；派发队列 `default`，超时复用 `RQ_LONG_JOB_TIMEOUT`）。
- 失效检测在读取任务时执行：异步非终态任务 RQ 状态 dead、超宽限期 `not found` 或心跳超时（默认 3600s）置为 `failed`；同步任务、终态任务与无 `rq_job_id` 任务不参与。

### 4.6 验证口径

以 `.codebuddy/skills/project-verification/SKILL.md` 为唯一命令口径。

| 场景 | 命令 |
| --- | --- |
| 后端改动范围静态检查 | `uv run ruff check <改动路径>` |
| 后端指定测试 | `DJANGO_DB=sqlite uv run pytest <测试路径> -q` |
| 涉及 settings/URL/应用注册 | `DJANGO_DB=sqlite DJANGO_SETTINGS_MODULE=core.settings.label_studio uv run python label_studio/manage.py check` |
| 前端改动范围静态检查 | `cd web && bunx biome check <改动路径>` |
| 前端单测 | `cd web && bun run test:unit:<包名>` 或指定路径 |

单任务**不跑**全量 `make test` 或全量前端单测；全量只用于用户明确要求或合并/发布前。禁止通过删除/放宽断言制造通过。

本地开发启动：`powershell -ExecutionPolicy Bypass -File .\start-dev.ps1 [-Sync] [-Migrate]`（后端 8080、前端 8010，SQLite，`BASE_DATA_DIR=data/`）。

**验证环境只有本地**（总纲 6.5），因此：

- 默认 `REDIS_ENABLED=False`，异步任务**同步执行**。真异步链路（RQ worker、队列、暂停/恢复）本地无法端到端验证 → 实现代码但标注未验证，给出验证步骤。
- PostgreSQL、Docker、GPU、昇腾、国产 OS 同理：代码与脚本照写，本地不验证，标注未验证。
- 每个任务的验收必须区分三类结论：**已验证**（本机跑通）/ **已实现未验证**（代码写完但无环境）/ **未实现**（明确不做）。禁止把第二类说成第一类。
- 「已实现未验证」项统一按 6.5 的格式标注原因与验证步骤。

## 5. 任务索引与依赖

### 5.1 清单

| ID | 任务 | 需求项 | 依赖 | 阶段 |
| --- | --- | --- | --- | --- |
| T01 | 前端应用骨架与导航重塑 | 1 | — | A |
| T02 | 设计系统与品牌视觉换新 | 1 | T01 | A |
| T03 | 深浅色主题统一 | 1 | T02 | A |
| T04 | 中英文双语（i18n） | 1 | T01 | A |
| T05 | 权限基座（RBAC 后端） | 10 | — | A |
| T06 | 统一异步任务框架 | 6 8 9 | — | A |
| T07 | 系统管理与权限前端 | 10 | T01 T02 T04 T05 | B |
| T08 | 首页概览看板 | 2 | T01 T02 T04 T05 | B |
| T09 | 项目列表重塑 | 3 | T01 T02 T04 T05 | B |
| T10 | 新建项目两步式 + 预标注配置 | 3 6 | T09 T14 T15 | C |
| T11 | 项目设置弹窗 + 危险数据清理 | 3 | T09 T15 | C |
| T12 | 数据管理改造 | 4 | T01 T02 T04 T05 | B |
| T13 | 标注工作台交互优化 | 4 | T12 T15 | C |
| T14 | 模型仓库 | 5 | T05 | B |
| T15 | 智能预标注 | 6 | T06 T14 | C |
| T16 | 独立 ML 推理模块 | 7 | — | B |
| T17 | 数据集交付中心 | 8 | T06 | C |
| T18 | 全局任务中心 | 9 | T06 T15 T17 | D |
| T19 | 运维与安全脚本 | 11 | — | D |

### 5.2 依赖图

```
                    ┌──────────────── 阶段 A：地基 ────────────────┐
T01 骨架导航 ──┬──▶ T02 设计系统 ──▶ T03 主题
               └──▶ T04 i18n
T05 权限基座（后端，红线）
T06 异步任务框架（后端，红线）

                    ┌──────────────── 阶段 B：可并行 ────────────────┐
T07 系统管理前端 ◀── T01 T02 T04 T05
T08 首页看板     ◀── T01 T02 T04 T05
T09 项目列表     ◀── T01 T02 T04 T05
T12 数据管理     ◀── T01 T02 T04 T05
T14 模型仓库     ◀── T05
T16 推理模块     （独立，可与 T14 并行；T14 的连通测试以它为被测对象）

                    ┌──────────────── 阶段 C：业务闭环 ────────────────┐
T15 智能预标注   ◀── T06 T14
T10 新建两步式   ◀── T09 T14 T15
T11 项目设置弹窗 ◀── T09 T15
T13 标注工作台   ◀── T12 T15
T17 交付中心     ◀── T06

                    ┌──────────────── 阶段 D：收口 ────────────────┐
T18 全局任务中心 ◀── T06 T15 T17
T19 运维与安全   （独立，全程红线）
```

### 5.3 为什么是这个顺序

1. **T01 必须最先**：现有路由是 React Router v5 的页面对象注册制、导航是 `Menubar` + `SidebarMenu` 的项目上下文布局。原型是「左侧固定一级导航（首页/数据接入/模型管理/数据集交付/系统管理）+ 顶栏（面包屑、铃铛、账号）」的全新骨架。所有新页面都要挂在这个骨架上，先改骨架再写页面，避免每个页面返工。
2. **T02/T03/T04 紧随 T01**：品牌 token、主题、i18n 是横切能力。若先写页面再补 i18n，每个页面的文案要返工一遍；先落地字典机制与 token，后续页面直接用。
3. **T05 独立于前端**：RBAC 是后端能力，但 T07 及之后所有页面的按钮级权限都依赖它，早做早收敛。
4. **T06 独立于前端**：预标注（T15）、交付（T17）、任务中心（T18）三处都要任务进度、暂停/恢复/取消/重试。RQ 原生不支持暂停，必须自建状态机 + 分批执行 + 批次间检查暂停标志。**先建框架，避免三处各造一套**。
5. **T14 先于 T15**：预标注要选模型、要做数据类型兼容性校验，模型仓库是它的数据来源。
6. **T16 与 T14 并行**：推理模块是独立服务，不阻塞；但 T14 的连通测试/健康检查最终要连到它，所以两者要在接口协议上对齐（`ml/api_connector.py` 已有后缀约定可复用）。
7. **T18 最后**：它是预标注与交付任务的统一视图，必须等两者的任务模型稳定。
8. **T19 独立**：全程红线（`deploy/**`、`Dockerfile*`、`docker-compose*.yml`），可与业务并行，但建议在有可部署产物后再定稿。

## 6. 跨任务决策

这些问题会影响多个任务，**不要在单个任务里各自决定**。

### 6.1 已确认（2026-12-22，用户拍板）

| # | 问题 | 结论 | 影响任务 |
| --- | --- | --- | --- |
| Q1 | 生产数据库是否需要支持国产化？ | **不需要专门适配**。生产用 PostgreSQL；人大金仓提供 PG / MySQL 兼容模式，必要时可在其兼容模式下运行，但**不为此写任何兼容层或降级分支** | T05 T06 T15 T17 T19 |
| Q2 | 「国产化运行环境」具体指什么？ | **国产操作系统 + 昇腾等国产加速卡**（见 6.3 的术语澄清）。推理模块需在国产 OS 上运行，并支持昇腾 NPU 推理后端 | T16 T19 |
| Q3 | 独立 ML 推理模块放哪？ | **本仓库 `ml_inference/` 独立目录**，自带依赖清单与 Dockerfile，不进 Django `INSTALLED_APPS` | T14 T16 T19 |
| Q14 | 部署形态？ | **Docker 镜像 + Docker Compose 为主**（环境一致、无需处理依赖，脚本最简单）；裸机仅作为昇腾 NPU 场景的补充路径（见 6.2） | T19 |
| Q15 | 项目交付物要求？ | **完整源代码（可运行、可构建）+ 部署与运行说明 + 覆盖全部模块的功能界面截图**（见第 9 节） | 全部任务 |
| Q16 | 昇腾 NPU 是否有可用的测试环境？ | **没有**（见 6.5）。T16 的昇腾后端只做适配层与配置开关，不装昇腾 SDK；交付说明标注「未在真实昇腾环境验证」并给出验证步骤 | T16 T19 |
| Q17 | 国产 OS 是否有可用的测试环境？ | **没有**（见 6.5）。同上：未验证即标注，不谎报通过 | T16 T19 |
| Q18 | 验证环境范围？ | **只有本地开发环境，代码能在本机运行即可**（见 6.5）。不要求生产环境验证、不要求真实 GPU/昇腾/国产 OS 验证 | 全部任务 |
| Q8 | 数据集交付中心的交付包格式清单？ | **按原型 5 种实现 + 可扩展注册表，格式清单待补**。原型实际出现 `ASR_MANIFEST`、`YOLO_WITH_IMAGES`、`YOLO`、`CSV`、`JSON`。**关键：这 5 种全部是上游 `label_studio_sdk.converter.Format` 枚举的现有值（共 18 种），不需要从零实现格式生成器** —— 复用 `DataExport.generate_export_file` 与 `get_export_formats`。「待补」指交付中心要暴露哪些格式给用户（18 种全暴露 vs 只暴露原型 5 种），默认暴露全部可用格式 | T17 |

### 6.2 部署形态的取舍（Q14 决策依据）

选 Docker 为默认形态的理由：环境一致、依赖（Python/Node/Redis/PG）无需在宿主机处理、扩容即加副本、回滚即换镜像。

**昇腾 NPU 是例外**：昇腾推理需要宿主机安装 CANN 驱动与 Ascend Docker Runtime，容器需 device 映射，容器化复杂度高于裸机。因此：

| 场景 | 部署方式 |
| --- | --- |
| 主应用 + RQ worker + Redis + PostgreSQL | Docker Compose（标准路径） |
| 推理服务（CPU / CUDA） | Docker 镜像 |
| 推理服务（昇腾 NPU） | 裸机部署（宿主机已装 CANN），由 Compose 通过宿主机网络或 device 映射接入 |

T19 需同时给出 Compose 标准路径与昇腾裸机路径的说明。

### 6.3 术语澄清（Q2）

用户表述为「昇腾之类的国产操作系统」，两者是不同的东西，本清单按如下口径理解：

- **国产操作系统**：麒麟 / 统信 / openEuler 等。
- **国产加速卡**：昇腾（NPU，需 CANN 工具链）、寒武纪、海光等。

T16 的要求是：**在国产 OS 上可运行** + **支持昇腾 NPU 推理后端**。若实际只需其中之一，请在 T16 propose 前纠正。

### 6.4 仍待确认（实施前必须收敛）

| # | 问题 | 影响任务 | 默认假设（未确认时按此执行） |
| --- | --- | --- | --- |
| Q4 | i18n 是否允许引入 i18next？ | T04 及所有前端任务 | **不引入**，自建轻量字典（避免动 `web/package.json` 红线） |
| Q5 | 中文是默认语言还是英文默认？ | T04 | 中文默认，英文可切换；语言偏好存用户级并同步后端 |
| Q6 | 权限模型是「完全新建 RBAC」还是「在现有组织成员基础上扩展」？ | T05 T07 | 新建独立 RBAC 表（角色/菜单/权限/关联），与 `OrganizationMember` 并存，不改上游 `get_role()` 语义 |
| Q7 | 现有上游角色语义（Owner/Admin 等）如何与新 RBAC 共存？ | T05 T07 | 新 RBAC 接管菜单与按钮级权限；组织归属仍由 `OrganizationMember` 判定 |
| Q8 | **数据集交付中心的交付包格式清单**是什么？ | T17 | 原型出现 `ASR_MANIFEST`、`YOLO_WITH_IMAGES`；格式注册表可扩展。**注意：用户 2026-12-22 回答的是「项目交付物要求」（源代码 + 截图），与本问题不同，本问题仍未回答** |
| Q9 | 校验值算法（MD5 / SHA-256）？ | T17 | SHA-256 |
| Q10 | 存储占用统计口径：仅本地上传文件，还是含导出产物与云存储？ | T08 | 本地上传 + 导出产物；云存储单列不合并 |
| Q11 | 是否保留上游「项目设置」独立页面，还是完全改为弹窗？ | T11 | 新增弹窗为主入口；保留旧路由以兼容书签与深链 |
| Q12 | 专注标注模式是否要隐藏顶栏全局导航（退出需显式操作）？ | T13 | 隐藏全局导航与侧栏，仅保留返回列表入口 |
| Q13 | 菜单数据由后端下发（动态菜单），前端是否保留静态兜底？ | T07 | 后端下发为准，前端无静态兜底；接口失败时显示错误态而非空白 |

### 6.5 验证环境约束（Q18，最高优先级）

**本项目只有本地开发环境，交付标准是「代码能在本机跑起来」。** 没有生产服务器、没有真实 GPU、没有昇腾 NPU、没有国产 OS 测试环境。

这条约束优先于其他所有决策，具体含义：

| 维度 | 口径 |
| --- | --- |
| **本地运行方式** | **裸机，沿用现有 `start-dev.ps1`**（后端 `runserver` 8080 + 前端 `bun run dev` 8010 + SQLite + `data/` 目录）。依赖本地已装好，零额外环境成本 |
| **数据库** | 本地 SQLite（`DJANGO_DB=sqlite`）。PostgreSQL 相关代码与脚本照写，但不在本地验证 |
| **Redis / RQ** | 本地 `REDIS_ENABLED=False`（默认），任务**同步执行**。真异步链路（worker、队列、暂停/恢复）在本地无法端到端验证 → 标注未验证并给出验证步骤 |
| **Docker** | 镜像与 Compose 脚本作为**交付物照写**，但不在本地构建验证 → 标注未验证并给出验证步骤 |
| **GPU / 昇腾 / 国产 OS** | 代码实现到「能写到什么程度就写到什么程度」（见下），**一律标注未验证**，给出验证步骤 |
| **截图** | 在本地运行界面上截取（真实运行界面，非原型图） |

**「能写到什么程度」的判定原则**：

1. 能用纯 Python / 纯逻辑实现并在本机跑通的 → **必须实现并验证**（如任务状态机、置信度过滤、校验值计算、RBAC 鉴权）。
2. 需要外部服务/硬件才能跑通的 → **实现代码与配置开关，但标注未验证**（如 RQ worker、Docker、CUDA、昇腾后端、模型推理）。
3. 昇腾这类需要专用 SDK 的 → **只实现适配层接口与配置开关，不装 SDK、不写算子转换**（依赖装不上，写了也跑不通）。
4. **绝不为了「看起来完整」而写跑不通的代码**，也**绝不把未验证的东西说成已验证**。
5. **上游已有现成能力的 → 必须复用，不重写**（如 T17 的格式转换复用 SDK `Converter`）。重写既有能力既增加工作量又引入回归风险。

**未验证项的统一标注格式**（写进交付说明与任务验收记录）：

```
未验证：<项目>（原因：<无环境/无硬件/无外部服务>）
验证步骤：<拿到环境后怎么验>
```

### 6.6 本地环境现状（已核实）

| 项 | 现状 |
| --- | --- |
| 启动脚本 | `start-dev.ps1`（后端 8080 + 前端 8010，SQLite，`BASE_DATA_DIR=data/`，日志落 `logs/`） |
| Python | `uv` 管理，`.venv` 已存在；`uv sync --python 3.14` 可选 |
| 前端 | `web/` bun workspaces，依赖需 `bun install --frozen-lockfile` |
| Redis | **未启用**（`REDIS_ENABLED=False`），无 worker 进程 |
| 数据库 | SQLite（`data/` 目录，已在 `.gitignore`） |
| 模型文件 | 无；T16 的模型需自行准备（不放仓库） |

## 7. 每个任务怎么落地

1. 读本文件（共享上下文）→ 读 `tasks/T<NN>-*.md`（本任务特有）。
2. 用 `openspec-propose` 技能建变更（**脚手架必须由 `openspec new change <name>` 生成**，不手写 `openspec/changes/<name>/`）。变更名建议 `T<NN>-<短名>`，如 `T05-rbac-foundation`。
3. propose 阶段必须产出：影响范围与兼容性结论、可匹配的修改边界文件路径、红线区单列并写明理由与回滚方式、验收句（`S1`/`S2`… 全局唯一递增、THEN 可核对）。
4. 决策点（任务文件里的「待决问题」）在 propose 前向用户确认，不要在 apply 阶段边写边猜。
5. `openspec-apply-change` 实施 → 改 `- [ ]` 为 `- [x]` → 触及红线/谨慎区更新 `.codebuddy/changelog.md` → 新增文件 `git add`。
6. **不自动 commit、不自动 push**（`.codebuddy/rules/Git版本管理规范/RULE.md`）。
7. 任务完成后，若产生了新的跨任务约定（新的权限标识、新的任务状态、新的 API 前缀），**回填本文件对应章节**，保持总纲是唯一权威。

## 8. 原型截图索引

| 截图 | 对应任务 | 关键界面元素 |
| --- | --- | --- |
| `01-home.png` | T08 | 四张指标卡（项目总数 14 / 任务总数 124 / 整体完成率 55% / 存储占用 24.2 MB）、最近项目表（项目名称·数据类型·完成进度·状态·操作）、近 7 天新增任务柱状图；右上「查看全部项目」「新建标注项目」；顶栏铃铛 + 头像 |
| `02-projects.png` | T09 | 搜索「搜索项目名称/描述」+ 状态筛选；列：项目名称 / 描述 / 数据量 / 标注进度 / 状态 / 创建人 / 创建时间 / 操作（进入项目·设置·删除）；副标题「共 N 个项目」；分页 |
| `03-create-project.png` | T10 | 分区：基本信息（项目名称·描述）、数据类型与标注配置、智能预标注设置（开关·模型·触发时机）；底部取消/创建 |
| `04-models.png` | T14 | 副标题「接入组织级推理服务，统一管理模型连通性与项目绑定」；搜索「搜索模型名称或服务地址」+ 全部适配器 + 全部状态；列：模型与服务地址 / 适配器 / 支持任务类型 / 模型版本 / 连接状态 / 操作（绑定到项目·编辑·删除）；行示例「YOLOv11n 目标检测模型（无 GPU · ONNX 跨平台）」`http://127.0.0.1:9091`、交互式、YOLO、目标检测·多边形分割·图像分类、`yolo11n-onnx (cpu)`、已连接 2 ms + 刷新；按钮「接入模型」 |
| `05-project-settings.png` | T11 | 弹窗页签：常规 / 标注配置 / 标注界面 / 智能标注 / 危险操作；常规含项目名称、描述、颜色色板（7 色）、采样（顺序采样·均匀采样）、提示「数据量与标注进度由系统根据导入和标注自动统计，不可手动修改」；底部取消/保存 |
| `06-prelabel-settings.png` | T15 | 「智能标注」页签：启用预标注开关、模型选择、触发时机、阈值；底部取消/保存 |
| `07-prelabel-trigger.png` | T15 | 弹窗「开始智能预标注」；说明「…选择本次预标注的任务范围，后台将按当前置信度策略分批执行。」；当前模型 / 阈值策略（显示阈值 0.35 · 未开启自动采纳）；统计标签「任务总数 10 / 未标注 7 / 未标注且无预测 3」；处理范围（仅未标注且无预测的任务·适合首次接入模型时快速打底 / 仅处理当前勾选的 N 条任务 / 全部重新处理）；处理方式（仅写入预测·显示为预测，不自动转为标注 / 同时写入标注·可直接提交为标注，需人工复核）；覆盖已有预测开关；底部取消 / 立即预标注 |
| `08-delivery-center.png` | T17 | 副标题「…统一生成、校验与下载各项目标准化标注数据包及校验清单」；搜索「搜索编号 / 名称 …」+ 筛选所属项目 + 筛选导出格式 + 全部状态 + 刷新；列：交付编号 / 任务名称 / 所属项目 / 格式 / 数据量 / 文件大小 / 状态 / 创建时间 / 操作（详情·下载·清单·删除）；按钮「新建交付任务」；底部有横向滚动条。**10 行数据 `DL-032`→`DL-023`，格式共 5 种：`ASR_MANIFEST`（4 行）、`YOLO_WITH_IMAGES`（3 行）、`YOLO`、`CSV`、`JSON` 各 1 行 —— 全部是上游 SDK `Format` 枚举的现有值**。任务名称为用户自定义（`verify4-ASR_MANIFEST` / `verify-asr` / 中文描述式并存），交付编号 `DL-<序号>` 为系统生成 |
| `09-task-center.png` | T18 | 顶栏铃铛展开「任务进度中心」+「仅显示进行中的任务」开关；筛选 全部 / 进行中 / 已暂停 / 已完成；卡片：类型图标（预标注·交付）、任务名（如 `verify4-ASR_MANIFEST`）、副文案「AI 预标注服务可能执行失败」、状态标签（已完成·已暂停）、进度条 100%、操作（查看交付·暂停·删除） |
| `10-system-users.png` | T07 | 搜索「搜索用户名 / 邮箱」+ 全部角色 + 状态筛选；列：用户 / 邮箱 / 角色 / 状态（开关）/ 创建时间 / 操作（编辑·删除）；角色标签可为「未分配」；按钮「新增用户」 |
| `11-system-roles.png` | T07 | 搜索「搜索角色名称 / 标识」+ 全部状态；列：角色名称 / 权限标识 / 描述 / 关联用户 / 状态 / 创建时间 / 操作（分配权限·编辑·删除）；内置角色：管理员 `admin`、任务管理员 `manager`、数据标注员 `annotator`（带「内置」标签，内置角色不可删除） |
| `12-role-permissions.png` | T07 | 右侧抽屉「分配权限 - 管理员」：树形勾选，目录 → 菜单 → 按钮，权限标识以灰底标签展示；底部 取消 / 保存 |
| `13-system-menus.png` | T07 | 搜索「搜索菜单名称 / 权限标识 / 路由」+ 全部类型 + 全部状态；列：菜单名称 / 类型 / 图标 / 路由地址 / 权限标识 / 排序 / 状态 / 操作（新增子项·编辑·删除）；行示例：首页（菜单·`/`·`dashboard.view`·10·启用）、数据接入（目录·`—`·`—`·20·启用）；按钮「新增菜单」 |
| `14-datamanager.png` | T12 | 工具栏：导入 / 导出 / 删除 / 筛选 / 批量预标注（主按钮）/ AI 标注 / 搜索 / 刷新 / 视图切换；列：ID / 数据 / 标注数 / 取消标记 / AI 预测 / 标注人 / image / 操作（标注·数据预览·删除） |
| `15-annotation-editor.png` | T13 | 顶栏「← 返回列表」、任务 `#2531`、「AI 标注」按钮、「任务列表」入口、专注模式；右侧面板 标签 / 信息 / 历史；底部 提交 / 跳过 / 更新 |
| `16-account-theme-language.png` | T03 T04 | 账号下拉：主题（浅色 / 深色 / 跟随系统）、语言（中文 / English）、快捷键说明、退出登录 |

## 9. 交付物要求（用户 2026-12-22 明确）

本项目的交付物是**可运行、可构建的完整源代码 + 部署运行说明 + 覆盖全部模块的实际运行界面截图**。
这不是某个任务的收尾工作，而是**贯穿全部任务的持续义务**：每个任务在完成时必须留下自己那部分的证据。

**验证环境只有本地开发环境**（总纲 6.5），因此交付标准是「在本机能跑起来」，而非「在生产环境验证通过」。所有需要外部环境的能力按 6.5 的原则处理：能本地验证的必须验证，不能的标注未验证并给出验证步骤。

### 9.1 三类交付物与责任分工

| 交付物 | 要求 | 责任任务 |
| --- | --- | --- |
| **完整源代码** | 可运行、可构建；不依赖未提交的本地改动；不含硬编码密钥与内网地址 | 每个任务对自己新增/修改的代码负责 |
| **部署与运行说明** | 本地启动步骤（必须本地验证）+ 部署/更新/扩容/HTTPS/巡检/回滚方案（脚本照写，本地不验证） | **T19 主编**；各任务提供本模块的运行前置（如 T16 的推理服务启动方式、T06 的 worker 启动方式） |
| **功能界面截图** | 覆盖全部模块的**实际运行界面**（非原型图、非设计稿），在本地运行界面上截取 | 每个前端任务对自己模块的截图负责 |

### 9.2 截图要求

- 必须是**本地真实运行界面**的截图，不能用原型图（`screenshots/` 下那 16 张）冒充。
- 覆盖模块（用户明确列举）：首页、项目管理、标注工作台、模型仓库、预标注、交付中心、任务中心、用户/角色/菜单管理。
- 每个模块至少一张主界面截图；有弹窗/抽屉/二级状态的模块（如预标注触发弹窗、项目设置弹窗、权限分配抽屉）需额外截图。
- 截图前需准备**有代表性的演示数据**（不能是空状态），数据不包含真实个人信息与敏感内容。
- 截图统一存放位置：`docs/roadmaps/maizhishu/screenshots/`（按 `T<NN>-<模块>-<场景>.png` 命名），并在总纲第 8 节登记。
- 界面需在中文 + 浅色主题下截图（默认口径）；如某模块有深色/英文的差异化表现，可补充截图。
- **依赖外部服务的模块如何截图**：如预标注需要推理服务、交付需要生成产物，本地无模型文件时可用**本地 CPU 推理服务**（T16 的 CPU 后端）或**演示数据**完成截图；确实无法本地跑通的界面，截取「本地可达到的最接近状态」并在截图说明中注明前置条件，不伪造。

### 9.3 源码可运行的要求（本地口径）

- 后端：`uv sync` + `migrate` + `runserver` 可启动（SQLite）；`uv run ruff check` 与受影响测试通过。
- 前端：`bun install --frozen-lockfile` + `bun run build` 可构建；`bunx biome check` 通过。
- 推理服务（T16）：按其自带依赖清单可在本机启动（**CPU 后端必须本地跑通**；CUDA / 昇腾不要求）。
- 异步任务：默认 `REDIS_ENABLED=False` 同步执行，任务链路在本地可跑通；真异步（worker / 暂停 / 恢复）标注未验证。
- 不提交 `.env`、证书、模型文件等本地产物；仓库内只留模板（`.env.example`，不含真实值）。
- **不因「演示」而放宽校验**：不能为了让界面好看而跳过权限、跳过校验、写死数据。

### 9.4 交付前的自检清单

全部任务完成后，按此清单核对：

- [ ] 全部 19 个任务的 `- [ ]` 项已完成
- [ ] 后端 `uv run ruff check`（全量改动范围）通过；受影响测试通过
- [ ] 前端 `bunx biome check`（全量改动范围）通过；`bun run build` 成功
- [ ] 推理服务 CPU 后端可在本机启动并被主应用调用
- [ ] 异步任务在同步模式（`REDIS_ENABLED=False`）下可跑通
- [ ] 部署说明覆盖：本地启动（已验证）+ 部署/更新/扩容/HTTPS/巡检/回滚（脚本已写，标注未验证）
- [ ] 截图覆盖全部模块且为本地真实运行界面
- [ ] **未验证清单完整**：昇腾 NPU、国产 OS、GPU/CUDA、Docker、PostgreSQL、RQ worker 真异步等，逐项标注原因与验证步骤，**不谎报通过**
- [ ] 仓库内无硬编码密钥、内网地址、个人隐私数据

## 10. 维护约定

- 本文件是共享上下文的唯一权威。任务文件与本文件冲突时，以本文件为准。
- 任何任务若需偏离本文件的约定，必须先改本文件并说明理由，再实施。
- 任务状态（未开始 / 进行中 / 已完成 / 已归档）在 `tasks/T<NN>-*.md` 顶部标注，本文件不重复维护状态。
- 需求或原型变更时，先更新本文件第 6、8 节，再更新受影响的任务文件。
- **交付物要求（第 9 节）是持续义务**：每个任务完成后同步产出自己的截图与运行前置说明，不要留到最后集中补。
