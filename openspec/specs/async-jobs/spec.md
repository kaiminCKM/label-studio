# async-jobs Specification

## Purpose

为预标注与交付任务提供统一的异步任务底座：用一张任务表与明细表承载任务状态、进度和控制标志，以与队列解耦的分批执行器实现暂停、恢复、取消、重试与断点续跑，并提供统一的查询、控制接口与类型注册协议。

## Requirements

### Requirement: 统一任务存储

系统 MUST 以统一任务表与明细表存储所有接入异步任务框架的任务，不得为具体任务类型新增独立状态表。

#### Scenario: S1 任务记录字段完整

- **GIVEN** 已执行 `jobs` 迁移的数据库
- **WHEN** 检查任务模型与任一已创建任务的序列化结果
- **THEN** 任务记录包含 `organization`、`project`（可空）、`job_type`、`name`、`payload`、`status`、`pause_requested`、`cancel_requested`、`total_count`、`processed_count`、`succeeded_count`、`failed_count`、`execution_mode`、`error`、`rq_job_id`（可空）、`created_by`（可空）、`created_at`、`started_at`、`updated_at`、`finished_at`、`deleted_at` 字段，且接口详情返回与之一致的字段集合

#### Scenario: S2 明细记录唯一约束与默认值

- **GIVEN** 一个已创建任务
- **WHEN** 为该任务写入两条相同 `item_key` 的明细记录
- **THEN** 数据库唯一约束拒绝第二条写入；单条明细包含 `job`、`item_key`、`status`（默认 `pending`）、`attempts`（默认 `0`）、`last_error`、`created_at`、`updated_at`，且删除任务时其明细随之删除

### Requirement: 类型注册协议

系统 MUST 通过任务类型注册表声明任务类型的校验、准备、执行、结果跳转、控制权限与删除行为，任务模型本身不得内置具体类型枚举。

#### Scenario: S3 注册与重复注册校验

- **GIVEN** 任务类型注册表初始为空
- **WHEN** 注册类型 `code` 后再次注册相同 `code`
- **THEN** 第一次注册成功并可被查询；第二次注册抛出明确错误，注册表中该 `code` 的原配置保持不变

#### Scenario: S4 未注册类型或校验失败拒绝创建

- **GIVEN** 当前组织已认证用户
- **WHEN** 以未注册的 `job_type` 或不符合该类型校验规则的 `payload` 调用创建任务接口 `POST /api/jobs/`
- **THEN** 响应状态码为 400 且 `detail` 指明原因，任务表与明细表均不新增记录

### Requirement: 创建任务与执行模式

系统 MUST 在创建任务时确定执行模式：Redis 可用时入队异步执行，不可用时在请求内同步执行至终态；任务必须归属当前组织并可关联当前组织的项目。

#### Scenario: S5 异步模式创建任务

- **GIVEN** 当前组织已认证用户且 Redis 可用（队列派发可用）
- **WHEN** 以已注册类型和合法 payload 调用 `POST /api/jobs/`
- **THEN** 响应状态码为 201，任务记录 `execution_mode` 为 `async`、`status` 为 `pending`、`organization` 为当前组织、`created_by` 为当前用户，并已通过队列派发且记录 `rq_job_id`

#### Scenario: S6 同步模式创建任务

- **GIVEN** 当前组织已认证用户且 Redis 不可用（`REDIS_ENABLED=False` 或连接不可用）
- **WHEN** 以已注册类型和合法 payload 调用 `POST /api/jobs/`
- **THEN** 响应状态码为 201，任务 `execution_mode` 为 `sync`；请求返回前任务已完成执行，响应中的 `status` 为 `completed` 或 `failed`（失败时 `error` 非空），且不会因任务失败返回 500

#### Scenario: S7 项目归属校验

