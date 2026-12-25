# theme-unification Specification

## Purpose

深浅色主题统一能力为迈智数平台提供与原型一致的账号下拉主题切换入口（浅色 / 深色 / 跟随系统）、根级主题应用与首屏防闪烁、跨设备用户偏好同步，以及深色语义 token 与现有页面深色可读性保障。后续任务新增页面直接复用同一套主题机制与语义 token，不再各自维护主题状态或硬编码浅色。

## Requirements

### Requirement: 账号下拉主题二级菜单

全局顶栏与项目内页顶栏的账号下拉 SHALL 提供与原型一致的 `主题 >` 二级子菜单，选项为浅色、深色、跟随系统；两处顶栏 MUST 不再渲染独立的 `ThemeToggle` 按钮，`@humansignal/ui` 既有 `ThemeToggle` 组件与导出保持不变。

#### Scenario: S1 两处账号下拉均含主题子菜单且移除独立按钮

- **GIVEN** 读取 `web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx` 与 `web/apps/labelstudio/src/components/Menubar/Menubar.jsx`
- **WHEN** 检查账号下拉内容与顶栏按钮
- **THEN** 两个文件均渲染来自 `web/apps/labelstudio/src/components/AccountMenu/` 的主题子菜单组件，子菜单项标签为「主题」，展开后包含标签「浅色」「深色」「跟随系统」三个选项
- **AND** 两个文件中不再出现渲染 `ThemeToggle` 的引用；`web/libs/ui/src/lib/ThemeToggle/ThemeToggle.tsx` 与 `web/libs/ui/src/index.ts` 中 `ThemeToggle` 导出保持存在

#### Scenario: S2 主题选项选中态与切换生效

- **GIVEN** 本地偏好为 `Light`（或 `Dark`、`Auto`）
- **WHEN** 展开账号下拉的 `主题` 子菜单并点击「深色」
- **THEN** 子菜单中与当前偏好对应的选项带有选中态（`aria-checked="true"` 或等价选中属性），其余选项不带选中态
- **AND** 点击后 `window.localStorage.getItem("preferred-color-scheme")` 为 `Dark`，`document.documentElement.getAttribute("data-color-scheme")` 为 `dark`，`useTokenColor` 消费的 `themeAtom` 为 `Dark`，且账号下拉关闭
- **AND** 选择「浅色」写入 `Light` 并应用 `light`，选择「跟随系统」写入 `Auto` 并应用系统当前配色

### Requirement: 根级主题应用与跟随系统

主题应用 MUST 由挂载在应用根部的控制器统一处理（覆盖 `AppShell` 与 `Menubar` 两条布局分支），不得依赖下拉菜单或按钮挂载；「跟随系统」MUST 实时响应 `prefers-color-scheme` 变化，并在卸载时清理监听；本地持久化键与协议 MUST 保持不变。

#### Scenario: S3 根级主题控制器独立于菜单挂载

- **GIVEN** 读取 `web/apps/labelstudio/src/app/RootPage.jsx` 与 `web/apps/labelstudio/src/components/Theme/` 下的主题控制器
- **WHEN** 在全局页面 `/` 与项目内页 `/projects/:id/data` 加载应用
- **THEN** 两个页面均通过 `RootPage.jsx` 挂载同一根级主题控制器，两个页面的 `document.documentElement.getAttribute("data-color-scheme")` 均被设为当前应用主题（`light` 或 `dark`）
- **AND** 本地偏好键仍为 `preferred-color-scheme`，仅接受和写入 `Light`、`Dark`、`Auto` 三个值，`data-color-scheme` 属性值仍为小写 `light` 或 `dark`

#### Scenario: S4 跟随系统实时响应配色变化

- **GIVEN** 本地偏好为 `Auto`
- **WHEN** 系统配色从 light 切换到 dark（`matchMedia("(prefers-color-scheme: dark)")` 触发 change）
- **THEN** `document.documentElement.getAttribute("data-color-scheme")` 实时变为 `dark`，`themeAtom` 变为 `Dark`，无需刷新页面或重新打开账号菜单
- **AND** 切换本地偏好为 `Light` 后再触发同一系统变化，应用主题仍保持 `light`；控制器卸载时移除 `matchMedia` 监听

### Requirement: 首屏主题无闪烁

页面文档 MUST 在应用脚本执行前根据本地偏好与系统配色设置 `data-color-scheme`，深色偏好或系统深色下首次绘制不出现浅色闪烁。

#### Scenario: S5 首屏绘制前设置主题属性

- **GIVEN** 读取 `web/apps/labelstudio/src/index.html`
- **WHEN** 检查文档脚本顺序
- **THEN** `index.html` 中在主模块脚本之前存在同步内联脚本，读取 `localStorage` 的 `preferred-color-scheme` 并在值为 `Auto` 或缺失时按 `matchMedia("(prefers-color-scheme: dark)")` 解析，随后设置 `document.documentElement` 的 `data-color-scheme` 属性（`light` 或 `dark`），脚本读取本地存储失败时仍可回退到系统配色而不抛错
- **AND** 本地设置 `preferred-color-scheme=Dark` 后刷新任意页面，首次绘制时 `data-color-scheme` 已为 `dark`，不出现浅色闪屏

