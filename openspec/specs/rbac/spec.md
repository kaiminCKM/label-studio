# rbac Specification

## Purpose

为迈智数平台提供基于角色的动态菜单、按钮级权限与接口同步鉴权能力：以组织级角色绑定平台菜单，向当前用户下发可访问菜单树与权限标识集合，并在接口侧按权限标识拦截未授权请求。

## Requirements

### Requirement: 角色管理与组织作用域

系统 SHALL 提供当前组织内的角色列表、创建、详情、编辑、删除接口；每个组织初始包含内置角色 `admin`、`manager`、`annotator`。角色数据 MUST 按当前登录用户的 `active_organization` 过滤，跨组织角色 MUST 视为不存在。角色接口要求权限标识：列表与详情 `roles.view`，创建 `roles.create`，编辑 `roles.change`，删除 `roles.delete`。

#### Scenario: S1 角色列表按当前组织过滤并返回关联用户数

- **GIVEN** 组织 A 有内置角色 `admin`（已分配给 1 个用户）、`manager`、`annotator`，组织 B 存在独立角色记录
- **WHEN** 具备 `roles.view` 的组织 A 用户请求 `GET /api/rbac/roles/`
- **THEN** 返回 200，响应体为数组且仅包含组织 A 的 3 个角色，每个元素包含 `id`、`name`、`code`、`description`、`is_builtin`、`is_super`、`status`、`user_count` 字段
- **AND** 组织 A `admin` 的 `is_builtin` 为 `true`、`is_super` 为 `true`、`user_count` 为 `1`；组织 B 的角色 `id` 不在返回数组中
- **AND** 传入查询参数 `search=manager` 时只返回 `name` 或 `code` 包含该子串的角色；传入 `status=disabled` 时只返回停用角色

#### Scenario: S2 跨组织角色不可读改删

- **GIVEN** 组织 A 用户具备 `roles.view`、`roles.change`、`roles.delete`，组织 B 存在角色 R
- **WHEN** 该用户请求 `GET /api/rbac/roles/<R.id>/`、`PATCH /api/rbac/roles/<R.id>/` 或 `DELETE /api/rbac/roles/<R.id>/`
- **THEN** 三次请求均返回 404
- **AND** 角色 R 的名称、状态与存在性在请求后保持不变

#### Scenario: S3 创建自定义角色并校验组织内标识唯一

- **GIVEN** 组织 A 用户具备 `roles.create`
- **WHEN** 该用户向 `POST /api/rbac/roles/` 提交 `{"name": "质检员", "code": "qa", "description": "负责质检", "status": "enabled"}`
- **THEN** 返回 201，响应体 `code` 为 `"qa"`、`name` 为 `"质检员"`、`is_builtin` 为 `false`、`is_super` 为 `false`，之后 `GET /api/rbac/roles/` 可见该角色
- **AND** 在同一组织再次提交 `code` 为 `"qa"` 的请求返回 400 且不新增角色；在另一组织提交 `code` 为 `"qa"` 返回 201

#### Scenario: S4 内置角色不可删除且标识不可修改

- **GIVEN** 组织 A 中存在内置角色 `manager`，用户具备 `roles.change` 与 `roles.delete`
- **WHEN** 该用户发送 `DELETE /api/rbac/roles/<manager.id>/`
- **THEN** 返回 400，`GET /api/rbac/roles/` 中仍存在该角色
- **AND** 当该用户发送 `PATCH /api/rbac/roles/<manager.id>/` 且请求体包含与 `manager` 不同的 `code` 时，返回 400 且 `code` 仍为 `"manager"`
- **AND** 同一内置角色仅修改 `description` 时返回 200 且 `description` 更新为新值

#### Scenario: S5 已分配用户的角色不可删除

- **GIVEN** 组织 A 存在自定义角色 Q，且组织 A 成员 U 被分配了角色 Q
- **WHEN** 具备 `roles.delete` 的用户请求 `DELETE /api/rbac/roles/<Q.id>/`
- **THEN** 返回 400，角色 Q 仍可被 `GET /api/rbac/roles/<Q.id>/` 查询到
- **AND** 通过 `PUT /api/rbac/users/<U.id>/role/` 传入 `{"role_id": null}` 清除分配后，再次 `DELETE /api/rbac/roles/<Q.id>/` 返回 204 且 `GET /api/rbac/roles/<Q.id>/` 返回 404

#### Scenario: S6 角色停用后不再授予菜单与权限

