# 变更记录

> 记录触及**红线区**与**谨慎区**的改动，范围以 `.codebuddy/rules/修改边界/RULE.md` 为准。
> 仅涉及正常区业务文件的改动不强制记录，避免记录成为流水账。
> 本文件保留模板与当月记录；历史按季度移入 `.codebuddy/changelog/<YYYY>-Q<n>.md`。
>
> 五段固定结构：依据、范围、改动内容、影响范围与兼容性结论、验证。
> 「范围」段必须声明是否触及红线区 / 谨慎区；「影响」段必须给出回滚方式；「验证」段区分已执行命令与未执行的手工验证点。

## 模板

```markdown
## <YYYY-MM-DD> <一句话标题>（红线区 / 谨慎区 / 未触及红线区、谨慎区）

- **依据**：<OpenSpec 变更目录，或问题来源>
- **范围**：<文件路径清单>。**未触及**：<明确未动的红线 / 谨慎区路径>
- **改动内容**：
  1. <改了什么，为什么这么改>
- **影响范围与兼容性结论**：<接口契约 / 数据结构 / 配置项 / 启动流程的变化与结论>。回滚：<git revert / 配置改回原值>
- **验证**：<已执行的命令与结果>；未执行的手工验证点：<看什么、查什么、期望什么>
```

## 记录

## 2026-12-22 T02 设计系统与品牌视觉换新（谨慎区）

- **依据**：`openspec/changes/t02-design-system-brand/`
- **范围**：`web/design-tokens.json`、`web/libs/ui/src/tokens/tokens.js`、`web/libs/ui/src/tokens/tokens.prefix.css`、`web/libs/ui/src/tokens/colors.prefix.css`、`web/apps/labelstudio/src/assets/images/brand-logo.svg`、`brand-mark.svg`、`index.js`、`web/apps/labelstudio/src/favicon.ico`、`web/apps/labelstudio/src/index.html`、`web/apps/labelstudio/src/components/AppShell/AppSidebar.jsx`、`AppShell.prefix.css`、`components/Menubar/Menubar.jsx`、`components/DesignSystem/**`、`pages/DesignSystemShowcase/**`、`pages/index.js`、`web/apps/labelstudio/src/app/App.jsx`、`web/tools/design-tokens-converter/design-tokens-converter.mjs`（仅入口平台判断）、`docs/roadmap/screenshots/T02-设计系统-*.png`、`docs/roadmap/tasks/T02-设计系统与品牌视觉换新.md`。**未触及**：`web/libs/ui/src/lib/**` 既有组件与 manifest、依赖清单/锁文件、后端、CI/部署/环境配置等红线区。
- **改动内容**：
  1. `design-tokens.json` 新增 `@primitives.$color.$brand` 11 档品牌蓝色阶（600 为 `#2563EB`）；`$primary` 全部 20 个子 token 重映射到 `$brand`；新增 `@color.$color.$component` 12 个组件语义 token（page/card/table/filter-bar/modal，含 light/dark 引用 `$sand.*`）；由既有 converter 重新生成 `tokens.js` 与 `tokens.prefix.css`。
  2. `colors.prefix.css` 仅将 8 个遗留主色别名改指向 `--color-primary-*`，其余 `--grape_*`、`--accent_color` 等保持不变。
  3. 新增品牌 logo/折叠图标/favicon，替换 `index.html` 标题、`AppSidebar` 与 `Menubar` 品牌引用，保留 `LICENSE`/`NOTICE`/`LSLogo`。
  4. 新增 `DesignSystem` 通用组件（状态标签、指标卡、筛选栏、表格容器、弹窗骨架，文案全部 props 外置；`MetricCard` 进度条 `aria-label` 缺省回退到 `title`）及仅开发环境注册的 `/design-system` 展示页。
  5. 评审修复：`design-tokens-converter.mjs` 入口判断改用 `fileURLToPath`/`path.resolve` 使 `bun run design-tokens` 在 Windows 可触发（生成逻辑与输出不变）；`App.jsx` 将 `window.APP_SETTINGS.page_title` 基标题设为「迈智数」；`web/libs/ui/src/tokens/` 下既有文件 CRLF 统一为 LF 以便 biome 检查通过（Git 内容无变化）；产出 6 张本地运行界面截图 `docs/roadmap/screenshots/T02-设计系统-*.png`。