- **GIVEN** 当前组织已认证用户与另一组织的项目
- **WHEN** 携带不属于当前组织的 `project` 或不存在项目的 id 调用 `POST /api/jobs/`
- **THEN** 响应状态码为 400，任务表不新增记录；未携带 `project` 时创建成功且任务记录 `project` 为空

#### Scenario: S8 创建时准备明细与总数

- **GIVEN** 已注册类型的准备步骤会生成 N 条明细
- **WHEN** 创建任务调用该类型的准备步骤
- **THEN** 任务明细表恰有 N 条记录，`total_count` 等于 N；再次对同一任务调用准备步骤不会新增或重复明细，`total_count` 仍为 N

#### Scenario: S9 零明细任务直接完成

- **GIVEN** 已注册类型的准备步骤未生成任何明细
- **WHEN** 创建该任务并进入执行流程
- **THEN** 任务 `status` 为 `completed`、`total_count` 为 0、`processed_count` 为 0，且 `finished_at` 非空

### Requirement: 状态机与非法流转

任务状态 MUST 仅在合法流转集合内变化，执行模式与状态共同决定可用动作。

#### Scenario: S10 合法状态流转集合

- **GIVEN** 任务状态机定义
- **WHEN** 触发状态流转
- **THEN** 仅接受以下流转：`pending→running`（认领）、`pending→paused`（认领时已有暂停标志）、`pending→cancelled`（取消）、`running→paused`（批边界暂停）、`running→cancelled`（批边界取消）、`running→completed`、`running→failed`、`paused→pending`（恢复）、`paused→cancelled`（取消）、`failed→pending`（重试）、`cancelled→pending`（重试）、`completed→pending`（仅存在失败明细时重试）；其余流转一律被拒绝

#### Scenario: S11 非法流转返回 400 且不修改任务

- **GIVEN** 任务状态为 `completed` 且 `failed_count=0`、`paused`、`running` 或 `pending`
- **WHEN** 分别调用不适用于当前状态的控制接口（如对 `completed` 调用暂停/取消/恢复/重试，对 `paused` 调用暂停，对 `running` 调用恢复）
- **THEN** 响应状态码为 400，任务 `status`、`pause_requested`、`cancel_requested`、`finished_at` 均保持不变

#### Scenario: S12 服务端计算可用动作

- **GIVEN** 异步模式与同步模式下的各状态任务
- **WHEN** 读取任务详情
- **THEN** `allowed_actions` 与状态和模式严格对应：`pending` 异步为 `["pause","cancel"]`；`running` 异步为 `["pause","cancel"]`；`paused` 异步为 `["resume","cancel"]`；`completed` 含 `view_result`（仅 `result_url` 非空时）与 `delete`，存在失败明细时另含 `retry`；`failed` 异步为 `["retry","delete"]`；`cancelled` 异步为 `["retry","delete"]`；同步模式任务不包含 `pause`、`resume`、`cancel`、`retry`，终态仍包含 `delete`

### Requirement: 分批执行与断点续跑

执行器 MUST 按类型声明的批大小逐批处理待处理明细，在批次边界检查暂停与取消标志，按批更新进度计数，且同一任务只能被一个执行者认领。

#### Scenario: S13 分批执行与进度计数

- **GIVEN** 异步任务拥有 5 条 `pending` 明细且该类型批大小为 2
- **WHEN** 执行器运行至任务结束
- **THEN** 类型批量处理回调被调用 3 次且每批明细数依次为 2、2、1；每批处理完后任务 `processed_count` 等于 `succeeded_count + failed_count` 且与已进入终态的明细数一致；`progress_percent` 为 `processed_count / total_count * 100` 向下取整（`total_count=0` 时未完成取 0、完成取 100）

#### Scenario: S14 暂停在批次边界生效

- **GIVEN** `running` 任务拥有多条待处理明细，当前批次结束后仍有未处理明细
- **WHEN** 用户调用暂停接口后执行器仍处于当前批次
- **THEN** 暂停接口写入 `pause_requested=True` 且响应中任务 `status` 仍为 `running`；当前批次处理完后任务转为 `paused`，不再取新批次，已完成明细保持 `succeeded`，`processed_count` 等于已完成明细数

