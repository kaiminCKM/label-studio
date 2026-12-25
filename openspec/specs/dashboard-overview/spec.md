# dashboard-overview Specification

## Purpose

首页平台概览看板为当前组织提供统一、可验证的项目与任务运营视图，集中呈现任务完成情况、近期任务活动、应用资产占用和新增任务趋势，帮助用户从首页进入项目处理流程，而不改变既有项目与权限契约。

## Requirements

### Requirement: 组织作用域的看板指标

系统 SHALL 仅基于当前用户的 `active_organization` 和该组织的可见项目计算首页指标，不得把其他组织的项目、任务或应用文件计入结果。

#### Scenario: S1 返回当前组织的四项指标

- **GIVEN** 当前用户已认证并具有当前组织的 `dashboard.view` 权限，当前组织有项目和任务
- **WHEN** 用户请求 `GET /api/projects/dashboard/`
- **THEN** 响应 `200` 且包含 `metrics.project_count`、`metrics.task_count`、`metrics.completed_task_count`、`metrics.completion_rate`、`metrics.storage_bytes` 和 `metrics.storage_file_count`
- **AND** `metrics.completed_task_count` 等于可见项目下 `Task.is_labeled=True` 的任务数量，`metrics.completion_rate` 等于完成数除以任务总数后乘以 100

#### Scenario: S2 排除其他组织数据

- **GIVEN** 数据库中存在当前组织和其他组织的项目、任务及文件资产，当前用户的 `active_organization` 为当前组织
- **WHEN** 用户请求 `GET /api/projects/dashboard/`
- **THEN** `metrics.project_count`、`metrics.task_count`、`metrics.completed_task_count`、`metrics.storage_bytes` 和 `metrics.storage_file_count` 不包含其他组织的数据
- **AND** `recent_projects` 和 `task_trend` 不包含其他组织项目下的数据

#### Scenario: S3 零任务组织返回零完成率

- **GIVEN** 当前组织没有任务或所有可见项目的任务总数为零
- **WHEN** 用户请求 `GET /api/projects/dashboard/`
- **THEN** `metrics.task_count` 和 `metrics.completed_task_count` 为 `0`，`metrics.completion_rate` 为 `0`
- **AND** 接口返回 `200` 而不是除零错误

### Requirement: 近期活跃项目统计

系统 SHALL 将近期活跃定义为项目下至少一条任务的 `updated_at` 位于当前时间前 `14×24` 小时至当前时间的项目，并 SHALL 使用任务活动而不是项目配置更新时间。

#### Scenario: S4 统计近十四天有任务活动的项目

- **GIVEN** 当前组织有三个可见项目，其中两个项目各有一条任务的 `updated_at` 在最近 `14×24` 小时内，另一个项目的所有任务更新时间早于该窗口
- **WHEN** 用户请求看板接口
- **THEN** `metrics.active_project_count` 为 `2`
- **AND** 每个项目最多为近期活跃计数贡献一次

#### Scenario: S5 忽略项目配置更新时间

- **GIVEN** 项目自身 `updated_at` 在最近 `14×24` 小时内，但项目下所有任务的 `updated_at` 均早于该窗口
- **WHEN** 用户请求看板接口
- **THEN** 该项目不计入 `metrics.active_project_count`

### Requirement: 最近项目与状态展示

系统 SHALL 返回按创建时间倒序排列的最近六个可见项目，并 SHALL 为每个项目返回任务数量、完成任务数量、完成率和由任务统计推导的状态。

#### Scenario: S6 返回最近六个项目

- **GIVEN** 当前组织有超过六个可见项目，且项目均属于当前用户的组织作用域
- **WHEN** 用户请求看板接口
- **THEN** `recent_projects` 最多包含六条记录，并按项目创建时间从新到旧排列
- **AND** 每条记录包含 `id`、`title`、`task_count`、`completed_task_count`、`completion_rate`、`status` 和 `color`

#### Scenario: S7 推导待标注状态

- **GIVEN** 项目的任务总数为 `0`，或任务总数大于 `0` 且完成任务数为 `0`
- **WHEN** 看板生成该项目记录
- **THEN** 该记录的 `status` 为 `待标注`
- **AND** `completion_rate` 为 `0`

#### Scenario: S8 推导进行中状态

- **GIVEN** 项目的完成任务数大于 `0` 且小于任务总数
- **WHEN** 看板生成该项目记录
- **THEN** 该记录的 `status` 为 `进行中`
- **AND** `completion_rate` 大于 `0` 且小于 `100`

#### Scenario: S9 推导已完成状态

- **GIVEN** 项目的任务总数大于 `0` 且所有任务均为 `is_labeled=True`
- **WHEN** 看板生成该项目记录
- **THEN** 该记录的 `status` 为 `已完成`
- **AND** `completion_rate` 为 `100`

### Requirement: 十四天新增任务趋势