- **影响范围与兼容性结论**：全站消费 `--color-primary-*`、`--primary-*` 别名与 `--primary_link` 等遗留主色变量的组件（含旧页面、编辑器、数据管理器）主色变为品牌蓝，属预期视觉更新，无接口/路由/数据结构/依赖变化；`@humansignal/ui` 对外导出与组件契约不变；既有 `Badge` 语义变体仍走 `--color-accent-grape-*`，未纳入本次改动。新增 `$component` token 仅新组件消费。回滚：还原 `web/design-tokens.json` 后重新生成 token 产物，还原 `colors.prefix.css`、`assets/images/index.js`、`favicon.ico`、`index.html`、`AppSidebar.jsx`、`AppShell.prefix.css`、`Menubar.jsx`、`pages/index.js`，删除 `components/DesignSystem/**` 与 `pages/DesignSystemShowcase/**`，无数据迁移。
- **验证**：`cd web && bun run design-tokens` 退出码 0 并写入 `tokens.js`/`tokens.prefix.css`，重复执行无新增 diff；`cd web && bunx biome check apps/labelstudio/src/components/DesignSystem apps/labelstudio/src/components/AppShell apps/labelstudio/src/components/Menubar/Menubar.jsx apps/labelstudio/src/pages/DesignSystemShowcase apps/labelstudio/src/pages/index.js apps/labelstudio/src/assets/images/index.js libs/ui/src/tokens` 退出码 0；`cd web && bun test libs/ui/src/tokens/colors.prefix.test.ts` 3 pass（`bun run test:unit` 在 Windows 子进程 `spawn bun ENOENT`，用直接 `bun test` 替代）；`cd web && bun run build` 成功且生产产物无 `/design-system` 路由。本地 Chrome headless 登录运行：主色计算样式 `rgb(37, 99, 235)`，`page_title` 基标题「迈智数」，`/design-system` 展示页品牌与五类组件/弹窗正常，产出 6 张 `docs/roadmap/screenshots/T02-设计系统-*.png`。

## 2026-12-22 RBAC 后端基座与新增应用注册（红线区 / 谨慎区）

- **依据**：`openspec/changes/t05-rbac-foundation`（`proposal.md`、`specs/rbac/spec.md`、`design.md`、`tasks.md`）
- **范围**：`label_studio/core/settings/base.py`、`label_studio/core/urls.py`（红线区）；`label_studio/rbac/**`（含谨慎区 `models.py`、`migrations/0001_initial.py`、`migrations/0002_seed_initial_data.py`）；`docs/roadmap/README.md`。**未触及**：`label_studio/core/permissions.py`、`label_studio/core/api_permissions.py`、`label_studio/jwt_auth/auth.py`、`label_studio/organizations/models.py`、`label_studio/organizations/functions.py`、`label_studio/users/mixins.py`、`pyproject.toml`、`uv.lock`、`web/package.json`、`web/bun.lock`、CI 与部署配置。
- **改动内容**：
  1. 新增独立 Django app `rbac`，包含组织级 `Role`、平台级 `Menu`、`RoleMenu`、`UserRole` 四张表及迁移；`core/settings/base.py` 的 `INSTALLED_APPS` 末尾追加 `'rbac'`。
  2. `core/urls.py` 在既有业务 include 之后追加 `re_path(r'^', include('rbac.urls'))`，挂载 `api/rbac/...` 新端点；不修改既有路由。
  3. 新增 `RBACPermission` 独立权限类与 RBAC 服务：按启用角色、启用菜单及启用祖先链解析权限标识；超级角色 `admin` 与 `is_superuser` 绕过；权限变更实时查库生效。
  4. `migrations/0002_seed_initial_data.py` 幂等写入 38 个初始菜单（34 个权限标识）与每个组织的 `admin`/`manager`/`annotator` 内置角色及 `manager`/`annotator` 默认授权（`admin` 不走菜单授权）；`Organization` `post_save(created=True)` 为新组织补建内置角色与默认授权；反向迁移可回滚初始数据。
  5. `docs/roadmap/README.md` 4.3 节回填首批菜单与权限标识清单。