- **GIVEN** 组织 A 用户 U 已分配 `manager` 角色且此前调用 `GET /api/rbac/my/permissions/` 返回非空 `permissions`
- **WHEN** 具备 `roles.change` 的用户请求 `PATCH /api/rbac/roles/<manager.id>/`，请求体为 `{"status": "disabled"}`
- **THEN** 该请求返回 200 且角色 `status` 为 `"disabled"`
- **AND** U 再次调用 `GET /api/rbac/my/permissions/` 返回 200 且 `permissions` 与 `menus` 均为空数组
- **AND** 将 `status` 改回 `"enabled"` 后，U 再次调用 `GET /api/rbac/my/permissions/` 恢复为非空

### Requirement: 菜单管理（平台全局目录）

系统 SHALL 提供平台全局菜单目录的列表、创建、详情、编辑、删除接口。菜单 MUST 支持 `directory`（目录）、`menu`（菜单）、`button`（按钮）三种类型，并包含 `name`、`parent_id`、`icon`、`route`、`permission_code`、`sort_order`、`status` 字段。菜单接口要求权限标识：列表与详情 `menus.view`，创建 `menus.create`，编辑 `menus.change`，删除 `menus.delete`。

#### Scenario: S7 菜单列表按排序号升序并支持筛选

- **GIVEN** 数据库已落库初始菜单，具备 `menus.view` 的用户
- **WHEN** 该用户请求 `GET /api/rbac/menus/`
- **THEN** 返回 200，响应体为数组，元素按 `sort_order` 升序排列、`sort_order` 相同时按 `id` 升序排列，首元素 `name` 为 `"首页"`、`menu_type` 为 `"menu"`、`route` 为 `"/"`、`permission_code` 为 `"dashboard.view"`
- **AND** 请求 `GET /api/rbac/menus/?menu_type=button` 时返回的全部元素 `menu_type` 均为 `"button"`
- **AND** 请求 `GET /api/rbac/menus/?search=projects` 时返回的每个元素至少在 `name`、`permission_code`、`route` 之一中包含 `"projects"`

#### Scenario: S8 新增与编辑菜单的类型/路由/权限标识约束

- **GIVEN** 具备 `menus.create` 与 `menus.change` 的用户
- **WHEN** 向 `POST /api/rbac/menus/` 提交 `{"name": "导出记录", "menu_type": "menu", "parent_id": <交付中心.id>, "route": "/deliveries/exports", "permission_code": "deliveries.exports.view", "sort_order": 43, "status": "enabled"}`
- **THEN** 返回 201 且响应含上述字段与其新 `id`
- **AND** 提交 `menu_type` 为 `"directory"` 且 `permission_code` 非空的请求返回 400；提交 `menu_type` 为 `"menu"` 且 `route` 为空或 `permission_code` 为空的请求返回 400；提交重复的 `permission_code` 返回 400；提交不存在的 `parent_id` 返回 400
- **AND** 通过 `PATCH /api/rbac/menus/<新菜单.id>/` 将 `parent_id` 设为该菜单自身或其任一后代时返回 400 且 `parent_id` 保持不变

#### Scenario: S9 菜单删除的树形约束与授权清理

- **GIVEN** 菜单目录「数据接入」下存在子菜单「项目」，且「项目」已关联到 `manager` 角色的菜单授权
- **WHEN** 具备 `menus.delete` 的用户请求 `DELETE /api/rbac/menus/<数据接入.id>/`
- **THEN** 返回 400，且「数据接入」与「项目」仍可被 `GET /api/rbac/menus/` 查询到
- **AND** 当该用户请求 `DELETE /api/rbac/menus/<项目.id>/` 时返回 204，随后 `GET /api/rbac/menus/` 不再包含「项目」及其子按钮，且 `GET /api/rbac/roles/<manager.id>/menus/` 的 `menu_ids` 不再包含被删除的菜单 id

### Requirement: 角色-菜单授权

系统 SHALL 提供角色菜单授权的查询与整体替换接口，请求路径为 `GET/PUT /api/rbac/roles/<id>/menus/`。授权接口要求权限标识 `roles.assign_permissions`。角色 MUST 归属当前组织，跨组织角色返回 404。超级角色的菜单授权不可修改。

#### Scenario: S10 查询角色已授权菜单集合

- **GIVEN** 组织 A 的内置角色 `manager` 与 `annotator` 已由初始数据授予默认菜单，用户具备 `roles.assign_permissions`
- **WHEN** 该用户请求 `GET /api/rbac/roles/<manager.id>/menus/`
- **THEN** 返回 200 且响应体包含 `role_id` 等于 `manager.id` 与按升序排列的 `menu_ids` 数组
- **AND** `menu_ids` 包含首页、数据接入目录、项目菜单及项目下全部 13 个按钮对应的菜单 id，不包含模型管理、数据集交付、系统管理下任何菜单 id
- **AND** 请求 `GET /api/rbac/roles/<annotator.id>/menus/` 返回的 `menu_ids` 包含首页、数据接入目录、项目菜单、`tasks.view` 对应按钮与 `annotations.view/create/change/delete` 对应按钮，不包含 `projects.create` 对应按钮

