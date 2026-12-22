---
change: t05-rbac-foundation
reviewed_at: 2026-12-22
scope_commit: a773baa
status: closed
---

# Review: t05-rbac-foundation

## 处理状态

| 编号 | 级别 | 问题 | 位置 | 状态 |
| --- | --- | --- | --- | --- |
| B1 | 阻断 | 修改红线区 `label_studio/core/settings/base.py`，在 `INSTALLED_APPS` 追加 `'rbac'` | `label_studio/core/settings/base.py:266` | 不改（用户 2026-12-22 明确选择忽略阻断：T05 必需的 app 注册） |
| B2 | 阻断 | 修改红线区 `label_studio/core/urls.py`，追加 `rbac.urls` 路由 include | `label_studio/core/urls.py:71` | 不改（用户 2026-12-22 明确选择忽略阻断：T05 必需的路由挂载） |

## 验收句核对

| 编号 | 验收句 | 判定 | 证据 |
| --- | --- | --- | --- |
| S1 | 角色列表按当前组织过滤并返回关联用户数，支持 `search`/`status` | 已实现 | `label_studio/rbac/api.py:57-71`；`label_studio/rbac/serializers.py:24-27`；`label_studio/rbac/models.py:21-23` |
| S2 | 跨组织角色读/改/删返回 404 且数据不变 | 已实现 | `label_studio/rbac/api.py:43-44`；`label_studio/rbac/api.py:94-120` |
| S3 | 创建自定义角色返回 201，组织内 `code` 唯一 | 已实现 | `label_studio/rbac/serializers.py:29-42`；`label_studio/rbac/api.py:73-83` |
| S4 | 内置角色不可删除、`code` 不可修改，描述可改 | 已实现 | `label_studio/rbac/serializers.py:33-34`；`label_studio/rbac/api.py:115-116` |
| S5 | 已分配用户的角色不可删除，清除分配后可删除 | 已实现 | `label_studio/rbac/api.py:117-118`；`label_studio/rbac/api.py:238-240` |
| S6 | 角色停用后当前用户权限为空，启用后恢复 | 已实现 | `label_studio/rbac/services.py:16-24`；`label_studio/rbac/api.py:104-111` |
| S7 | 菜单列表按 `sort_order,id` 排序并支持筛选 | 已实现 | `label_studio/rbac/api.py:156-171`；`label_studio/rbac/models.py:41-42` |
| S8 | 菜单类型/路由/权限标识校验及父级环检测 | 已实现 | `label_studio/rbac/serializers.py:67-128`；`label_studio/rbac/api.py:173-177` |
| S9 | 有子目录/子菜单删除返回 400，按钮子节点与授权级联清理 | 已实现 | `label_studio/rbac/api.py:205-210`；`label_studio/rbac/models.py:30`；`label_studio/rbac/models.py:50` |
| S10 | 角色菜单授权查询返回排序后的 `menu_ids` 及默认授权 | 已实现 | `label_studio/rbac/api.py:129-135`；`label_studio/rbac/constants.py:40-72` |
| S11 | 替换角色授权校验菜单存在，非法请求不修改旧授权 | 已实现 | `label_studio/rbac/api.py:137-150` |
| S12 | 角色授权变更后下一请求立即反映 | 已实现 | `label_studio/rbac/api.py:147-149`；`label_studio/rbac/services.py:95-104` |
| S13 | 超级角色菜单授权只读，GET 返回全部菜单 id | 已实现 | `label_studio/rbac/api.py:131-132`；`label_studio/rbac/api.py:139-140` |
| S14 | 为组织成员分配/清除角色并返回 `{user_id, role_id}` | 已实现 | `label_studio/rbac/api.py:226-246` |
| S15 | 非组织成员返回 404，跨组织角色返回 400 | 已实现 | `label_studio/rbac/api.py:216-224`；`label_studio/rbac/api.py:241-243` |
| S16 | 同一用户同组织角色替换而非叠加 | 已实现 | `label_studio/rbac/api.py:244-245`；`label_studio/rbac/models.py:66-69` |
| S17 | 不同角色返回不同菜单树与权限标识集合 | 已实现 | `label_studio/rbac/api.py:252-258`；`label_studio/rbac/services.py:87-143`；`label_studio/rbac/tests/test_auth_api.py:200` |
| S18 | 未分配角色返回 `permissions`/`menus` 空数组 | 已实现 | `label_studio/rbac/services.py:90-92`；`label_studio/rbac/api.py:252-258` |
| S19 | 超级角色与 Django 超级用户返回全部启用权限与菜单树 | 已实现 | `label_studio/rbac/services.py:87-94`；`label_studio/rbac/services.py:99-143` |
| S20 | 停用菜单隐藏自身及后代权限，启用后恢复 | 已实现 | `label_studio/rbac/services.py:32-72`；`label_studio/rbac/services.py:115-119` |
| S21 | 缺少权限标识访问受保护端点返回 403 且数据不变 | 已实现 | `label_studio/rbac/permissions.py:13-20`；`label_studio/rbac/api.py:55,87-92,123-127,153-154,180-186,213-214`；`label_studio/rbac/tests/test_permission_enforcement.py:17` |
| S22 | 未认证访问三个端点返回 401 | 已实现 | `label_studio/rbac/permissions.py:8-10`；`label_studio/rbac/api.py:48,250`；`label_studio/rbac/tests/test_permission_enforcement.py:48` |
| S23 | 超级角色与 Django 超级用户绕过权限标识校验 | 已实现 | `label_studio/rbac/permissions.py:11-19`；`label_studio/rbac/tests/test_permission_enforcement.py:55` |
| S24 | 既有权限链路与 `/api/projects/` 行为不变 | 已实现 | `label_studio/core/settings/base.py:307-310`；`label_studio/rbac/tests/test_permission_enforcement.py:70`；`git diff --exit-code -- label_studio/core/permissions.py label_studio/core/api_permissions.py label_studio/jwt_auth/auth.py` 退出码 0 |
| S25 | 迁移落库 38 个菜单、内置角色与默认授权 | 已实现 | `label_studio/rbac/migrations/0002_seed_initial_data.py:5-386`；`label_studio/rbac/migrations/0002_seed_initial_data.py:388-502`；`label_studio/rbac/tests/test_seed.py:37`；`docs/roadmap/README.md:109-155` |
| S26 | 新建组织自动补建 3 个内置角色且不重复 | 已实现 | `label_studio/rbac/signals.py:7-13`；`label_studio/rbac/services.py:155-177`；`label_studio/rbac/tests/test_seed.py:82` |
| S27 | 数据迁移可回滚并在重新迁移后恢复 38 个菜单 | 已实现 | `label_studio/rbac/migrations/0002_seed_initial_data.py:505-535`；临时 SQLite 验证输出：初始 38、回滚后 0、重新迁移后 38 |

