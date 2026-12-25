# design-system-branding Specification

## Purpose

设计系统与品牌视觉换新能力为迈智数平台建立统一的品牌标识、品牌蓝主色语义 token、组件级语义 token 与页面级通用组件。后续 T07–T18 页面直接复用同一套 token 与组件口径，保证全站视觉统一且不各自造样式。

## Requirements

### Requirement: 品牌标识替换与许可保留

产品品牌 MUST 替换为「迈智数」（logo、页面标题与 favicon），同时 MUST 保留上游开源许可与既有导出。

#### Scenario: S1 全局骨架与浏览器品牌呈现

- **GIVEN** 本地开发环境启动主应用
- **WHEN** 打开任一使用 `AppShell` 的全局页面（如 `/`）
- **THEN** 左侧导航顶部品牌区显示「迈智数」logo（品牌资源位于 `web/apps/labelstudio/src/assets/images/`，由 `AppSidebar.jsx` 引用 `BrandLogo` 或等价导出），文字可辨认为「迈智数」
- **AND** 整栏折叠后品牌区显示折叠态品牌图标（同一资源目录下的 `brand-mark.svg` 或等价导出），不显示空白或上游图标
- **AND** 浏览器标题为「迈智数」，标题来自 `web/apps/labelstudio/src/index.html` 的 `<title>`；favicon 资源 `web/apps/labelstudio/src/favicon.ico` 已替换为迈智数品牌图标

#### Scenario: S2 项目内页品牌与上游许可保留

- **GIVEN** 用户进入项目内页 `/projects/:id/data` 或 `/projects/:id/settings/*`
- **WHEN** 路由渲染现有 `Menubar` 顶栏
- **THEN** 顶栏品牌位置显示同一迈智数 logo（`web/apps/labelstudio/src/components/Menubar/Menubar.jsx` 不再渲染上游 `LSLogo`）
- **AND** 仓库根 `LICENSE`、`NOTICE` 文件保持存在且内容未被修改
- **AND** `web/apps/labelstudio/src/assets/images/logo.svg` 仍存在，`web/apps/labelstudio/src/assets/images/index.js` 仍导出 `LSLogo`

### Requirement: 主色 token 换新

主色语义 token MUST 改指向新增的品牌蓝色阶，生成产物 MUST 由既有 token 脚本产生，旧遗留主色别名 MUST 与新主色保持一致。

#### Scenario: S3 品牌蓝色阶与主色语义重映射

- **GIVEN** 读取 `web/design-tokens.json`
- **WHEN** 检查 `@primitives.$color` 与 `@color.$color.$primary`
- **THEN** `@primitives.$color` 存在 `$brand` 色阶，包含 `000`、`100`…`950` 共 11 个色值，其中 `600` 的 `$value` 为 `#2563EB`（或等价大小写）
- **AND** `@color.$color.$primary` 的每个子 token（`surface`、`surface-hover`、`surface-active`、`surface-content`、`surface-content-subtle`、`surface-icon`、`content`、`content-hover`、`content-subtle`、`icon`、`background`、`emphasis`、`emphasis-subtle`、`border`、`border-subtle`、`border-subtler`、`border-subtlest`、`border-bold`、`focus-outline`、`shadow`）的 `$variable_metadata.modes.light` 与 `.dark` 均引用 `{@primitives.$color.$brand.*}`，不再引用 `$grape`
- **AND** 主按钮/主色前景组合满足 WCAG 2.1 AA 对比度 ≥4.5:1（`$primary.surface` 对应 `brand.600` 与 `$primary.surface-content` 对应 `brand.000` 的对比度）

#### Scenario: S4 生成产物与脚本一致性

- **GIVEN** 已修改 `web/design-tokens.json`
- **WHEN** 在仓库根执行 `cd web && bun run design-tokens`
- **THEN** 命令退出码为 0，并更新 `web/libs/ui/src/tokens/tokens.js` 与 `web/libs/ui/src/tokens/tokens.prefix.css`
- **AND** 两个文件首行生成声明保持不变（`tokens.prefix.css` 以 `/* Generated from design-tokens.json - DO NOT EDIT DIRECTLY */` 开头，`tokens.js` 以生成声明开头），文件内不出现手工编辑痕迹
- **AND** `tokens.prefix.css` 中定义 `--color-brand-000`…`--color-brand-950`，且 `--color-primary-surface`、`--color-primary-content`、`--color-primary-border` 等在 `:root` 与 `[data-color-scheme="dark"]` 两段均引用 `var(--color-brand-*)`
- **AND** `tokens.js` 的 `colors.primary` 各项指向对应 `var(--color-primary-*)`，`colors.brand` 存在