#### Scenario: S11 替换角色菜单授权并校验菜单存在

- **GIVEN** 组织 A 角色 `annotator` 已有一组授权，具备 `roles.assign_permissions` 的用户
- **WHEN** 该用户向 `PUT /api/rbac/roles/<annotator.id>/menus/` 提交 `{"menu_ids": [<首页.id>, <项目.id>]}`
- **THEN** 返回 200，响应 `role_id` 为 `annotator.id`，`menu_ids` 为升序去重后的 `[首页.id, 项目.id]`
- **AND** 再次 `GET` 该路径返回相同的 `menu_ids`
- **AND** 提交包含不存在菜单 id 的 `{"menu_ids": [<首页.id>, 999999]}` 时返回 400，且后续 `GET` 仍返回上一次成功保存的 `menu_ids`

#### Scenario: S12 角色授权变更即时生效且无需重启

- **GIVEN** 组织 A 用户 U 被分配 `annotator` 角色，且 U 调用 `GET /api/rbac/my/permissions/` 返回的 `permissions` 含 `"tasks.view"` 不含 `"roles.view"`
- **WHEN** 具备 `roles.assign_permissions` 的用户请求 `PUT /api/rbac/roles/<annotator.id>/menus/`，将 `menu_ids` 调整为仅包含首页与角色管理菜单（`roles.view` 所属菜单）
- **THEN** 该 `PUT` 返回 200
- **AND** 同一进程内 U 下一次调用 `GET /api/rbac/my/permissions/` 返回 200，`permissions` 含 `"dashboard.view"` 与 `"roles.view"`，且不再含 `"tasks.view"` 与 `"projects.view"`

#### Scenario: S13 超级角色菜单授权只读

- **GIVEN** 组织 A 内置超级角色 `admin` 与完整初始菜单集合，具备 `roles.assign_permissions` 的用户
- **WHEN** 该用户请求 `GET /api/rbac/roles/<admin.id>/menus/`
- **THEN** 返回 200，`menu_ids` 为全部当前菜单 id 的升序数组
- **AND** 该用户向 `PUT /api/rbac/roles/<admin.id>/menus/` 提交 `{"menu_ids": [<首页.id>]}` 时返回 400，且再次 `GET` 仍返回全部菜单 id

### Requirement: 用户-角色分配

系统 SHALL 提供当前组织成员的角色查询与替换接口 `GET/PUT /api/rbac/users/<id>/role/`。查询要求权限标识 `users.view`，替换要求权限标识 `users.assign_role`。同一用户在同一组织 MUST 至多有一个角色；`role_id` 为 `null` 表示未分配。目标用户 MUST 是当前组织的未删除成员，角色 MUST 属于当前组织。

#### Scenario: S14 为组织成员分配与清除角色

- **GIVEN** 组织 A 的未删除成员 U 尚无角色，组织 A 存在自定义角色 Q（含 `projects.view` 授权），操作者具备 `users.view` 与 `users.assign_role`
- **WHEN** 操作者请求 `PUT /api/rbac/users/<U.id>/role/` 提交 `{"role_id": Q.id}`
- **THEN** 返回 200 且响应体为 `{"user_id": U.id, "role_id": Q.id}`
- **AND** `GET /api/rbac/users/<U.id>/role/` 返回 200 且 `role_id` 为 `Q.id`
- **AND** U 调用 `GET /api/rbac/my/permissions/` 的 `permissions` 包含 `"projects.view"`
- **AND** 操作者再次 `PUT` 提交 `{"role_id": null}` 返回 200 且 `GET` 返回 `role_id` 为 `null`，U 的 `GET /api/rbac/my/permissions/` 返回 `permissions` 与 `menus` 均为空数组

#### Scenario: S15 不能给非成员分配角色或使用其他组织角色

- **GIVEN** 组织 A 操作者具备 `users.assign_role`；用户 X 仅为组织 B 成员；组织 B 存在角色 R_B；组织 A 的成员 U
- **WHEN** 操作者请求 `PUT /api/rbac/users/<X.id>/role/` 提交 `{"role_id": <组织A角色.id>}`
- **THEN** 返回 404，且 `GET /api/rbac/users/<X.id>/role/` 返回 404
- **AND** 当操作者请求 `PUT /api/rbac/users/<U.id>/role/` 提交 `{"role_id": R_B.id}` 时返回 400，且 U 的角色保持请求前的值

