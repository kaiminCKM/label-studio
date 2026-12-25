# app-shell-navigation Specification

## Purpose

应用骨架与导航能力为迈智数平台前端提供统一的页面外壳：左侧固定一级导航、顶栏面包屑与账号区域、全局页与项目内页布局变体、可扩展的页面注册元数据、未实现功能的占位页以及统一路由加载过渡。所有后续前端页面挂载在这套骨架上，同时保证既有页面与项目内页路由行为不回归。

## Requirements

### Requirement: 全局页面骨架

主应用在全局页面 MUST 展示左侧固定一级导航与顶栏，并按当前路由高亮对应导航项。

#### Scenario: S1 全局页显示新骨架

- **GIVEN** 用户已登录并打开 `/`
- **WHEN** 页面加载完成
- **THEN** 页面可见左侧固定一级导航五项「首页」「数据接入」「模型管理」「数据集交付」「系统管理」，以及顶栏面包屑、铃铛占位与账号区域
- **AND** 「首页」处于当前高亮状态
- **AND** 骨架实现位于 `web/apps/labelstudio/src/components/AppShell/`，并由 `web/apps/labelstudio/src/app/RootPage.jsx` 引用

#### Scenario: S2 分组菜单展开与收起

- **GIVEN** 用户位于任一全局页面
- **WHEN** 点击「数据接入」分组标题
- **THEN** 分组展开并显示子项「项目」，再次点击后折叠隐藏
- **AND** 进入 `/projects` 时对应分组展开且「项目」高亮
- **AND** 分组折叠状态在 `web/apps/labelstudio/src/components/AppShell/` 中按分组标识写入 localStorage，刷新后保持

#### Scenario: S3 整栏折叠与持久化

- **GIVEN** 全局页左侧导航处于展开状态
- **WHEN** 点击侧栏底部「收起菜单」
- **THEN** 左侧导航收为图标态且内容区宽度相应扩展，再次点击可恢复
- **AND** 整栏折叠状态写入 localStorage，刷新后保持；实现位于 `web/apps/labelstudio/src/components/AppShell/`

### Requirement: 现有页面路由兼容

新骨架启用后，现有 5 个页面 MUST 保持原有路径、标题与路由行为不变，项目内页 MUST 保留现有项目上下文。

#### Scenario: S4 现有页面路由行为不变

- **GIVEN** 新骨架已切换到 `RootPage.jsx`
- **WHEN** 依次访问 `/`、`/projects`、`/models`、`/organization`、`/user/account`
- **THEN** 5 个页面均正常渲染，路径与改动前一致
- **AND** `web/apps/labelstudio/src/pages/index.js` 仍注册 `HomePage`、`ProjectsPage`、`OrganizationPage`、`ModelsPage`、`AccountSettingsPage` 五个页面
- **AND** `/organization` 保持路由可达但不出现在左侧一级导航；`/user/account` 仅通过账号菜单进入

#### Scenario: S5 未实现菜单进入占位页

- **GIVEN** 新骨架已启用且数据集交付、系统管理子项尚未实现
- **WHEN** 点击「数据集交付 → 交付中心」或「系统管理 → 用户管理 / 角色管理 / 菜单管理」
- **THEN** 路由分别进入 `/deliveries`、`/system/users`、`/system/roles`、`/system/menus`
- **AND** 内容区显示 `EmptyState` 且标题为「功能建设中」，不落入 `RouteWithStaticFallback` 的静态内容兜底
- **AND** 占位页实现位于 `web/apps/labelstudio/src/pages/Placeholder/` 且在 `web/apps/labelstudio/src/pages/index.js` 注册

#### Scenario: S6 项目内页布局变体保留项目上下文

- **GIVEN** 用户进入某项目 `/projects/:id/data` 或 `/projects/:id/settings/*`
- **WHEN** 路由渲染
- **THEN** 保留现有 `Menubar` 项目上下文顶栏，`MenubarContext` 可用，页面注入的上下文按钮/属性正常显示
- **AND** 数据管理页与设置页正常挂载，`RouteWithStaticFallback` 静态兜底行为不变
- **AND** 项目内页内部布局文件（`web/apps/labelstudio/src/components/Menubar/**`、`web/apps/labelstudio/src/pages/DataManager/**`、`web/apps/labelstudio/src/pages/Settings/**`）未被修改