#### Scenario: S5 旧遗留主色别名同步

- **GIVEN** `web/libs/ui/src/tokens/colors.prefix.css` 在改动前存在旧主色别名（`--primary_link`、`--primary-primary`、`--primary-bright`、`--primary-background`、`--primary-text-on-background`、`--primary-text-on-background-dark`、`--primary-bright-secondary`、`--primary-bright-tertiary`）
- **WHEN** 检查改动后的 `colors.prefix.css`
- **THEN** 上述别名均引用 `--color-primary-*` 语义变量，不再引用 `--grape_*` 或硬编码色值
- **AND** `--grape_*`、`--accent_color`、`--danger_*`、`--success_color` 等非主色遗留定义与改动前一致
- **AND** 既有 token 单测 `web/libs/ui/src/tokens/colors.prefix.test.ts` 断言的文件结构（`:root` 与 `[data-color-scheme="dark"]`、`color-scheme`）未被破坏

#### Scenario: S6 全站主色生效与视觉一致

- **GIVEN** 本地开发环境启动主应用
- **WHEN** 打开 `/`、`/projects`、`/models`、`/user/account` 与任一项目内页
- **THEN** 主按钮、主色链接、选中态与焦点态呈现品牌蓝，浏览器计算样式中的主色解析到 `--color-primary-*`（可在 DevTools 核对 `rgb(37, 99, 235)` 一类品牌蓝值），不出现旧紫蓝色主按钮
- **AND** 编辑器、数据管理器与既有页面因引用同一语义/遗留主色变量而同步呈品牌蓝，且布局与交互无变化

### Requirement: 组件语义 token 扩展

卡片、表格、筛选栏、弹窗使用新增语义 token，状态色复用既有语义色组，不新增重复状态色板；新增 token MUST 同时具备 light 与 dark 值。

#### Scenario: S7 组件语义 token 定义与深浅值

- **GIVEN** 读取 `web/design-tokens.json` 的 `@color.$color.$component`
- **WHEN** 检查组件语义 token 组
- **THEN** 存在至少以下 token 且每项均含 `$type: "color"`、`$value`、`$variable_metadata.modes.light` 与 `.dark`：`page.background`、`card.surface`、`card.border`、`table.header-surface`、`table.header-content`、`table.row-surface`、`table.row-hover`、`table.border`、`filter-bar.surface`、`filter-bar.border`、`modal.surface`、`modal.border`
- **AND** 每个 token 的 light 与 dark 值均通过 `{@primitives.$color.*}` 引用现有色板（如 `$sand`），不硬编码 hex 值
- **AND** 不存在为状态色新建的重复色板组（状态继续使用 `positive`、`primary`、`neutral`、`negative`、`warning`）

#### Scenario: S8 组件语义 token 生成到 CSS

- **GIVEN** 执行 `cd web && bun run design-tokens`
- **WHEN** 检查 `web/libs/ui/src/tokens/tokens.prefix.css`
- **THEN** `:root` 段包含 `--color-component-page-background`、`--color-component-card-surface`、`--color-component-card-border`、`--color-component-table-header-surface`、`--color-component-table-header-content`、`--color-component-table-row-surface`、`--color-component-table-row-hover`、`--color-component-table-border`、`--color-component-filter-bar-surface`、`--color-component-filter-bar-border`、`--color-component-modal-surface`、`--color-component-modal-border` 定义
- **AND** `[data-color-scheme="dark"]` 段包含上述同名变量的深色定义，且与浅色定义取值不同（非空占位）
- **AND** `tokens.js` 的 `colors.component` 包含对应嵌套键，供 Tailwind 生成 `bg-component-*` / `border-component-*` / `text-component-*` 语义类

### Requirement: 通用组件复用与文案外置

新增页面级通用组件 MUST 位于主应用内、可被后续任务直接复用，只消费语义 token，且不内置展示文案。

#### Scenario: S9 通用组件清单与语义样式约束

- **GIVEN** 检查 `web/apps/labelstudio/src/components/DesignSystem/`
- **WHEN** 读取组件实现与导出
- **THEN** 目录存在并导出以下组件：状态标签（`StatusTag`）、指标卡（`MetricCard`）、筛选栏（`FilterBar`）、表格容器（`TableContainer`）、弹窗骨架（`DialogShell`），并通过目录入口（`index.js` 或等价入口）统一导出
- **AND** 组件样式只使用语义 token 或既有 `@humansignal/ui` 组件，改动目录内 `grep -RInE` 不存在硬编码颜色值（`#hex`、`rgb(`、`hsl(`）与默认 Tailwind 调色类名（如 `bg-blue-*`、`text-gray-*`）
- **AND** 组件源码中不内置可见展示文案（无硬编码中文/英文标题、按钮文案、状态文案），所有文案通过 props 由调用方传入