#### Scenario: S16 重复分配替换而非叠加

- **GIVEN** 组织 A 成员 U 当前角色为 Q1
- **WHEN** 具备 `users.assign_role` 的用户请求 `PUT /api/rbac/users/<U.id>/role/` 提交 `{"role_id": Q2.id}`
- **THEN** 返回 200 且 `role_id` 为 `Q2.id`
- **AND** U 调用 `GET /api/rbac/my/permissions/` 返回的权限集合仅反映 Q2 的授权，不包含仅属于 Q1 的权限标识

### Requirement: 当前用户权限查询

系统 SHALL 提供 `GET /api/rbac/my/permissions/`，仅要求已认证，返回当前用户在 `active_organization` 下的权限标识集合 `permissions` 与可导航菜单树 `menus`。菜单树 MUST 仅包含 `directory` 与 `menu` 类型节点，按 `sort_order`、`id` 升序排列，并包含被授权节点的启用祖先节点。被停用节点及其后代 MUST 不授予权限标识且不出现在菜单树中。权限变更 MUST 在下一次请求立即反映，不依赖服务重启。

#### Scenario: S17 不同角色返回不同菜单树与权限标识集合

- **GIVEN** 组织 A 中用户 M 分配 `manager`、用户 N 分配 `annotator`、操作者使用初始授权数据
- **WHEN** M 与 N 分别请求 `GET /api/rbac/my/permissions/`
- **THEN** 两次请求均返回 200，响应体均含 `permissions` 字符串数组与 `menus` 数组
- **AND** M 的 `permissions` 与 N 的 `permissions` 不相同，M 的 `permissions` 含 `"projects.create"` 与 `"storages.manage"`，N 的 `permissions` 含 `"annotations.create"` 且不含 `"projects.create"`
- **AND** M 的 `menus` 中含 `menu_type` 为 `"directory"` 的「数据接入」节点且其 `children` 含「项目」菜单节点，任一节点 `menu_type` 均不为 `"button"`

#### Scenario: S18 未分配角色返回空集合

- **GIVEN** 组织 A 的未删除成员 U 未分配任何角色
- **WHEN** U 请求 `GET /api/rbac/my/permissions/`
- **THEN** 返回 200，响应体为 `{"permissions": [], "menus": []}`

#### Scenario: S19 超级角色与超级用户返回全部启用菜单与权限标识

- **GIVEN** 组织 A 中存在 `admin` 角色用户与 Django `is_superuser=True` 用户；初始菜单全部启用
- **WHEN** 其中任一用户请求 `GET /api/rbac/my/permissions/`
- **THEN** 返回 200，`permissions` 为全部启用菜单中非空 `permission_code` 的升序去重数组，元素个数为 34（38 个初始菜单中 4 个目录无权限标识）
- **AND** `menus` 含全部启用的顶层目录/菜单节点，且任一节点 `menu_type` 均不为 `"button"`

#### Scenario: S20 停用菜单隐藏自身及后代权限

- **GIVEN** 组织 A 用户 M 分配 `manager`，具备 `menus.change` 的操作者
- **WHEN** 操作者请求 `PATCH /api/rbac/menus/<项目菜单.id>/` 提交 `{"status": "disabled"}`
- **THEN** 该请求返回 200
- **AND** M 再次请求 `GET /api/rbac/my/permissions/` 返回 200，`menus` 中不含「项目」节点，且 `permissions` 不含 `"projects.view"`、`"projects.create"`、`"tasks.view"`、`"annotations.view"`、`"prelabel.run"`、`"storages.manage"`
- **AND** M 的 `permissions` 仍包含 `"dashboard.view"`；将「项目」改回 `"enabled"` 后 M 的上述权限恢复

### Requirement: 接口权限校验

新增的 RBAC 端点 MUST 在接口侧按权限标识校验：用户权限标识集合不含当前端点所需标识时返回 403，未认证时返回 401。拥有启用超级角色 `admin` 或 Django `is_superuser=True` 的用户 MUST 绕过权限标识校验。本次变更 MUST NOT 修改既有上游端点的权限行为与默认权限类。

#### Scenario: S21 无权限标识访问受保护端点返回 403