### Requirement: 通用用户偏好后端同步

后端 MUST 提供当前登录用户偏好的读取与按字段部分更新接口，持久化为用户级 JSON 偏好；前端 MUST 在登录后按「服务端值优先、本地值兜底」策略同步，并在请求失败时回退本地、不阻断主题切换与使用。

#### Scenario: S6 用户偏好接口读写、部分更新与校验

- **GIVEN** 已登录用户访问 `/api/current-user/preferences`（路由声明在 `label_studio/users/urls.py`，处理类位于 `label_studio/users/api.py`），用户模型存在 `preferences` JSONField（`label_studio/users/models.py` 与对应迁移文件）
- **WHEN** 依次执行 `GET /api/current-user/preferences`、`PATCH` 提交 `{"theme":"dark"}`、再次 `GET`、再 `PATCH` 提交 `{"theme":"blue"}` 与 `{"unknown":"x"}`
- **THEN** 首次 `GET` 返回 200 与 `{}`；`PATCH {"theme":"dark"}` 返回 200 与 `{"theme":"dark"}`；再次 `GET` 返回 200 与 `{"theme":"dark"}`
- **AND** `PATCH {"theme":"blue"}` 与 `PATCH {"unknown":"x"}` 均返回 400 且不修改已存偏好；未登录访问上述两个方法返回 401 或 403
- **AND** 已存在其他偏好键时，`PATCH {"theme":"light"}` 仅更新 `theme`，保留其他已存键

#### Scenario: S7 前端同步策略与失败回退

- **GIVEN** `web/apps/labelstudio/src/config/ApiConfig.js` 声明偏好读写端点，`web/apps/labelstudio/src/components/Theme/` 的主题控制器在用户加载后请求偏好
- **WHEN** 已登录用户打开应用且接口返回 `{"theme":"dark"}`，以及随后用户在菜单选择「浅色」
- **THEN** 首次加载后本地偏好与 `data-color-scheme` 被服务端值更新为 `Dark` 与 `dark`，同时写回 `localStorage` 的 `preferred-color-scheme`
- **AND** 用户选择「浅色」时立即写入本地并应用，随后发出 `PATCH /api/current-user/preferences` 请求体 `theme` 值为 `light`（映射 `Light→light`、`Dark→dark`、`Auto→system`）
- **AND** 当 GET 返回 `{}` 或 GET/PATCH 请求失败（网络错误或非 2xx）时，界面保持本地偏好、不抛出未捕获异常、不阻止主题选择与后续操作

### Requirement: 深色 token 与对比度修复

深色主色文本与深色组件表面层级 MUST 修正到可访问且层级清晰；token 产物 MUST 由 `design-tokens.json` 重新生成，不得手改生成文件。

#### Scenario: S8 深色主色前景对比度达标

- **GIVEN** 已执行 `cd web && bun run design-tokens` 重新生成 `web/libs/ui/src/tokens/tokens.prefix.css`
- **WHEN** 计算 `[data-color-scheme="dark"]` 段中 `--color-primary-content` 相对 `--color-primary-emphasis` 的对比度，并运行 `cd web && bun test libs/ui/src/tokens/theme-contrast.test.ts`
- **THEN** 对比度 ≥ 4.5:1，测试通过；侧栏当前导航项样式使用的背景与文字变量组合在深色下满足 AA
- **AND** `web/design-tokens.json` 中 `$primary.content` 的 dark 模式引用品牌蓝色阶中使其达标的取值，`tokens.js` 与 `tokens.prefix.css` 无手工编辑痕迹

#### Scenario: S9 深色组件表面层级与生成一致性

- **GIVEN** 读取 `web/design-tokens.json` 的 `$component` 与重新生成的 `tokens.prefix.css`
- **WHEN** 检查深色段的页面底与卡片/表格行/筛选栏/弹窗表面取值，并运行同一聚焦测试
- **THEN** 深色下 `--color-component-page-background` 的相对亮度低于 `--color-component-card-surface`、`--color-component-table-row-surface`、`--color-component-filter-bar-surface`、`--color-component-modal-surface` 的相对亮度（表面比页面底亮）
- **AND** 每个 `--color-component-*` 在 `:root` 与 `[data-color-scheme="dark"]` 两段均存在且取值不同；`cd web && bun run design-tokens` 退出码 0 且重复执行无新增 diff

### Requirement: 现有页面深色采样覆盖

深色主题 MUST 覆盖现有主应用壳层、Home、DesignSystem 组件与展示页、数据管理器与标注编辑器采样界面；编辑器/数据管理器的媒体内容本身不变色，画布与工具条跟随主题；不改造归后续 T07–T13 重写的旧页面内容。

#### Scenario: S10 壳层与菜单深色可读

