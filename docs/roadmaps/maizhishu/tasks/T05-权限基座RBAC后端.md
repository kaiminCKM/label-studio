# T05 权限基座（RBAC 后端）

> 状态：未开始
> 需求项：10（基于角色的动态菜单与按钮级权限控制、接口同步鉴权）
> 依赖：无（后端独立；T07 及后续所有页面的按钮级权限都依赖它）
> 共享上下文：`docs/roadmaps/maizhishu/README.md`
> **本任务几乎全程在红线区，propose 阶段必须一次性取得授权**

## 1. 目标

建立组织级 RBAC 后端：用户 / 角色 / 菜单 / 权限四张核心表与关联关系，提供角色与菜单的 CRUD 接口、当前用户的菜单树与权限集合接口、以及接口侧的权限校验。

## 2. 原型依据

- `11-system-roles.png`：角色字段为 角色名称 / 权限标识 / 描述 / 关联用户 / 状态 / 创建时间；内置角色 `admin`、`manager`、`annotator`（带「内置」标签，不可删除）。
- `12-role-permissions.png`：权限分配是树形勾选，目录 → 菜单 → 按钮，标识形态 `<域>.<动作>`（如 `projects.create`、`tasks.delete`、`annotations.view`、`prelabel.run`、`storages.manage`、`models.manage`、`deliveries.download`）。
- `13-system-menus.png`：菜单字段为 菜单名称 / 类型（目录·菜单·按钮）/ 图标 / 路由地址 / 权限标识 / 排序 / 状态；示例：首页（菜单 · `/` · `dashboard.view` · 排序 10 · 启用）、数据接入（目录 · `—` · `—` · 排序 20 · 启用）。
- `10-system-users.png`：用户字段为 用户 / 邮箱 / 角色 / 状态 / 创建时间；角色可为「未分配」。

## 3. 源码落点

| 现状 | 文件 | 说明 |
| --- | --- | --- |
| DRF 默认权限 | `core/settings/base.py:300-316` | `HasObjectPermission` + `IsAuthenticated` |
| django-rules 权限 | `core/permissions.py` | `AllPermissions` / `ViewClassPermission` / `permission_required`；当前**全部**映射 `rules.is_authenticated` |
| 对象级权限 | `core/api_permissions.py` | `HasObjectPermission`，委托模型 `has_permission(user)` |
| 组织成员 | `organizations/models.py:34 OrganizationMember` | 字段仅 `user` / `organization` / `created_at` / `updated_at` / `deleted_at`；**无 role 字段** |
| 角色取值 | `users/mixins.py:12 get_role()` | 固定返回 `None`，注释「Roles exist only in Label Studio Enterprise」 |
| 预留枚举 | `core/settings/base.py` `OrganizationRoleEnum`（OW/AD/MA/RE/AN/DI/NO/VO） | LSE 预留，OSS 未使用 |
| 现有用户 | `users/models.py`（表 `htx_user`）、`users/api.py` | |
| 认证 | `jwt_auth/`（`JWTSettings`、`LSAPIToken`、端点 `/api/token/`、`/api/token/refresh/`、`/api/token/blacklist/`、`/api/token/rotate/`、`/api/jwt/settings`） | |
| 已存在但仅 admin | `ml_models.ModelInterface`、`ml_model_providers.ModelProviderConnection` | 无 API/序列化/URL |

**现状结论：完全没有 RBAC 概念。角色、菜单、按钮权限全部需要新建。**

## 4. 范围

**新建**
- 独立 Django app（建议 `label_studio/rbac/`）：角色表、菜单表（树形，含类型/路由/权限标识/图标/排序/状态）、角色-菜单关联、用户-角色关联。
- 序列化、CRUD API、`urls.py`（前缀 `api/rbac/...`，`app_name` 命名空间）。
- 「当前用户权限」接口：返回菜单树（按角色过滤）+ 权限标识集合，供前端动态菜单与按钮级控制。
- 接口侧鉴权：统一的权限校验类，基于权限标识校验（见 D3）。
- 内置角色与初始菜单的数据迁移（`admin` / `manager` / `annotator` + 首批菜单与权限标识）。