#### Scenario: S15 未开始时暂停直接进入暂停态

- **GIVEN** `pending` 任务已被写入 `pause_requested=True`
- **WHEN** 执行者认领该任务
- **THEN** 任务直接转为 `paused`，不调用类型的批量处理回调，`processed_count` 为 0，`started_at` 与已处理明细数满足认领后再暂停的语义（不存在已处理明细）

#### Scenario: S16 恢复从断点继续且不重复处理

- **GIVEN** 一个 `paused` 任务已有部分明细为 `succeeded`、其余为 `pending`
- **WHEN** 调用恢复接口并完成后续执行
- **THEN** 任务清除 `pause_requested` 并回到 `pending`，经认领进入 `running`；后续执行只处理 `pending` 明细，已 `succeeded` 明细的 `attempts` 与 `last_error` 不变，批量处理回调收到的明细不包含已成功明细

#### Scenario: S17 取消在批次边界停止并保留部分结果

- **GIVEN** `running` 任务拥有多条待处理明细
- **WHEN** 用户调用取消接口且当前批次尚未结束
- **THEN** 任务写入 `cancel_requested=True`；当前批次处理完后任务转为 `cancelled`，不再处理剩余 `pending` 明细，已成功明细与 `processed_count` 保留，`finished_at` 非空

#### Scenario: S18 单条失败隔离与全失败判定

- **GIVEN** 类型批量处理回调对部分明细返回失败结果，或对全部明细返回失败结果
- **WHEN** 执行器完成全部批次
- **THEN** 失败明细记录 `status=failed`、`attempts` 加 1、`last_error` 非空，同批其他明细按各自结果写入且不因单条失败中止；部分失败时任务 `status=completed` 且 `failed_count>0`；全部明细失败时任务 `status=failed` 且 `error` 非空

#### Scenario: S19 执行异常中止任务

- **GIVEN** 类型批量处理回调抛出未捕获异常
- **WHEN** 执行器捕获该异常
- **THEN** 任务转为 `failed`、`error` 非空、`finished_at` 非空；此前已成功明细保持 `succeeded`，未处理明细保持 `pending`，任务可被重试

#### Scenario: S20 并发认领仅一个执行者成功

- **GIVEN** 同一 `pending` 或待继续任务被两个执行者先后认领
- **WHEN** 两个执行者各自尝试条件更新认领任务
- **THEN** 仅第一个认领返回成功并执行，第二个认领返回失败且不调用类型批量处理回调、不修改任务与明细

### Requirement: 重试与软删除

任务控制 MUST 支持按范围重试未完成或失败明细，以及仅对终态任务执行软删除并触发类型清理钩子。

#### Scenario: S21 默认重试处理未完成与失败明细

- **GIVEN** `failed` 或 `cancelled` 任务同时存在 `succeeded`、`failed`、`pending` 明细
- **WHEN** 不带参数调用 `POST /api/jobs/<id>/retry/`
- **THEN** 失败与待处理明细被重置为 `pending`（`failed` 明细保留原 `attempts` 并在下次执行时递增），`succeeded` 明细保持不变；任务转为 `pending` 并重新派发，`finished_at` 清空

#### Scenario: S22 仅重试失败明细

- **GIVEN** `failed` 任务或存在失败明细的 `completed` 任务，其全部明细均已尝试（无 `pending` 明细）
- **WHEN** 携带 `{"scope": "failed_only"}` 调用 `POST /api/jobs/<id>/retry/`
- **THEN** 仅 `failed` 明细被重置为 `pending`，`succeeded` 明细保持不变；任务转为 `pending` 并重新派发；若任务仍存在 `pending` 明细则响应 400 且不修改任何明细

#### Scenario: S23 不可重试状态拒绝

