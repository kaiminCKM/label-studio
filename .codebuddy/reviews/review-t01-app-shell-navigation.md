---
change: t01-app-shell-navigation
reviewed_at: 2026-12-22
scope_commit: a773baa
status: closed
---

# Review: t01-app-shell-navigation

## 处理状态

| 编号 | 级别 | 问题 | 位置 | 状态 |
| --- | --- | --- | --- | --- |
| B1 | 阻断 | 骨架截图为必需交付物但 `docs/roadmap/screenshots/T01-骨架-*.png` 不存在，任务状态已标「已完成」 | `docs/roadmap/screenshots/` | 已修（工作区未提交） |
| B2 | 阻断 | 活动分组折叠状态在刷新时被自动展开逻辑覆盖，且默认展开使首次点击语义与规格不符 | `web/apps/labelstudio/src/components/AppShell/AppSidebar.jsx:33` | 已修（工作区未提交） |
| G1 | 建议 | 快捷键帮助 sections 常量与 `Menubar` 重复定义 | `web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:13` | 已修（工作区未提交） |

## 验收句核对

| 编号 | 验收句 | 判定 | 证据 |
| --- | --- | --- | --- |
| S1 | 全局页显示左侧五项导航、顶栏面包屑/铃铛/账号，首页高亮，骨架由 `AppShell` 实现并被 `RootPage` 引用 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppShell.jsx:28-35`、`web/apps/labelstudio/src/components/AppShell/AppSidebar.jsx:72-188`、`web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:16-118`、`web/apps/labelstudio/src/app/RootPage.jsx:8-11`；本地运行截图 `docs/roadmap/screenshots/T01-骨架-首页.png` |
| S2 | 分组展开/收起、`/projects` 展开并高亮、折叠状态 localStorage 刷新保持 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppSidebar.jsx:28-52`（挂载尊重已存状态、路径切换展开活动分组）、`AppSidebar.jsx:62-67`（切换写 localStorage）、`AppSidebar.jsx:125`（默认折叠）；本地运行 `/projects` 折叠后刷新保持折叠 |
| S3 | 整栏折叠为图标态、内容区扩展、刷新保持 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppSidebar.jsx:25`、`AppSidebar.jsx:53-61`、`AppSidebar.jsx:174-185`、`web/apps/labelstudio/src/components/AppShell/AppShell.prefix.css:26`、`AppShell.prefix.css:176` |
| S4 | 5 个既有页面路径与行为不变，`/organization` 不进一级导航，`/user/account` 由账号菜单进入 | 已实现 | `web/apps/labelstudio/src/pages/index.js:41-64`、`web/apps/labelstudio/src/utils/routeHelpers.jsx:34-53`、`web/apps/labelstudio/src/components/AppShell/AppBreadcrumbs.jsx:9-14`、`web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:67-71` |
| S5 | 四个未实现菜单进入占位页并显示 `EmptyState`「功能建设中」 | 已实现 | `web/apps/labelstudio/src/pages/index.js:65-92`、`web/apps/labelstudio/src/pages/Placeholder/PlaceholderPage.jsx:4-13`；本地运行点击「数据集交付 → 交付中心」验证 |
| S6 | `/projects/:id/data` 与 `/projects/:id/settings/*` 保留 `Menubar`、`MenubarContext` 与项目内页布局 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppShell.jsx:14-25`、`web/apps/labelstudio/src/routes/ProjectRoutes.jsx:10-14`；`Menubar/**`、`DataManager/**`、`Settings/**` 未修改 |
| S7 | `/`、`/projects`、`/models` 面包屑为「首页」「数据接入 / 项目」「模型管理 / 模型仓库」，项目内页既有层级不丢失 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppBreadcrumbs.jsx:6-24`、`AppBreadcrumbs.jsx:27-55`、`web/apps/labelstudio/src/pages/index.js:42-92`；项目内页仍走 `Menubar` 的既有 `Breadcrumbs`（`AppShell.jsx:14-25`）；本地运行截图 `docs/roadmap/screenshots/T01-骨架-项目.png` |
| S8 | 顶栏快捷键、主题切换、账号菜单可用；铃铛为无请求占位 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:43-61`、`AppTopbar.jsx:62-114`；快捷键分区改为复用 `@humansignal/app-common` 的 `HOTKEY_SECTIONS`（`AppTopbar.jsx:7`、`:14`） |
| S9 | 页面 `nav` 元数据经 `routeHelpers.jsx` 透传，导航与面包屑自动挂载 | 已实现 | `web/apps/labelstudio/src/utils/routeHelpers.jsx:35`、`web/apps/labelstudio/src/pages/index.js:17-93`、`web/apps/labelstudio/src/components/AppShell/navigation.js:14-36`、`web/apps/labelstudio/src/components/AppShell/AppBreadcrumbs.jsx:10-21` |
| S10 | 菜单项声明 `permission`（system.* 为 null），权限过滤钩子存在且默认不生效 | 已实现 | `web/apps/labelstudio/src/components/AppShell/navigation.js:11-12`、`navigation.js:15-25`、`web/apps/labelstudio/src/pages/index.js:45`、`pages/index.js:52`、`pages/index.js:60`、`pages/index.js:68`、`pages/index.js:75`、`pages/index.js:82`、`pages/index.js:89` |
| S11 | 路由切换显示统一非阻断加载过渡，唯一实现位于 `AppShell` 并被 `ProjectRoutes` 包裹 | 已实现 | `web/apps/labelstudio/src/components/AppShell/RouteTransition.jsx:7-39`、`web/apps/labelstudio/src/routes/ProjectRoutes.jsx:10-14`、`web/apps/labelstudio/src/components/AppShell/AppShell.prefix.css:267-306` |
| S12 | biome check 通过且产出 `docs/roadmap/screenshots/T01-骨架-*.png` | 已实现 | biome check 复跑通过（Checked 13 files，退出码 0）；`docs/roadmap/screenshots/T01-骨架-首页.png`、`docs/roadmap/screenshots/T01-骨架-项目.png` 已产出；`docs/roadmap/tasks/T01-前端应用骨架与导航重塑.md` 已记录验证结果 |

## 边界越界

无。本次实现文件均位于提案「将改动」清单内；未修改红线区与「不改动」清单中的文件（`Menubar/**`、`DataManager/**`、`Settings/**` 未修改）。

## 问题清单

### 阻断

- **B1**（已修）：`docs/roadmap/screenshots/` 为空，缺少规格 S12 要求的本地真实运行骨架截图 `T01-骨架-*.png`。修复：产出 `T01-骨架-首页.png`、`T01-骨架-项目.png` 并纳入验证记录与版本管理。
- **B2**（已修）：`AppSidebar.jsx:33-41` 的 effect 在挂载/刷新时无条件写回并展开活动分组，覆盖已持久化状态；默认展开使首次点击为折叠。修复：分组默认折叠，挂载时尊重已持久化状态，路径切换时展开活动分组；本地运行验证 `/projects` 折叠后刷新保持。

### 建议

**风格档**

- **G1**（已修）｜快捷键帮助 sections 常量在 `AppTopbar.jsx:13-22` 重复定义了 `Menubar.jsx:36-45` 的同一份列表｜`web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:13`｜`C14`｜改代码。修复：改为从 `@humansignal/app-common` 的 `HOTKEY_SECTIONS` 派生，`Menubar.jsx` 未修改。

**规划产物档**

无。

## 存量债务

无

## 同源问题

无

## 已忽略的阻断

无

## 结论

通过；阻断项 B1、B2 已修复，建议项 G1 已修复。
