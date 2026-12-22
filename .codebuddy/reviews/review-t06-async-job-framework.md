---
change: t06-async-job-framework
reviewed_at: 2026-12-22
scope_commit: a773baa
status: closed
---

# Review: t06-async-job-framework

`status` 取值：`open`（存在待处理项）、`closed`（全部已修或不改）、`archived`（已归档）。归档后的报告不再修改。

## 处理状态

| 编号 | 级别 | 问题 | 位置 | 状态 |
| --- | --- | --- | --- | --- |
| B1 | 阻断 | 修改红线区 `label_studio/core/settings/base.py`，在 `INSTALLED_APPS` 末尾追加 `'jobs'` | `label_studio/core/settings/base.py:267` | 不改（用户 2026-12-22 明确选择忽略阻断：T06 必需的 app 注册） |
| B2 | 阻断 | 修改红线区 `label_studio/core/urls.py`，追加 `jobs.urls` 根路由 include | `label_studio/core/urls.py:72` | 不改（用户 2026-12-22 明确选择忽略阻断：T06 必需的路由挂载） |
| G1 | 建议 | 新增测试辅助文件 `tests/conftest.py`、`tests/helpers.py` 未在 `tasks.md` 或 `.codebuddy/changelog.md` 登记 | `label_studio/jobs/tests/conftest.py:1`、`label_studio/jobs/tests/helpers.py:1` | 已修（未提交；已在 `tasks.md` 补登记） |

级别取值：`阻断`（硬伤档，命中即阻断）、`建议`（风格档或规划产物档，单独存在不阻断）、`存量债务`（范围外或存量代码，只记账）。
编号前缀取值：阻断 `B<n>`、建议 `G<n>`、存量债务 `D<n>`；禁止用 `S<n>` / `M<n>`（规格场景已占用）。
状态取值：`待处理`、`已修（<commit>）`、`不改（<具体理由>）`。「不改」必须写具体理由，不接受「后续优化」。

## 验收句核对