- **GIVEN** 任务状态为 `pending`、`running`、`paused` 或 `completed` 且 `failed_count=0`
- **WHEN** 调用重试接口
- **THEN** 响应状态码为 400，任务与明细记录均不变化

#### Scenario: S24 终态任务软删除

- **GIVEN** 任务状态为 `completed`、`failed` 或 `cancelled`
- **WHEN** 调用 `DELETE /api/jobs/<id>/`
- **THEN** 响应状态码为 204，任务记录保留且 `deleted_at` 非空；任务列表不再返回该任务；详情、控制与重试接口对该任务返回 404；再次删除返回 404

#### Scenario: S25 非终态任务拒绝删除

- **GIVEN** 任务状态为 `pending`、`running` 或 `paused`
- **WHEN** 调用删除接口
- **THEN** 响应状态码为 400 且 `detail` 要求先取消任务，任务记录 `status`、`cancel_requested`、`deleted_at` 均不变化

#### Scenario: S26 删除触发类型清理钩子

- **GIVEN** 已注册类型声明了删除钩子，另一已注册类型未声明删除钩子
- **WHEN** 分别删除两个类型的终态任务成功
- **THEN** 声明钩子的任务调用删除钩子恰好一次且参数为被删任务；未声明钩子的任务删除成功且不执行任何清理回调

### Requirement: 同步模式能力降级

同步模式下不存在可被外部控制的中途执行，系统 MUST 明确拒绝执行控制类操作而非静默成功。

#### Scenario: S27 同步模式控制接口明确拒绝

- **GIVEN** `execution_mode` 为 `sync` 的任意状态任务
- **WHEN** 调用暂停、恢复、取消或重试接口
- **THEN** 响应状态码为 400 且 `detail` 明确指出同步模式不支持该操作；任务 `status`、`pause_requested`、`cancel_requested`、`finished_at` 不变化；同步模式任务的 `allowed_actions` 不包含 `pause`、`resume`、`cancel`、`retry`

### Requirement: 任务查询、作用域与结果跳转

系统 MUST 提供按组织与项目作用域过滤的任务列表与详情查询，返回进度、错误摘要、可用动作与结果跳转地址。

#### Scenario: S28 列表与详情的组织作用域

- **GIVEN** 当前组织任务、其他组织任务与已软删除任务
- **WHEN** 当前组织已认证用户请求 `GET /api/jobs/` 与 `GET /api/jobs/<id>/`
- **THEN** 列表仅返回当前组织且 `deleted_at` 为空的任务；详情对其他组织任务返回 404；详情对带有 `project` 且当前用户无该项目访问权限的任务返回 404

#### Scenario: S29 列表筛选、排序与分页

- **GIVEN** 当前组织存在多种类型、状态、项目与创建时间的任务
- **WHEN** 请求 `GET /api/jobs/` 并传入 `job_type`、`status`（支持逗号分隔多个状态）、`project`、`created_from`、`created_to`、`page`、`page_size`
- **THEN** 返回结果同时满足全部传入筛选条件并按 `created_at` 降序、`id` 降序排列；响应为分页结构 `{count, next, previous, results}`，`page_size` 默认 20、最大 100，非法分页参数按 DRF 分页规则处理

#### Scenario: S30 详情进度与计数一致性

- **GIVEN** 任意任务
- **WHEN** 请求 `GET /api/jobs/<id>/`
- **THEN** 响应包含 `total_count`、`processed_count`、`succeeded_count`、`failed_count`、`progress_percent`、`error`、`pause_requested`、`cancel_requested`、`execution_mode`、`allowed_actions`、`result_url` 与时间戳字段；计数始终满足 `processed_count = succeeded_count + failed_count` 且与明细状态统计一致，`progress_percent` 按 S13 规则计算

#### Scenario: S31 结果跳转地址规则