系统 SHALL 返回包含当前 UTC 日期在内的连续十四个日期桶，按任务 `created_at` 统计新增任务，缺失日期的数量 SHALL 为 `0`。

#### Scenario: S10 返回连续十四个日期桶

- **GIVEN** 当前组织在十四天窗口内只有部分日期创建了任务
- **WHEN** 用户请求看板接口
- **THEN** `task_trend` 恰好包含十四项，每项包含 ISO 日期格式的 `date` 和整数 `count`
- **AND** 日期从当前 UTC 日期向前连续排列十四天，缺失日期的 `count` 为 `0`

#### Scenario: S11 趋势只统计当前组织新增任务

- **GIVEN** 当前组织和其他组织在同一个 UTC 日期都有新建任务
- **WHEN** 用户请求看板接口
- **THEN** 对应日期的 `task_trend.count` 只包含当前组织可见项目下的任务
- **AND** 已有任务后续发生更新时间变化不会改变其新增任务日期桶

### Requirement: 应用资产存储占用

系统 SHALL 使用上传文件、导出快照和转换格式产物写入时记录的字节大小计算存储占用，并 SHALL 不依赖首页请求时的目录扫描或远端对象逐条查询。

#### Scenario: S12 聚合三类应用资产

- **GIVEN** 当前组织存在已记录大小的上传文件、导出快照和转换格式产物，其他组织也存在文件资产
- **WHEN** 用户请求看板接口
- **THEN** `metrics.storage_bytes` 等于当前组织三类资产 `file_size` 的总和
- **AND** `metrics.storage_file_count` 等于当前组织三类资产记录数量，不包含其他组织资产

#### Scenario: S13 资产写入后记录大小

- **GIVEN** 用户成功上传文件、生成导出快照或生成转换格式产物
- **WHEN** 文件写入完成并保存对应业务记录
- **THEN** 对应记录的 `file_size` 等于写入文件的字节数且为非负整数
- **AND** 现有上传文件 API 对外的 `size` 字段保持可读取，不因内部字段新增而改变既有响应语义

#### Scenario: S14 历史资产回填

- **GIVEN** 迁移前已有上传、导出或转换格式记录，部分关联文件可访问，部分文件不可访问
- **WHEN** 执行 T08 数据迁移
- **THEN** 可访问文件的 `file_size` 被回填为文件实际字节数
- **AND** 不可访问文件的 `file_size` 为 `0` 并产生可检索的日志记录，迁移不因单个文件失败而中断

### Requirement: 看板权限与错误边界

系统 SHALL 保护看板聚合接口，未认证或无 `dashboard.view` 权限的请求 SHALL 不获得看板聚合数据。

#### Scenario: S15 无权限请求被拒绝

- **GIVEN** 用户已认证但不具有当前组织的 `dashboard.view` 权限
- **WHEN** 用户请求 `GET /api/projects/dashboard/`
- **THEN** 响应状态为 `403`
- **AND** 响应体不包含 `metrics`、`recent_projects` 或 `task_trend`

#### Scenario: S16 未认证请求被拒绝

- **GIVEN** 请求没有已认证用户
- **WHEN** 请求 `GET /api/projects/dashboard/`
- **THEN** 响应状态为 `401` 或仓库现有认证机制对应的未认证错误状态
- **AND** 响应体不包含看板聚合数据

### Requirement: 首页看板呈现与交互

首页 SHALL 使用看板接口展示原型要求的指标卡、最近项目表、趋势图、空态和页面操作，并 SHALL 使用 T04 提供的语言与格式化能力。

#### Scenario: S17 展示非空看板

- **GIVEN** 看板接口返回非零指标、最近项目记录和十四天趋势数据
- **WHEN** 用户打开 `/`
- **THEN** 页面显示项目总数、任务总数、整体完成率和存储占用四张指标卡
- **AND** 页面显示最近项目表列“项目名称、数据量、标注进度、状态、操作”，以及“近 14 天新增任务”柱状图

#### Scenario: S18 首页操作跳转

- **GIVEN** 用户已打开首页看板
- **WHEN** 用户点击“查看全部项目”或“新建标注项目”
- **THEN** 前者进入 `/projects`，后者打开现有新建项目流程
- **AND** 首页路由仍为 `/`

#### Scenario: S19 空数据态

- **GIVEN** 看板接口返回零项目和十四个零值趋势桶
- **WHEN** 用户打开 `/`
- **THEN** 四张指标卡显示零值，最近项目区域显示包含创建入口的 `EmptyState`
- **AND** 趋势图保留十四个日期桶并显示零值空图状态

#### Scenario: S20 国际化与主题

- **GIVEN** T04 已提供中文和 English 的语言切换及格式化能力
- **WHEN** 用户在首页切换语言或浅色/深色主题
- **THEN** 首页文案、日期、数字、百分比和文件大小随当前语言格式化，图表柱和进度条使用语义主题 token
- **AND** 页面不引入新的 i18n 依赖或硬编码颜色