| 编号 | 验收句 | 判定 | 证据 |
| --- | --- | --- | --- |
| S1 | 任务记录字段完整且详情返回一致字段集合 | 已实现 | `label_studio/jobs/models.py:9-43`；`label_studio/jobs/serializers.py:49-73`；`label_studio/jobs/migrations/0001_initial.py:19-103` |
| S2 | 明细唯一约束、默认值与级联删除 | 已实现 | `label_studio/jobs/models.py:57-72`；`label_studio/jobs/migrations/0001_initial.py:104-171` |
| S3 | 注册后可查询、重复注册报错且保留原配置 | 已实现 | `label_studio/jobs/registry.py:32-48`；`label_studio/jobs/tests/test_registry.py:16-27` |
| S4 | 未注册类型/校验失败返回 400 且不落库 | 已实现 | `label_studio/jobs/services.py:60-76`；`label_studio/jobs/api.py:39-46`；`label_studio/jobs/tests/test_create_api.py:37-64` |
| S5 | 异步模式创建返回 pending 并记录 rq_job_id | 已实现 | `label_studio/jobs/services.py:77-98`；`label_studio/jobs/dispatch.py:15-36`；`label_studio/jobs/tests/test_create_api.py:92-122` |
| S6 | 同步模式请求内执行至终态且失败不返回 500 | 已实现 | `label_studio/jobs/services.py:87-98`；`label_studio/jobs/dispatch.py:19-36`；`label_studio/jobs/tests/test_create_api.py:125-162` |
| S7 | 项目归属校验与缺省 project 为空 | 已实现 | `label_studio/jobs/services.py:47-53,64,77-86`；`label_studio/jobs/tests/test_create_api.py:67-89` |
| S8 | 准备明细生成 N 条与 total_count 一致且幂等 | 已实现 | `label_studio/jobs/engine.py:21-31`；`label_studio/jobs/services.py:87-96`；`label_studio/jobs/tests/test_create_api.py:165-186` |
| S9 | 零明细任务直接 completed 且计数为 0 | 已实现 | `label_studio/jobs/engine.py:102-117`；`label_studio/jobs/services.py:93-95`；`label_studio/jobs/tests/test_create_api.py:189-206` |
| S10 | 合法状态流转集合与非法流转拒绝 | 已实现 | `label_studio/jobs/state_machine.py:14-31`；`label_studio/jobs/tests/test_state_machine.py:28-39`；运行时流转见 `label_studio/jobs/services.py:183-246,256-282`、`label_studio/jobs/engine.py:34-48,178-204` |
| S11 | 非法状态控制返回 400 且不改任务 | 已实现 | `label_studio/jobs/services.py:183-193,201-208,220-246,256-260`；`label_studio/jobs/tests/test_control_api.py:52-71,91-100` |
| S12 | `allowed_actions` 按状态与执行模式计算 | 已实现 | `label_studio/jobs/state_machine.py:34-53`；`label_studio/jobs/serializers.py:81-87`；`label_studio/jobs/tests/test_state_machine.py:42-69` |
| S13 | 分批执行、进度计数与百分比规则 | 已实现 | `label_studio/jobs/engine.py:61-83,120-158`；`label_studio/jobs/state_machine.py:56-61`；`label_studio/jobs/tests/test_engine.py:52-69` |
| S14 | 暂停在批次边界生效且保留已完成明细 | 已实现 | `label_studio/jobs/services.py:179-194`；`label_studio/jobs/engine.py:61-72`；`label_studio/jobs/tests/test_engine.py:72-108` |
| S15 | pending 带暂停标志时直接 paused 且不处理明细 | 已实现 | `label_studio/jobs/engine.py:34-48`；`label_studio/jobs/tests/test_engine.py:111-121` |
| S16 | 恢复清标志、回 pending 且只处理未完成明细 | 已实现 | `label_studio/jobs/services.py:197-212`；`label_studio/jobs/engine.py:73`；`label_studio/jobs/tests/test_engine.py:97-108` |
| S17 | 取消在批次边界停止并保留部分结果 | 已实现 | `label_studio/jobs/services.py:220-241`；`label_studio/jobs/engine.py:67-69`；`label_studio/jobs/tests/test_engine.py:124-142` |
| S18 | 单条失败隔离、部分失败 completed、全失败 failed | 已实现 | `label_studio/jobs/engine.py:120-175`；`label_studio/jobs/tests/test_engine.py:145-184` |
| S19 | 回调异常置 failed 且保留已完成与待处理明细 | 已实现 | `label_studio/jobs/engine.py:77-83,192-204`；`label_studio/jobs/tests/test_engine.py:187-210` |
| S20 | 并发认领仅一个成功 | 已实现 | `label_studio/jobs/engine.py:34-48,51-53`；`label_studio/jobs/tests/test_engine.py:213-222` |
| S21 | 默认重试复位失败/待处理明细并重新派发 | 已实现 | `label_studio/jobs/services.py:250-286`；`label_studio/jobs/tests/test_retry_delete.py:52-90` |
| S22 | `failed_only` 仅复位失败明细且含 pending 时 400 | 已实现 | `label_studio/jobs/services.py:254-282`；`label_studio/jobs/tests/test_retry_delete.py:93-136` |
| S23 | 不可重试状态返回 400 且不改记录 | 已实现 | `label_studio/jobs/services.py:256-260`；`label_studio/jobs/tests/test_retry_delete.py:139-150` |
| S24 | 终态任务软删除并隐藏、控制与重试 404 | 已实现 | `label_studio/jobs/services.py:289-310`；`label_studio/jobs/api.py:58-63`；`label_studio/jobs/tests/test_retry_delete.py:167-184` |
| S25 | 非终态删除返回 400 并提示先取消 | 已实现 | `label_studio/jobs/services.py:292-293`；`label_studio/jobs/constants.py:48`；`label_studio/jobs/tests/test_retry_delete.py:187-201` |
| S26 | 删除钩子调用一次、无钩子正常、异常不阻塞 | 已实现 | `label_studio/jobs/services.py:304-309`；`label_studio/jobs/tests/test_retry_delete.py:204-232` |
| S27 | 同步模式控制接口明确 400 且可用动作剔除控制项 | 已实现 | `label_studio/jobs/services.py:174-176,179-286`；`label_studio/jobs/state_machine.py:34-53`；`label_studio/jobs/tests/test_control_api.py:130-152`；`label_studio/jobs/tests/test_retry_delete.py:153-164` |
| S28 | 列表与详情按组织/软删除/项目权限过滤 | 已实现 | `label_studio/jobs/services.py:101-126`；`label_studio/jobs/tests/test_query_api.py:38-80` |
| S29 | 列表筛选、排序与 DRF 分页 | 已实现 | `label_studio/jobs/services.py:129-166`；`label_studio/jobs/api.py:13-16,26-37`；`label_studio/jobs/tests/test_query_api.py:83-149` |
| S30 | 详情字段齐全、计数一致、进度按规则计算 | 已实现 | `label_studio/jobs/serializers.py:49-76`；`label_studio/jobs/state_machine.py:56-61`；`label_studio/jobs/tests/test_query_api.py:152-255` |
| S31 | `result_url` 与 `view_result` 仅 completed 且有规则时返回 | 已实现 | `label_studio/jobs/serializers.py:14-25,78-87`；`label_studio/jobs/state_machine.py:43-48`；`label_studio/jobs/tests/test_query_api.py:202-227` |
| S32 | 控制接口校验类型 `control_permission`，缺权限 403 | 已实现 | `label_studio/jobs/permissions.py:7-16`；`label_studio/jobs/services.py:169-171`；`label_studio/jobs/tests/test_control_api.py:155-173`；`label_studio/jobs/tests/test_retry_delete.py:244-254` |
| S33 | 队列任务丢失/失败/超宽限期 not found 标记 failed | 已实现 | `label_studio/jobs/health.py:28-65,80-97`；`label_studio/jobs/api.py:32-36,49-56`；`label_studio/jobs/tests/test_health.py:27-72` |
| S34 | 心跳超时标记 failed 且保留已完成明细 | 已实现 | `label_studio/jobs/health.py:62-65,80-97`；`label_studio/jobs/tests/test_health.py:93-117,129-176` |
| S35 | 同步任务、终态任务与无 rq_job_id 任务不被误伤 | 已实现 | `label_studio/jobs/health.py:36-44,88-93`；`label_studio/jobs/tests/test_health.py:141-161` |
| S36 | 总纲 4.5 回填任务契约与 rqworker 运行前置 | 已实现 | `docs/roadmap/README.md:164-199` |
| S37 | 变更记录五段式记录与未验证项原因/步骤标注 | 已实现 | `.codebuddy/changelog.md:52-64`；`openspec/changes/t06-async-job-framework/tasks.md:116-131` |