- **影响范围与兼容性结论**：新增 `/api/rbac/...` 接口与四张新表，不改既有接口契约、默认权限类、认证链路、既有表结构与任何依赖/配置；既有上游端点不声明 RBAC 权限类，行为不变。部署仅需正常执行 `migrate`（包含 `rbac` 迁移）。回滚：移除 `INSTALLED_APPS` 中 `'rbac'` 行与 `core/urls.py` 的 `rbac.urls` include，随后执行 `migrate rbac 0001` 回滚初始数据、`migrate rbac zero` 回滚建表。
- **验证**：`uv run ruff check label_studio/rbac label_studio/core/settings/base.py label_studio/core/urls.py` 通过；`DJANGO_DB=sqlite uv run pytest label_studio/rbac/tests label_studio/core/tests/test_urls.py label_studio/core/tests/test_settings.py -q` 46 passed；`DJANGO_DB=sqlite DJANGO_SETTINGS_MODULE=core.settings.label_studio uv run python label_studio/manage.py check` 无问题（1 silenced）；`DJANGO_DB=sqlite uv run python label_studio/manage.py makemigrations rbac --check --dry-run` 无待生成迁移；临时 SQLite 回滚验证 `migrate` 后菜单 38、`migrate rbac 0001` 后菜单 0、再 `migrate rbac` 后菜单 38；`git diff --exit-code -- label_studio/core/permissions.py label_studio/core/api_permissions.py label_studio/jwt_auth/auth.py` 退出码 0。未执行的手工验证点：真实登录态下启动后端调用 `/api/rbac/...`；PostgreSQL 上执行正向与反向迁移；T07 前端按 `my/permissions` 字段接入渲染。


## 2026-12-22 统一异步任务框架与任务模型（红线区 / 谨慎区）

- **依据**：`openspec/changes/t06-async-job-framework`（`proposal.md`、`specs/async-jobs/spec.md`、`design.md`、`tasks.md`）
- **范围**：`label_studio/core/settings/base.py`、`label_studio/core/urls.py`（红线区）；`label_studio/jobs/**`（新 app，含谨慎区 `models.py` 与 `migrations/0001_initial.py`）；`docs/roadmap/README.md`。**未触及**：既有各业务状态表（`label_studio/projects/models.py`、`data_import`、`data_export`、`io_storages`、`ml`、`core/models.py`）、`label_studio/core/redis.py`、`label_studio/core/job_deduplication.py`、`label_studio/core/permissions.py`、`label_studio/core/api_permissions.py`、`label_studio/jwt_auth/auth.py`、`label_studio/rbac/**`、`pyproject.toml`、`uv.lock`、`web/**`、CI 与部署配置。
- **改动内容**：
  1. 新增独立 Django app `jobs`（`label_studio/jobs/`）：统一任务表 `AsyncJob`、明细表 `AsyncJobItem`（`UNIQUE(job, item_key)`）与由 `makemigrations jobs` 生成的 `0001_initial`；`core/settings/base.py` 的 `INSTALLED_APPS` 末尾追加 `'jobs'`；`core/urls.py` 在 `rbac.urls` include 之后追加 `re_path(r'^', include('jobs.urls'))` 挂载 `api/jobs/...`。
  2. 纯逻辑状态机 `state_machine.py`（允许流转表、`allowed_actions`、`progress_percent`）与类型注册表 `registry.py`（`JobTypeSpec`、重复注册校验、`get_job_type`）。
  3. 与 RQ 解耦的分批执行引擎 `engine.py`（条件更新认领、批边界暂停/取消、断点续跑、单条失败隔离、全失败判定、异常中止、进度计数）与 `dispatch.py`（复用 `core.redis.start_job_async_or_sync`，`default` 队列、`RQ_LONG_JOB_TIMEOUT`）。
  4. 控制与查询服务 `services.py`、`permissions.py`、`serializers.py`、`api.py`、`urls.py`：`/api/jobs/` 列表、创建、详情、暂停、恢复、取消、重试（`incomplete`/`failed_only`）、软删除；按组织与项目作用域过滤、分页筛选、类型控制权限校验、同步模式控制返回 400、`allowed_actions` 与 `result_url` 服务端计算。
  5. `health.py` 读取时失效任务检测（RQ dead / 宽限期 not found / 心跳超时），`docs/roadmap/README.md` 4.5 节回填统一任务模型、状态机、接口契约、类型注册协议与 rqworker 运行前置。
  6. 实施中发现新 app 名按字母序排在 `core` 之前会使其依赖的 `projects` 迁移链先于 `core` 建表执行，故 app 命名为 `jobs` 以保证 `core` 迁移先应用；未修改任何既有迁移文件。