#### Scenario: S10 状态标签语义映射与无障碍表达

- **GIVEN** 检查状态标签组件源码与示例调用
- **WHEN** 传入 `success`、`processing`、`pending`、`error`、`warning` 任一 tone 与调用方文案
- **THEN** 组件按 tone 映射到既有语义色组：`success`→`positive`、`processing`→`primary`、`pending`→`neutral`、`error`→`negative`、`warning`→`warning`，实现中可核对 tone→语义 token 的映射表
- **AND** 组件始终渲染调用方传入的文本标签，不只用颜色表达状态；标签内容为空时组件仍渲染传入内容或调用方显式提供的占位，不会产生空的可访问名称（示例调用均提供文案）
- **AND** 组件不新增状态色 token 组，不引用 `Badge` 的 `grape` 等旧调色板变体

### Requirement: 开发态组件展示页

提供仅开发环境可访问的组件展示页，用于本地运行界面展示品牌与各通用组件示例，生产构建 MUST 不注册该路由。

#### Scenario: S11 开发环境展示页内容

- **GIVEN** 本地开发环境启动 `cd web && bun run dev` 或 `start-dev.ps1`
- **WHEN** 访问展示页路由（在 `web/apps/labelstudio/src/pages/index.js` 注册）
- **THEN** 页面显示迈智数品牌区（wordmark 与折叠图标示例）以及指标卡、筛选栏、表格容器、状态标签（含 success/processing/pending/error/warning 示例）、弹窗骨架各至少一个可交互示例
- **AND** 展示页文件位于 `web/apps/labelstudio/src/pages/DesignSystemShowcase/`，展示文案为中文演示文案且由调用方传给通用组件
- **AND** 页面不发起后端请求、不写入业务数据

#### Scenario: S12 生产构建不注册展示路由

- **GIVEN** 展示页仅在开发环境注册
- **WHEN** 执行 `cd web && bun run build`
- **THEN** 构建命令退出码为 0
- **AND** `web/apps/labelstudio/src/pages/index.js` 中展示页注册受 `import.meta.env.DEV`（或等价仅开发环境为真的判断）保护，生产构建注册表不包含该路径
- **AND** 生产构建后的浏览器直接访问展示页路径不渲染组件展示内容

### Requirement: 验证与交付物

变更 MUST 通过改动范围静态检查与构建，并产出本地真实运行界面的品牌与组件截图。

#### Scenario: S13 静态检查与构建通过

- **GIVEN** 所有代码改动完成
- **WHEN** 在仓库根执行 `cd web && bunx biome check apps/labelstudio/src/components/DesignSystem apps/labelstudio/src/components/AppShell apps/labelstudio/src/components/Menubar/Menubar.jsx apps/labelstudio/src/pages/DesignSystemShowcase apps/labelstudio/src/pages/index.js libs/ui/src/tokens` 与 `cd web && bun run build`
- **THEN** 两条命令退出码均为 0
- **AND** 不通过删除或放宽断言制造通过；若生成产物与脚本输出不一致，以重新生成后的结果为准

#### Scenario: S14 本地运行组件截图交付

- **GIVEN** 本地开发环境可运行主应用
- **WHEN** 截取品牌与通用组件示例
- **THEN** `docs/roadmaps/maizhishu/screenshots/` 下存在至少 6 张 `T02-设计系统-*.png` 文件，覆盖 logo、指标卡、筛选栏、表格、标签、弹窗六类组件级示例
- **AND** 截图为本地真实运行界面（非 `screenshots/` 原型图），文件名可辨识对应组件类别

#### Scenario: S15 任务文档与变更记录同步

- **GIVEN** 实现与截图完成
- **WHEN** 检查任务文档与记录文件
- **THEN** `docs/roadmaps/maizhishu/tasks/T02-设计系统与品牌视觉换新.md` 顶部状态标为「已完成」（或实施中按实际状态），并在第 6 节记录实际验证命令结果与截图文件名
- **AND** `.codebuddy/changelog.md` 已按五段式登记 `web/libs/ui/src/tokens/**`、`web/design-tokens.json` 等谨慎区改动的影响范围与回滚方式
- **AND** 新增文件已执行 `git add`（不自动 commit / push）