- **GIVEN** 本地应用以「深色」运行
- **WHEN** 检查 `document.body`、`AppShell` 侧栏与顶栏、`Menubar` 顶栏、账号下拉菜单的计算背景色，以及 `AppShell.prefix.css`、`Menubar.prefix.css`、`Menu.prefix.css` 中壳层与菜单容器的背景/文字声明
- **THEN** 上述主要容器的计算背景色与深色 `--color-neutral-background`（`rgb(38 37 34)`）或语义表面 token 解析值一致，不再出现浅色底（`#fff` / `rgb(253 253 252)` 一类）
- **AND** 侧栏当前导航项文本在深色下对比度 ≥ 4.5:1，自定义下拉/子菜单项边框与文字使用语义 token，不硬编码浅色值

#### Scenario: S11 现有页面与通用组件深色采样修复

- **GIVEN** 本地应用以「深色」运行，读取 `web/apps/labelstudio/src/components/DesignSystem/`、`web/apps/labelstudio/src/pages/DesignSystemShowcase/`、`web/apps/labelstudio/src/pages/Home/`、`web/apps/labelstudio/src/components/AppShell/` 与 `web/apps/labelstudio/src/components/Menu/`
- **WHEN** 打开 `/`、`/design-system`（开发态）、数据中心页与标注编辑器并检查这些路径的样式与计算颜色
- **THEN** `DesignSystem/**` 与 `DesignSystemShowcase/**` 中不存在硬编码颜色值（`#hex`、`rgb(`、`hsl(`），采样页面中由这些目录及 `Home/**`、`AppShell/**`、`Menu/**` 控制的卡片、表格、筛选栏、弹窗、状态标签、加载态与空态在深色下不出现浅色底块或不可读文字（若发现残留，已在本次变更内改为语义 token 并记录）
- **AND** 数据管理器与标注编辑器采样界面的容器/工具栏使用语义 token 或 `[data-color-scheme="dark"]` 规则随主题变化，编辑器画布区域背景不保持白色，工具条文字/图标在深色下可读；图片/视频等媒体内容自身像素不变色；对 `web/libs/editor/**` 与 `web/libs/datamanager/**` 的改动仅为颜色/样式替换，不改变绘制算法、组件契约与既有测试断言

#### Scenario: S12 既有主题消费方兼容

- **GIVEN** 检查 `web/libs/ui/src/lib/ThemeToggle/ThemeToggle.tsx`、`web/libs/editor/src/components/TimeSeries/TimeSeriesVisualizer.jsx`、`web/libs/editor/src/lib/AudioUltra/Timeline/Timeline.ts` 与 `web/apps/playground/src/components/PlaygroundApp/TopBar.tsx`
- **WHEN** 在浏览器设置 `localStorage.preferred-color-scheme = "Dark"` 后调用 `getCurrentTheme()`
- **THEN** `@humansignal/ui` 仍导出 `ThemeToggle`、`getCurrentTheme`、`resolveThemePreference`、`themeAtom`，`getCurrentTheme()` 返回 `"Dark"`；编辑器两处 `getCurrentTheme()` 调用逻辑与 playground 对 `ThemeToggle` 的引用未改
- **AND** 通过 `useTokenColor` 取得的颜色在深色偏好下使用深色 token 值，`themeAtom` 仍随主题切换更新

### Requirement: 验证与交付物

变更 MUST 通过改动范围静态检查、聚焦测试与构建，并产出本地真实运行界面截图、同步任务记录与谨慎区变更记录。

#### Scenario: S13 静态检查、聚焦测试与构建通过

- **GIVEN** 所有代码改动完成
- **WHEN** 执行 `cd web && bunx biome check apps/labelstudio/src/components/Theme apps/labelstudio/src/components/AccountMenu apps/labelstudio/src/components/AppShell apps/labelstudio/src/components/Menubar/Menubar.jsx apps/labelstudio/src/components/Menu apps/labelstudio/src/app/RootPage.jsx apps/labelstudio/src/config/ApiConfig.js libs/ui/src/tokens`、`cd web && bun test libs/ui/src/tokens/theme-contrast.test.ts`、`cd web && bun run build`、`uv run ruff check label_studio/users/models.py label_studio/users/serializers.py label_studio/users/api.py label_studio/users/urls.py label_studio/users/tests/test_preferences_api.py`、`DJANGO_DB=sqlite uv run pytest label_studio/users/tests/test_preferences_api.py -q`
- **THEN** 上述命令退出码均为 0，且未通过删除或放宽断言制造通过

#### Scenario: S14 截图、文档与变更记录交付

- **GIVEN** 本地开发环境可运行且已完成实现
- **WHEN** 检查交付文件
- **THEN** `docs/roadmaps/maizhishu/screenshots/` 下存在至少 2 张 `T03-主题-*.png` 文件，其中至少一张展示账号下拉的主题子菜单与「浅色 / 深色 / 跟随系统」选项，至少一张展示某主界面的深色态，且均为本地真实运行界面截图（非原型图）
- **AND** `docs/roadmaps/maizhishu/tasks/T03-深浅色主题统一.md` 顶部状态与验证记录已更新，`.codebuddy/changelog.md` 已按五段式登记谨慎区改动（`web/libs/ui/src/tokens/**`、`web/libs/editor/**`、`web/libs/datamanager/**` 如有、`label_studio/users/models.py` 与迁移）
- **AND** 本次新增文件已执行 `git add`（不自动 commit / push）