- **影响范围与兼容性结论**：新增 `/api/jobs/...` 接口与 `jobs_asyncjob`、`jobs_asyncjobitem` 两张表，不改既有接口契约、既有表结构、认证与默认权限类、既有任务状态表、Redis 配置默认值或依赖；既有上游端点与测试行为不变。部署前需执行 `migrate`（包含 `jobs` 迁移）。回滚：删除 `INSTALLED_APPS` 中 `'jobs'` 行与 `core/urls.py` 的 `jobs.urls` include，执行 `migrate jobs zero` 回滚建表，删除 `label_studio/jobs/**` 与 4.5 节回填内容。
- **验证**：`uv run ruff check label_studio/jobs label_studio/core/settings/base.py label_studio/core/urls.py` 通过；`DJANGO_DB=sqlite uv run pytest label_studio/jobs/tests -q` 通过（75 passed）；`DJANGO_DB=sqlite DJANGO_SETTINGS_MODULE=core.settings.label_studio uv run python label_studio/manage.py check` 通过；`DJANGO_DB=sqlite uv run python label_studio/manage.py makemigrations jobs --check --dry-run` 无待生成迁移。未执行的手工验证点：真实 Redis + `rqworker default` 下异步入队消费与暂停/恢复/取消/重试、多 worker 并发认领、worker 被杀/心跳超时健康检查、PostgreSQL 上迁移与并发条件更新（详见 `openspec/changes/t06-async-job-framework/tasks.md` 未验证清单）。

## 2026-12-22 T03 深浅色主题统一与用户偏好同步（谨慎区）

- **依据**：`openspec/changes/t03-theme-unification/`（`proposal.md`、`specs/theme-unification/spec.md`、`design.md`、`tasks.md`）
- **范围**：`web/design-tokens.json`、`web/libs/ui/src/tokens/tokens.js`、`web/libs/ui/src/tokens/tokens.prefix.css`、`web/libs/ui/src/tokens/theme-contrast.test.ts`（谨慎区）；`label_studio/users/models.py`、`label_studio/users/migrations/0014_user_preferences.py`（谨慎区）；正常区 `label_studio/users/serializers.py`、`label_studio/users/api.py`、`label_studio/users/urls.py`、`label_studio/users/tests/test_preferences_api.py`、`label_studio/data_manager/api.py`、`label_studio/templates/base.html`、`label_studio/templates/simple.html`、`web/apps/labelstudio/src/components/Theme/**`、`web/apps/labelstudio/src/components/AccountMenu/**`、`web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx`、`web/apps/labelstudio/src/components/AppShell/AppShell.prefix.css`、`web/apps/labelstudio/src/components/Menubar/Menubar.jsx`、`web/apps/labelstudio/src/components/Menu/**`、`web/apps/labelstudio/src/app/RootPage.jsx`、`web/apps/labelstudio/src/index.html`、`web/apps/labelstudio/src/config/ApiConfig.js`、`web/apps/labelstudio/src/components/DesignSystem/**`、`web/apps/labelstudio/src/pages/Home/**`、`web/apps/labelstudio/src/pages/DesignSystemShowcase/**`、`docs/roadmap/tasks/T03-深浅色主题统一.md`、`docs/roadmap/screenshots/T03-主题-*.png`。**未触及**：`web/libs/editor/**` 与 `web/libs/datamanager/**`（深色采样无残留、未改动）、`web/libs/ui/src/lib/**`、`web/libs/ui/src/index.ts`、`web/libs/core/**`、`web/apps/playground/**`、依赖清单/锁文件、`label_studio/core/settings/**`、`label_studio/core/urls.py` 等认证/权限/配置红线区、CI 与部署配置。
- **改动内容**：
  1. `User` 新增 `preferences = JSONField(default=dict, blank=True)`，迁移 `0014_user_preferences` 由 `makemigrations users` 生成；新增 `GET/PATCH /api/current-user/preferences`（仅允许 `theme ∈ light|dark|system`，PATCH 与已有偏好合并、未知字段与非法值 400、未登录拒绝），并补聚焦测试。
  2. `design-tokens.json` 修正深色主色前景（`$primary.content` dark `brand.400→brand.300`、`content-hover` `brand.300→brand.200`）与深色组件表面层级（页面底 `sand.850→sand.900`；card/table.row/filter-bar/modal surface `sand.900→sand.850`）；由 `bun run design-tokens` 重新生成 `tokens.js`/`tokens.prefix.css`，新增 `theme-contrast.test.ts` 校验深色对比度与表面层级。
  3. 新增 `Theme/**`（偏好读写、`Light/Dark/Auto` ↔ `light/dark/system` 映射、`data-color-scheme` 与 `themeAtom` 同步、根级 `ThemeController`、`ThemeOptions`）与 `AccountMenu/**`（`主题 >` 二级子菜单），`RootPage.jsx` 挂载根级控制器，`AppTopbar.jsx`/`Menubar.jsx` 移除独立 `ThemeToggle` 并接入子菜单；`ApiConfig.js` 注册偏好端点；`index.html` 在主模块前加首屏同步主题脚本。
  4. 按深色采样结果修正壳层/菜单/DesignSystem/首页样式（语义 token 替换），并完成数据管理器与标注编辑器深色采样；两者无残留、未改动 `web/libs/editor/**` 与 `web/libs/datamanager/**`。
  5. 评审修复：`AccountMenu.prefix.css` 硬编码间距改为语义 token（`var(--spacing-tighter)` / `var(--spacing-tightest)`）；`label_studio/templates/base.html` 与 `label_studio/templates/simple.html` 的 `theme_colors` 首屏脚本与 `index.html` 对齐（缺失/Auto/异常回退系统配色并捕获 localStorage 异常）；`label_studio/data_manager/api.py` 的 `ProjectStateAPI` 向 `ProjectSerializer` 传入 `context={'request': request}`，修复 `GET /api/dm/project` 的 `KeyError: 'user_cache'` 500。