**修改（红线，须授权）**
- `core/settings/base.py`：`INSTALLED_APPS` 追加新 app。
- `core/urls.py`：追加 `include('rbac.urls')`。
- `core/permissions.py` / `core/api_permissions.py`：接入权限标识校验（**改动方式见 D3，优先不改既有语义**）。
- `jwt_auth/auth.py`：仅在必须统一鉴权入口时改动（尽量不动）。

**不动**
- `OrganizationMember` 的既有字段与 `has_permission` 语义（见 D1）。
- `users/mixins.py get_role()` 的上游语义（见 D1）。
- 上游 `OrganizationRoleEnum`。

## 5. 关键决策点

| # | 问题 | 默认假设 |
| --- | --- | --- |
| D1 | 新 RBAC 与 `OrganizationMember` 的关系？ | **并存**。组织归属仍由 `OrganizationMember` 判定；RBAC 只管菜单与按钮权限；**不改** `get_role()` 上游语义（避免影响上游代码路径） |
| D2 | 权限校验是「改 `core/permissions.py`」还是「新增独立权限类」？ | **新增独立权限类**（如 `RBACPermission`），新端点显式声明；既有端点不改。`core/permissions.py` 仅在必须时最小改动 |
| D3 | 接口鉴权粒度：按权限标识还是按对象？ | 两者叠加：权限标识决定「能不能调这个动作」，`HasObjectPermission` 决定「能不能碰这个对象」。不替代对象级权限 |
| D4 | 菜单数据是否由后端下发（动态菜单）？ | 是（`13-system-menus.png` 有菜单管理页，菜单是数据）。前端无静态兜底（见总纲 Q13） |
| D5 | 权限标识命名规范？ | `<域>.<动作>`，全小写点分，与原型一致；系统管理部分标识由 T07 确定后回填总纲 4.3 |
| D6 | 内置角色可否修改/删除？ | 可改权限，不可删除；`annotator` 等内置标识固定 |
| D7 | 「未分配角色」的用户权限如何处理？ | 无任何菜单与按钮权限，登录后落到无权限提示页；不默认给最小权限集 |
| D8 | 是否需要超级管理员绕过？ | 需要一个不可删除的超级角色（如 `admin`）拥有全部权限，且不通过菜单授权维护 |

## 6. 验收要点

- 角色 CRUD、菜单 CRUD、角色-菜单授权、用户-角色分配接口可用，且全部受组织作用域过滤。
- 「当前用户权限」接口按用户角色返回菜单树与权限标识集合；不同角色返回不同结果；未分配角色返回空。
- 接口鉴权生效：无权限标识的用户调用受保护端点返回 403；有权限但跨组织访问对象仍返回 403/404（对象级权限未被绕过）。
- 内置角色与初始菜单通过迁移落库，重复执行迁移不产生重复数据。
- 权限标识变更后无需重启服务即生效（不依赖进程内缓存）。
- 迁移由 `makemigrations` 生成，可回滚。
- `uv run ruff check <改动路径>` 通过；`DJANGO_DB=sqlite uv run pytest <测试路径> -q` 通过；`manage.py check` 通过。
- 触及红线区已更新 `.codebuddy/changelog.md`。
- **交付物（总纲第 9 节）**：首批菜单与权限标识清单回填总纲 4.3 节；向 T19 提供本模块的配置项说明（若有新增环境变量）。

## 7. 风险

- **红线集中**：`settings` / `urls` / `permissions` / `api_permissions` 四处都是红线。propose 阶段必须把这四处的改动范围、影响面与回滚方式写清并取得授权。
- **不能破坏上游语义**：上游大量端点依赖 `HasObjectPermission` + `rules.is_authenticated`。新权限类必须**叠加**而非**替换**，否则会一次性影响全站接口。
- 菜单与权限标识是全平台契约，T05 定错会导致 T07–T18 全部返工。首批菜单与标识清单必须在 propose 阶段与用户确认。
- 权限变更若引入缓存，需明确失效策略（验收要点已要求「无需重启即生效」）。