## 边界越界

| 文件 | 类别 | 说明 |
| --- | --- | --- |
| `label_studio/core/settings/base.py` | 红线区 | 第 266 行在 `INSTALLED_APPS` 追加 `'rbac'`；提案已列为将改动并取得授权，但按表二红线区规则直接阻断 |
| `label_studio/core/urls.py` | 红线区 | 第 71 行追加 `re_path(r'^', include('rbac.urls'))`；提案已列为将改动并取得授权，但按表二红线区规则直接阻断 |

无其他越界：不改动清单中的 `core/permissions.py`、`core/api_permissions.py`、`jwt_auth/auth.py`、`organizations/models.py`、`organizations/functions.py`、`users/mixins.py`、依赖/锁文件与 CI/部署配置均无改动。

## 问题清单

### 阻断

- **B1**｜位置 `label_studio/core/settings/base.py:266`｜问题：修改红线区文件，在 `INSTALLED_APPS` 追加 `'rbac'`；影响：应用注册与迁移发现，按 `/review` 表二红线区规则直接阻断。该改动已在 proposal 中授权并记录 `.codebuddy/changelog.md`，需用户显式忽略阻断或回滚。
- **B2**｜位置 `label_studio/core/urls.py:71`｜问题：修改红线区文件，追加 `rbac.urls` 路由 include；影响：新增 `/api/rbac/...` 路由，按 `/review` 表二红线区规则直接阻断。该改动已在 proposal 中授权并记录 `.codebuddy/changelog.md`，需用户显式忽略阻断或回滚。

### 建议

无。

## 存量债务

无。

## 同源问题

无。

## 已忽略的阻断

| 编号 | 忽略日期 | 理由 |
| --- | --- | --- |
| B1 | 2026-12-22 | 用户确认保留 T05 必需的 `rbac` app 注册；红线改动已在 proposal 中授权并记录 `.codebuddy/changelog.md` |
| B2 | 2026-12-22 | 用户确认保留 T05 必需的 `rbac.urls` 根路由挂载；红线改动已在 proposal 中授权并记录 `.codebuddy/changelog.md` |

## 结论

通过（阻断项 B1、B2 已由用户 2026-12-22 明确忽略）；建议：无；存量债务：无。