- **影响范围与兼容性结论**：`localStorage` 键 `preferred-color-scheme`（`Light/Dark/Auto`）、`data-color-scheme`（`light/dark`）、`themeAtom`、`getCurrentTheme()` 语义保持不变，编辑器/图表消费方无需改代码；`@humansignal/ui` 的 `ThemeToggle` 组件、导出与 manifest 不变（playground 不受影响）；新增认证接口与 `User.preferences` JSONField（默认 `{}`），既有接口契约与表结构其他列不变，部署需执行 `migrate`；深色主色文本变亮与表面层级调整影响全站深色外观，亮色取值不变。回滚：还原 `design-tokens.json` 后重新生成 token 产物并删除 `theme-contrast.test.ts`；删除 `User.preferences` 字段与 `0014_user_preferences` 迁移（`migrate users 0013`）；还原 `serializers.py`/`api.py`/`urls.py` 并删除 `test_preferences_api.py`；还原 `RootPage.jsx`、`index.html`、`ApiConfig.js`、`AppTopbar.jsx`、`Menubar.jsx`、`Menu/**` 等改动，删除 `Theme/**`、`AccountMenu/**`、T03 截图。
- **验证**：`cd web && bun run design-tokens` 退出码 0；`cd web && bunx biome check apps/labelstudio/src/components/Theme apps/labelstudio/src/components/AccountMenu apps/labelstudio/src/components/AppShell apps/labelstudio/src/components/Menubar/Menubar.jsx apps/labelstudio/src/components/Menu apps/labelstudio/src/app/RootPage.jsx apps/labelstudio/src/config/ApiConfig.js libs/ui/src/tokens` 退出码 0（30 条既有 warning）；`cd web && bun test libs/ui/src/tokens/theme-contrast.test.ts` 3 pass / 0 fail；`cd web && bun run build` 退出码 0；`uv run ruff check label_studio/users/models.py label_studio/users/serializers.py label_studio/users/api.py label_studio/users/urls.py label_studio/users/tests/test_preferences_api.py` 通过；`DJANGO_DB=sqlite uv run pytest label_studio/users/tests/test_preferences_api.py -q` 6 passed；评审修复复验：`bunx biome check ...` 退出码 0、theme-contrast 3 pass、`ruff check ... label_studio/data_manager/api.py` 通过、Django 测试客户端验证登录页首屏新脚本与 `GET /api/dm/project/?project=1` 返回 200；本地 Chrome headless 登录运行验证：两处账号下拉主题子菜单与选中态、切换/刷新保持、跟随系统实时响应、首屏防闪烁、登录后偏好 GET 仅 1 次与 PATCH `theme` 取值、接口失败回退本地、深色下首页/DesignSystem/数据管理器/标注编辑器采样无白底块与低对比文本（侧栏当前项对比度 4.84:1），产出 4 张 `docs/roadmap/screenshots/T03-主题-*.png`。未执行的手工验证点：真实桌面浏览器（非 headless）下主题子菜单 hover/键盘交互的观感与小视口表现、PostgreSQL 上迁移、含图片/视频任务在深色下的媒体渲染抽查（本次采样为文本任务）。