## 边界越界

| 文件 | 类别 | 说明 |
| --- | --- | --- |
| `label_studio/core/settings/base.py` | 红线区 | 第 267 行在 `INSTALLED_APPS` 末尾追加 `'jobs'`；提案已列为将改动并取得授权，但按表二红线区规则直接阻断 |
| `label_studio/core/urls.py` | 红线区 | 第 72 行追加 `re_path(r'^', include('jobs.urls'))`；提案已列为将改动并取得授权，但按表二红线区规则直接阻断 |

无其他越界：`label_studio/jobs/**`、`docs/roadmap/README.md`、`.codebuddy/changelog.md`、`openspec/changes/t06-async-job-framework/**` 均在提案「将改动」清单内；不改动清单中的既有业务状态表、`core/redis.py`、`core/job_deduplication.py`、`core/permissions.py`、`core/api_permissions.py`、`jwt_auth/auth.py`、`rbac/**`、依赖/锁文件、前端与部署配置均无本次改动。

## 问题清单

### 阻断

- **B1**｜位置 `label_studio/core/settings/base.py:267`｜问题：修改红线区文件，在 `INSTALLED_APPS` 追加 `'jobs'`；影响：应用注册与迁移发现，按 `/review` 表二红线区规则直接阻断。该改动已在 proposal 中授权并记录 `.codebuddy/changelog.md`，需用户显式忽略阻断或回滚。
- **B2**｜位置 `label_studio/core/urls.py:72`｜问题：修改红线区文件，追加 `jobs.urls` 路由 include；影响：新增 `/api/jobs/...` 路由挂载，按 `/review` 表二红线区规则直接阻断。该改动已在 proposal 中授权并记录 `.codebuddy/changelog.md`，需用户显式忽略阻断或回滚。

### 建议

**风格档**

无。

**规划产物档**

- **G1**｜新增测试辅助文件 `label_studio/jobs/tests/conftest.py`、`label_studio/jobs/tests/helpers.py` 未在 `tasks.md` 或 `.codebuddy/changelog.md` 中登记｜`label_studio/jobs/tests/conftest.py:1`、`label_studio/jobs/tests/helpers.py:1`｜`C17`｜补登记

## 存量债务

无。

## 同源问题

无。

## 已忽略的阻断

| 编号 | 忽略日期 | 理由 |
| --- | --- | --- |
| B1 | 2026-12-22 | 用户明确选择忽略阻断：T06 必需的 `jobs` app 注册；改动已在 proposal 中授权并记录 `.codebuddy/changelog.md` |
| B2 | 2026-12-22 | 用户明确选择忽略阻断：T06 必需的 `jobs.urls` 根路由挂载；改动已在 proposal 中授权并记录 `.codebuddy/changelog.md` |

## 结论

通过（阻断项 B1、B2 已由用户 2026-12-22 明确忽略）；建议：G1（已修）；存量债务：无。