- **GIVEN** 已注册类型声明了结果跳转规则，另一已注册类型未声明结果跳转规则
- **WHEN** 分别读取 `completed` 任务、`failed`/`cancelled`/未终态任务与未声明规则类型的 `completed` 任务详情
- **THEN** 声明规则类型的 `completed` 任务 `result_url` 为该类型规则生成的地址且 `allowed_actions` 包含 `view_result`；未终态或失败/取消任务 `result_url` 为空且 `allowed_actions` 不包含 `view_result`；未声明规则类型的任务 `result_url` 为空

### Requirement: 任务控制权限

控制类接口 MUST 校验当前用户对任务所属组织具备该任务类型注册的 `control_permission` 标识，超级用户与超级角色按既有 RBAC 规则放行。

#### Scenario: S32 缺少控制权限返回 403

- **GIVEN** 已注册类型的 `control_permission` 为某 RBAC 权限标识，当前用户在该组织不具备该标识且非超级角色/超级用户
- **WHEN** 调用该类型任务的暂停、恢复、取消、重试或删除接口
- **THEN** 响应状态码为 403，任务状态、标志与 `deleted_at` 均不变化；拥有该标识的用户或组织超级角色/超级用户调用同一接口不再返回 403

### Requirement: 失效任务健康检查

系统 MUST 在读取任务时对异步模式的非终态任务执行健康检查，将队列任务丢失、队列状态失败或心跳超时的任务标记为失败，且不得误伤同步模式或终态任务。

#### Scenario: S33 队列任务丢失或失败时标记任务失败

- **GIVEN** Redis 可用、`execution_mode=async` 且状态为 `pending`/`running` 的任务，其 `rq_job_id` 对应的队列任务处于 `failed`/`stopped`/`canceled`，或在超过宽限期后不存在于队列
- **WHEN** 请求任务列表或任务详情
- **THEN** 该任务在响应前被置为 `failed`、`finished_at` 非空、`error` 非空，响应中的状态为 `failed`

#### Scenario: S34 心跳超时标记任务失败

- **GIVEN** `execution_mode=async` 且状态为 `pending` 或 `running` 的任务，其 `updated_at` 早于心跳超时阈值
- **WHEN** 请求任务列表或任务详情
- **THEN** 该任务被置为 `failed`、`finished_at` 非空、`error` 非空，原已完成明细保持 `succeeded`

#### Scenario: S35 健康检查不误伤同步与终态任务

- **GIVEN** `execution_mode=sync` 的任务（`rq_job_id` 为空）与异步模式已处于 `completed`/`failed`/`cancelled` 的任务
- **WHEN** 请求任务列表或任务详情
- **THEN** 这些任务的状态、`error` 与 `finished_at` 不被健康检查修改

### Requirement: 文档回填与未验证标注

统一任务模型落地后 MUST 将跨任务共享契约回填到总纲，并对本地无法验证的真异步能力逐项标注原因与验证步骤。

#### Scenario: S36 总纲 4.5 回填统一任务契约

- **GIVEN** `docs/roadmaps/maizhishu/README.md` 4.5 节仍为 T06 占位说明
- **WHEN** 完成本变更的文档回填任务
- **THEN** 4.5 节包含统一任务表与明细表字段、任务状态机与合法流转、`allowed_actions` 与同步模式降级口径、`/api/jobs/...` 接口契约、结果跳转规则、任务类型注册协议，以及启用 Redis 与消费 `default` 队列的 rqworker 运行前置说明

#### Scenario: S37 红线记录与未验证项标注

- **GIVEN** 本变更触及红线区且本地无 Redis/worker/PostgreSQL 环境
- **WHEN** 变更收尾
- **THEN** `.codebuddy/changelog.md` 包含本次红线区改动的五段式记录（依据、范围、改动内容、影响范围与兼容性、验证）；验收记录与交付说明中逐项列出「RQ 入队与 worker 消费、多 worker 并发防护、worker 被杀后的恢复、PostgreSQL 迁移与查询表现」的未验证原因与验证步骤，未将未验证项记为通过