### Requirement: 顶栏与面包屑

顶栏 MUST 根据路由展示「分组 / 页面」面包屑，并保留现有顶栏功能入口。

#### Scenario: S7 顶栏面包屑随路由更新

- **GIVEN** 新骨架已启用
- **WHEN** 依次访问 `/`、`/projects`、`/models`
- **THEN** 顶栏面包屑分别显示「首页」、「数据接入 / 项目」、「模型管理 / 模型仓库」
- **AND** 面包屑数据来自 `RoutesProvider` 推导结果，页面对象标题与分组信息在 `web/apps/labelstudio/src/pages/index.js` 可查
- **AND** 进入项目内页时既有项目名称等面包屑层级不丢失

#### Scenario: S8 顶栏既有功能保留与铃铛占位

- **GIVEN** 用户位于全局页面
- **WHEN** 使用顶栏右侧区域
- **THEN** 快捷键按钮可打开快捷键帮助对话框，主题切换可切换浅色/深色，账号菜单包含跳转 `/user/account` 的 Account & Settings 与 Log out
- **AND** 铃铛按钮为占位入口，不请求任务中心接口，点击不产生错误或白屏

### Requirement: 页面注册元数据

页面注册表 MUST 支持声明所属一级导航、面包屑标题与权限标识，新页面仅需在注册表补充元数据即可挂载到导航与面包屑。

#### Scenario: S9 页面导航元数据透传

- **GIVEN** 页面对象在 `web/apps/labelstudio/src/pages/index.js` 中声明所属分组、标题与权限标识
- **WHEN** 页面注册表转换逻辑与 `web/apps/labelstudio/src/utils/routeHelpers.jsx` 处理页面注册表
- **THEN** 该页面自动出现在对应一级导航分组下并生成对应面包屑，无需修改 `AppShell` 布局组件
- **AND** `routeHelpers.jsx` 透传元数据字段，且现有 `path`、`title`、`exact`、`routes`、`component`、`layout` 字段处理行为不变
- **AND** 新增占位页与现有页面均通过该机制挂载，证明机制可用

#### Scenario: S10 权限标识占位与过滤钩子

- **GIVEN** 导航配置位于 `web/apps/labelstudio/src/components/AppShell/`
- **WHEN** 渲染左侧一级导航
- **THEN** 每个菜单项声明 `permission` 字段，已登记标识取自 `docs/roadmaps/maizhishu/README.md` 第 4.3 节，未登记的 `system.*` 项为 `null` 并由 T07 回填
- **AND** 权限过滤钩子存在但默认不生效，所有菜单项可见且可点击
- **AND** 后续接入权限过滤时无需改动侧栏布局组件

### Requirement: 路由加载过渡

路由切换 MUST 有统一的加载过渡，不得出现无反馈白屏或每页各自实现过渡。

#### Scenario: S11 路由切换统一加载过渡

- **GIVEN** 新骨架已启用
- **WHEN** 路由切换或页面异步加载中
- **THEN** 内容区显示统一加载过渡（进度条或骨架屏/Spinner），页面内容就绪后自动消失且不出现整页阻断交互的遮罩
- **AND** 过渡组件只有一个实现并位于 `web/apps/labelstudio/src/components/AppShell/`，由 `web/apps/labelstudio/src/routes/ProjectRoutes.jsx` 统一包裹

### Requirement: 静态检查与交付物

本次改动 MUST 通过改动范围静态检查并产出本地真实运行界面截图。

#### Scenario: S12 静态检查与骨架截图交付

- **GIVEN** T01 改动完成
- **WHEN** 执行 `cd web && bunx biome check <改动路径>`
- **THEN** 命令退出码为 0，无 lint 错误
- **AND** `docs/roadmaps/maizhishu/screenshots/` 下存在至少一张 `T01-骨架-*.png` 本地真实运行界面截图，截图显示左侧一级导航与顶栏面包屑/铃铛/账号区域