- **GIVEN** 组织 A 中分配 `annotator` 角色的用户 A（`permissions` 含 `tasks.view` 与 `annotations.*`，不含 `roles.*`、`menus.*`、`users.*`）
- **WHEN** A 请求 `GET /api/rbac/roles/`、`POST /api/rbac/roles/`、`GET /api/rbac/menus/`、`PUT /api/rbac/roles/<角色.id>/menus/` 与 `PUT /api/rbac/users/<用户.id>/role/`
- **THEN** 上述请求均返回 403，且数据库角色、菜单、授权与用户角色分配记录数量与请求前一致

#### Scenario: S22 未认证访问返回 401

- **GIVEN** 未携带认证信息的客户端
- **WHEN** 客户端请求 `GET /api/rbac/roles/`、`GET /api/rbac/menus/` 或 `GET /api/rbac/my/permissions/`
- **THEN** 三次请求均返回 401

#### Scenario: S23 超级角色与 Django 超级用户绕过权限标识校验

- **GIVEN** 组织 A 中分配 `admin` 角色的用户 A，以及 `is_superuser=True` 的用户 S
- **WHEN** A 或 S 请求 `GET /api/rbac/roles/`、`GET /api/rbac/menus/`、`GET /api/rbac/users/<成员.id>/role/` 与 `GET /api/rbac/roles/<manager.id>/menus/`
- **THEN** 上述请求均返回 200，不返回 403

#### Scenario: S24 既有权限链路与上游端点保持不变

- **GIVEN** 应用完成本次变更并可正常启动
- **WHEN** 检查 `label_studio/core/permissions.py`、`label_studio/core/api_permissions.py`、`label_studio/jwt_auth/auth.py` 与 `label_studio/core/settings/base.py` 的 `DEFAULT_PERMISSION_CLASSES`
- **THEN** 前三个文件内容与变更前一致（`git diff --` 输出为空）
- **AND** `DEFAULT_PERMISSION_CLASSES` 仍为 `['core.api_permissions.HasObjectPermission', 'rest_framework.permissions.IsAuthenticated']` 且未追加 RBAC 权限类
- **AND** 组织 A 中未分配任何 RBAC 角色的已认证用户请求既有端点 `GET /api/projects/` 返回 200 而非 403

### Requirement: 内置角色与初始菜单迁移

系统 SHALL 通过 Django 迁移落库初始菜单（提案列出的 38 项）与每个已存在组织的内置角色 `admin`、`manager`、`annotator` 及其默认授权。数据落库 MUST 幂等；新建组织 MUST 自动补建 3 个内置角色。迁移 MUST 可反向回滚并可在回滚后重新向前迁移恢复初始数据。

#### Scenario: S25 迁移落库内置角色、初始菜单与默认授权

- **GIVEN** 执行 `migrate` 后的数据库，存在至少一个组织
- **WHEN** 通过 `GET /api/rbac/menus/` 与 `GET /api/rbac/roles/` 查询（使用超级用户）
- **THEN** 菜单总数为 38，全部 `status` 为 `"enabled"`，`permission_code` 非空值互不重复，且包含 `dashboard.view`、`projects.create`、`prelabel.run`、`storages.manage`、`models.view`、`models.manage`、`deliveries.view`、`deliveries.create`、`deliveries.download`、`users.view`、`users.assign_role`、`roles.assign_permissions`、`menus.view` 等标识
- **AND** 每个组织恰有 3 个内置角色，`code` 分别为 `admin`、`manager`、`annotator`，`is_builtin` 为 `true`，仅 `admin` 的 `is_super` 为 `true`
- **AND** `manager` 默认授权为首页、数据接入目录、项目菜单及其 13 个按钮；`annotator` 默认授权为首页、数据接入目录、项目菜单、`tasks.view`、`annotations.view/create/change/delete`；`admin` 无角色-菜单授权记录

#### Scenario: S26 新建组织自动补建内置角色且不重复

- **GIVEN** 应用已完成迁移并运行
- **WHEN** 通过组织创建入口或 `Organization.objects.create(title="新组织", created_by=<用户>)` 创建组织
- **THEN** 新组织存在 `admin`、`manager`、`annotator` 三个内置角色，各 1 条
- **AND** 再次对该组织执行内置角色补建逻辑后，`roles` 中该组织的内置角色数量仍为 3

#### Scenario: S27 数据迁移回滚后可重新迁移

- **GIVEN** 已执行全部迁移且已有 38 个初始菜单与各组织内置角色
- **WHEN** 执行 `python label_studio/manage.py migrate rbac 0001` 回滚初始数据迁移，随后再执行 `python label_studio/manage.py migrate rbac`
- **THEN** 重新迁移后菜单数量恢复为 38，各组织内置角色数量恢复为 3，且不会产生重复 `permission_code` 或重复内置角色
