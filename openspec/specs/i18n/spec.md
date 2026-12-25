# i18n Specification

## Purpose

中英文双语能力为迈智数平台提供自建轻量字典与翻译函数、跨共享库可用的语言状态与本地持久化、账号下拉语言切换入口、壳层双语渲染、用户语言偏好的后端同步与语言感知的 `Intl` 格式化，使后续新增页面直接以字典 key 接入双语，不再各自硬编码文案。

## Requirements

### Requirement: 字典与翻译引擎

系统 MUST 在共享核心库提供自建轻量字典与翻译函数（不引入 i18next 等第三方依赖），支持插值、英文复数、缺 key 兜底与开发模式缺失告警；字典 MUST 按 `zh-CN` / `en-US` 分域组织，且英文键集合受中文键集合静态约束。

#### Scenario: S1 查找、插值、复数与缺 key 兜底

- **GIVEN** `web/libs/core/src/lib/i18n/` 导出 `t`，字典位于 `web/libs/core/src/lib/i18n/locales/zh-CN/` 与 `web/libs/core/src/lib/i18n/locales/en-US/`
- **WHEN** 分别在 `zh-CN` 与 `en-US` 下调用 `t("nav.section.data")`、`t("common.itemCount", { count: 1 })` 与 `t("common.itemCount", { count: 2 })`，以及调用不存在的 `t("missing.key")`
- **THEN** 普通 key 返回当前语言字典值；`count` 存在时按 `Intl.PluralRules(locale).select(count)` 选取 `common.itemCount_one` / `common.itemCount_other`（中文取 `_other`）并替换 `{{count}}` 占位符；缺 key 按「当前语言 → 另一语言 → key 原文」顺序解析，两语言都缺时返回 `"missing.key"` 且绝不返回 `undefined`
- **AND** 同一缺失 key 连续调用两次时，开发模式仅输出 1 次告警（按 key 去重）；生产模式下不告警；`cd web && bun test libs/core/src/lib/i18n` 中对应断言通过

#### Scenario: S2 字典组织、键集合约束与依赖方向

- **GIVEN** 读取 `web/libs/core/src/lib/i18n/locales/zh-CN/`、`web/libs/core/src/lib/i18n/locales/en-US/`、`web/libs/core/src/index.ts` 与 `web/libs/core/package.json`
- **WHEN** 检查字典文件与导出，并运行核心库 i18n 聚焦测试
- **THEN** `zh-CN` 与 `en-US` 目录均按域分文件（至少包含 `nav.ts`、`shell.ts`、`account.ts`、`theme.ts`、`language.ts`），英文文件以 `satisfies Record<MessageKey, string>`（`MessageKey` 由中文键集合推导）约束；键集合一致性测试断言两语言键集合完全相同
- **AND** `web/libs/core/src/index.ts` 显式导出 i18n API（原有 `formatFileSize` 保持兼容，i18n 版本在根入口命名为 `formatLocalizedFileSize`）；`web/libs/core/src/lib/i18n/` 内不出现对 `@humansignal/app-common` 或 `apps/` 的引用；`web/libs/core/package.json`、`web/package.json`、`web/bun.lock` 未被修改（`git diff --name-only` 不含这些文件）

### Requirement: 语言状态与本地持久化

核心库 MUST 以模块级单一来源持有当前语言并支持订阅，不依赖主应用自定义 `JotaiStore` 或 React Provider；默认语言 MUST 为 `zh-CN`，本地持久化键 MUST 为 `preferred-language`，取值仅接受 `zh-CN` / `en-US`，并 MUST 同步 `document.documentElement.lang`。

#### Scenario: S3 默认中文、切换通知、刷新保持与非法值回退

- **GIVEN** 本地无 `preferred-language`，核心库导出 `getLocale`、`setLocale`、`subscribeLocale` 与 React hook `useLocale` / `useT`
- **WHEN** 初始化后读取语言，调用 `setLocale("en-US")`，再次读取语言并重新初始化模块（模拟刷新），以及在 `localStorage` 写入非法值 `"fr-FR"` 后初始化
- **THEN** 初始 `getLocale()` 返回 `"zh-CN"` 且 `document.documentElement.lang === "zh-CN"`；`setLocale("en-US")` 后 `localStorage.getItem("preferred-language") === "en-US"`、`document.documentElement.lang === "en-US"`，已注册的订阅回调收到新值；重新初始化后语言为 `"en-US"`；存在非法本地值时回退 `"zh-CN"` 且读取本地存储抛错时不抛出未捕获异常
- **AND** 不挂载任何 `Jotai` Provider 时直接调用 `t()` 读到与 `getLocale()` 一致的结果；`useLocale()` / `useT()` 在语言变化后重新渲染订阅组件（`bun test libs/core/src/lib/i18n` 中对应 hooks 测试通过）

### Requirement: 账号下拉语言切换入口

全局顶栏（`AppTopbar`）与项目内页顶栏（`Menubar`）的账号下拉 MUST 均提供 `语言 >` 二级子菜单，选项为「中文 / English」并标示当前选中项；点击选项 MUST 立即切换语言并关闭账号下拉。

#### Scenario: S4 两处账号下拉均含语言子菜单且可切换

- **GIVEN** 读取 `web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx`、`web/apps/labelstudio/src/components/Menubar/Menubar.jsx` 与 `web/apps/labelstudio/src/components/AccountMenu/`
- **WHEN** 检查两处账号下拉并展开 `LanguageSubmenu`
- **THEN** 两处均渲染 `LanguageSubmenu`（复用既有 `AccountSubmenu` 结构），子菜单标签为「语言」（`en-US` 下为 `Language`），面板内含「中文」与「English」两个 `role="menuitemradio"` 选项，当前语言对应选项带 `aria-checked="true"` 与选中标记，另一项 `aria-checked="false"`
- **AND** 点击 `English` 后 `getLocale()` 变为 `"en-US"`、`localStorage["preferred-language"]` 为 `"en-US"`、账号下拉关闭；点击「中文」后恢复 `"zh-CN"`；既有 `ThemeSubmenu` 在两处仍存在且未被移除

### Requirement: 壳层双语渲染

主应用壳层文案（侧栏分组与菜单标题、面包屑、侧栏按钮与 aria 标签、顶栏提示与账号菜单项、主题子菜单与语言子菜单）MUST 全部通过字典 key 渲染，并在切换语言后即时变化；现有页面正文文案 MUST NOT 在本变更内抽取。

#### Scenario: S5 壳层中英文切换与即时更新

- **GIVEN** 读取 `web/apps/labelstudio/src/components/AppShell/navigation.js`、`AppSidebar.jsx`、`AppBreadcrumbs.jsx`、`AppTopbar.jsx`、`pages/index.js`、`components/Menubar/Menubar.jsx`、`components/Theme/ThemeOptions.tsx` 与 `components/AccountMenu/ThemeSubmenu.jsx`
- **WHEN** 分别以 `zh-CN` 与 `en-US` 检查壳层渲染来源，并在运行界面切换语言
- **THEN** `navigation.js` 的 `NAV_SECTIONS` 与 `pages/index.js` 中各 route 的 `nav.title` 不再包含中文或英文字面量，而是形如 `nav.section.*` / `nav.item.*` 的字典 key；`AppSidebar` / `AppBreadcrumbs` 渲染时经 `t()` 输出当前语言文案，切换语言后侧栏 5 个分组与 7 个菜单项、面包屑（含分组前缀）即时变为目标语言
- **AND** `AppSidebar` 的主导航 aria-label、折叠/展开按钮文案与 `AppTopbar` 的快捷键提示、任务中心提示、账号菜单项（Account & Settings / Log Out / 公告提示 / 菜单开关 aria）、`ThemeOptions` 的「浅色 / 深色 / 跟随系统」与 `ThemeSubmenu` 标签「主题」、`LanguageSubmenu` 标签「语言」在 `zh-CN` 与 `en-US` 下均取自字典而非硬编码字面量（对应文件中不再保留这些硬编码文案）
- **AND** `git diff --name-only` 不包含 `web/apps/labelstudio/src/pages/Home/**`、`pages/Projects/**`、`pages/Organization/**`、`pages/Settings/**`、`pages/CreateProject/**`、`pages/ExportPage/**`、`pages/WebhookPage/**`、`pages/Placeholder/**`、`pages/DesignSystemShowcase/**`

### Requirement: 用户语言偏好后端同步

后端用户偏好接口 MUST 在既有 `theme` 之外支持 `locale`（仅 `zh-CN` / `en-US`），并保持严格校验与按键合并；前端 MUST 在登录后按「服务端值优先（仅当本地未变化）、本地兜底」同步，切换时立即本地生效并尽力 PATCH，失败静默回退本地。

#### Scenario: S6 后端偏好接口支持 locale 并保持既有约束

- **GIVEN** `label_studio/users/serializers.py` 的 `UserPreferencesSerializer` 与既有路由 `api/current-user/preferences`（`label_studio/users/urls.py`）
- **WHEN** 已登录用户依次执行 `PATCH {"locale":"en-US"}`、`GET`、`PATCH {"theme":"dark"}`、`PATCH {"locale":"zh"}`、`PATCH {"locale":"fr-FR"}`，以及未登录访问
- **THEN** `PATCH {"locale":"en-US"}` 返回 200 且响应含 `"locale":"en-US"`，后续 `GET` 返回相同结果；随后 `PATCH {"theme":"dark"}` 返回 200 且响应同时含 `"theme":"dark"` 与保留的 `"locale":"en-US"`；`{"locale":"zh"}` 与 `{"locale":"fr-FR"}` 返回 400 且不修改数据库中的 `User.preferences`；未登录仍返回 401 或 403
- **AND** 序列化器字段集合为 `theme`（`light` / `dark` / `system`）与 `locale`（`zh-CN` / `en-US`）；既有用例（含存量 `{"theme":"dark","locale":"zh"}` 在仅 PATCH `theme` 时原样保留其他键）全部保持通过；`DJANGO_DB=sqlite uv run pytest label_studio/users/tests/test_preferences_api.py -q` 通过

#### Scenario: S7 前端语言偏好同步策略与失败回退

- **GIVEN** `web/apps/labelstudio/src/app/RootPage.jsx` 挂载共享偏好读取器，并挂载来自 `web/apps/labelstudio/src/components/Language/` 的 `LanguageController`；`ThemeController` 与 `LanguageController` 消费同一次 GET 响应；`ApiConfig.js` 已存在 `preferences` / `updatePreferences`
- **WHEN** 已登录用户打开应用且唯一一次 GET 偏好返回 `{"locale":"en-US","theme":"dark"}`，随后用户选择「中文」；以及 GET 返回 `{}` 或 GET/PATCH 请求失败（网络错误或非 2xx）
- **THEN** GET 返回合法 `locale` 且本地语言在请求期间未变化时，应用 `en-US`、写回 `localStorage["preferred-language"]` 并更新 `document.documentElement.lang`；用户选择「中文」时立刻切为 `zh-CN` 并写出与当前 `useAuth()` 用户绑定的 `PATCH /api/current-user/preferences`，请求体 `locale` 为 `"zh-CN"`
- **AND** 登录后主题与语言合计恰好发出一次 GET `preferences`，其响应分发给两个控制器；GET 返回 `{}` 或失败时主题和语言各自保持本地值；PATCH 失败时无未捕获异常、不弹出阻断 Toast、不触发全局 401 跳转、不回滚界面语言；更新请求仅在 `useAuth()` 已返回用户后发出，且带 `suppressError` 与仅抑制本次偏好请求 401 跳转的选项或等效静默处理

### Requirement: 语言感知的格式化

核心库 MUST 提供按当前语言格式化的数字、日期与文件大小工具，支持在非 React 环境调用；文件大小单位 MUST 统一为 `B` / `KB` / `MB` / `GB`（1024 进制）。

#### Scenario: S8 Intl 数字、日期与文件大小格式化

- **GIVEN** `web/libs/core/src/lib/i18n/` 导出 `formatNumber`、`formatDate`、`formatFileSize`；`@humansignal/core` 根入口将该文件大小函数命名为 `formatLocalizedFileSize`
- **WHEN** 分别在 `zh-CN` 与 `en-US` 下用相同输入调用三者（含 `formatFileSize(0)`、`formatFileSize(1536)`、`formatFileSize(1572864)`）
- **THEN** `formatNumber` 输出符合当前语言的 `Intl.NumberFormat` 千分位结果；`formatDate` 输出符合当前语言的 `Intl.DateTimeFormat` 结果且对同一 `Date` 输入在两语言下均包含对应年月日；`formatFileSize` 返回带统一单位的结果（`0 B`、`1.5 KB`、`1.5 MB`），中英文下单位不变、数值小数位一致
- **AND** 上述函数不依赖 React 组件或 Provider 即可在纯函数测试中调用，`bun test libs/core/src/lib/i18n` 对应断言通过

### Requirement: 验证与交付物

变更 MUST 通过改动范围静态检查、聚焦测试与构建，并产出本地真实运行界面截图、任务记录与谨慎区变更记录。

#### Scenario: S9 静态检查、聚焦测试与构建通过

- **GIVEN** 所有代码改动完成
- **WHEN** 执行 `cd web && bunx biome check apps/labelstudio/src/components/Language apps/labelstudio/src/components/AccountMenu apps/labelstudio/src/components/AppShell apps/labelstudio/src/components/Menubar/Menubar.jsx apps/labelstudio/src/components/Theme/ThemeOptions.tsx apps/labelstudio/src/app/RootPage.jsx apps/labelstudio/src/pages/index.js libs/core/src/lib/i18n libs/core/src/index.ts`、`cd web && bun test libs/core/src/lib/i18n`、`cd web && bun run build`、`uv run ruff check label_studio/users/serializers.py label_studio/users/tests/test_preferences_api.py`、`DJANGO_DB=sqlite uv run pytest label_studio/users/tests/test_preferences_api.py -q`
- **THEN** 上述命令退出码均为 0，且未通过删除、跳过或放宽断言制造通过

#### Scenario: S10 截图、文档与变更记录交付

- **GIVEN** 本地开发环境可运行且已完成实现
- **WHEN** 检查交付文件
- **THEN** `docs/roadmaps/maizhishu/screenshots/` 下存在至少 3 张 `T04-语言-*.png` 文件，分别展示账号下拉语言子菜单中文态、English 态与一张壳层为英文态的主界面，且均为本地真实运行界面截图（非原型图）
- **AND** `docs/roadmaps/maizhishu/tasks/T04-中英文双语.md` 顶部状态与验证记录已更新；`.codebuddy/changelog.md` 已按五段式登记 `web/libs/core/**` 改动；本次新增文件已执行 `git add`（不自动 commit / push）

### Requirement: 项目设置菜单、面包屑与标题双语渲染

项目设置区域的左侧 8 项二级菜单、`Settings` 面包屑、各子页面包屑与浏览器标签页标题 MUST 按当前语言字典渲染，并在切换语言后即时更新，且 MUST NOT 修改共享菜单组件 `web/apps/labelstudio/src/components/Menu/Menu.jsx`。

#### Scenario: S1 设置菜单与面包屑随语言即时切换

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/settings.ts` 与 `web/libs/core/src/lib/i18n/locales/en-US/settings.ts` 已存在并导出设置域键，`Settings/index.jsx` 的 `MenuLayout` 由 `useT()` 渲染菜单
- **WHEN** 在中文态进入任意项目设置子页，随后通过账号下拉切换为 English，以及在英文态切回中文
- **THEN** 左侧 8 项菜单依次显示为当前语言字典值（zh-CN 下 `settings.menu.general` 为「通用」、`settings.menu.labelingInterface` 为「标注界面」、`settings.menu.annotation` 为「标注设置」、`settings.menu.model` 为「模型」、`settings.menu.predictions` 为「预测」、`settings.menu.cloudStorage` 为「云存储」、`settings.menu.webhooks` 为 `Webhooks`、`settings.menu.dangerZone` 为「危险区域」；en-US 下依次为 `General`、`Labeling Interface`、`Annotation`、`Model`、`Predictions`、`Cloud Storage`、`Webhooks`、`Danger Zone`）
- **AND** `pages/Settings/index.jsx` 的 `MenuLayout` 调用 `useT()` 并以 `[path, label]` 元组或等价对象向 `SidebarMenu` 传值，`git diff --name-only` 不含 `web/apps/labelstudio/src/components/Menu/Menu.jsx`
- **AND** 面包屑的 `Settings`、当前子页名称（如「设置 / 危险区域」）与浏览器标签页标题在切换语言后立即变为目标语言，无需刷新或重新导航；`web/apps/labelstudio/src/providers/RoutesProvider.jsx` 订阅当前语言并在面包屑重算副作用依赖中包含语言值
- **AND** `pages/WebhookPage/WebhookPage.jsx` 的 `WebhookPage.title` 与各设置页组件的 `title` 为接受零参并返回当前语言文案的函数，英文态下对应显示 `Settings`、`Danger Zone`、`Webhooks` 等

#### Scenario: S2 设置域字典按现有 i18n 规范组织

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/settings.ts`、`web/libs/core/src/lib/i18n/locales/en-US/settings.ts` 与两语言的 `index.ts`
- **WHEN** 检查字典文件与导出，并执行 `cd web && bun test libs/core/src/lib/i18n`
- **THEN** 两语言 `index.ts` 均合并导出 `settings` 域；英文 `settings.ts` 以 `satisfies Record<MessageKey, string>` 约束；两语言键集合完全一致，`bun test libs/core/src/lib/i18n` 退出码为 0
- **AND** `git diff --name-only` 不含 `web/package.json`、`web/bun.lock`、`web/libs/core/package.json`；`web/libs/core/src/lib/i18n/translate.ts`、`hooks.ts`、`state.ts` 无改动

### Requirement: 项目设置子页与 Webhooks 页双语渲染

项目设置 8 个子页（General、Labeling Interface、Annotation、Model、Predictions、Cloud Storage、Webhooks、Danger Zone）与 Webhooks 页的外显文案 MUST 全部取自字典，在当前语言下不再出现硬编码英文界面文案；Danger Zone 破坏性操作确认词 MUST 保持英文 `cache` / `tabs` / `delete`。

#### Scenario: S3 常规、标注设置与危险区域子页双语

- **GIVEN** 中文态与英文态分别进入项目设置的 General、Annotation、Danger Zone 子页
- **WHEN** 检查三个页面渲染文案与源码
- **THEN** 中文态下 General 页标题为「常规设置」，表单标签、采样选项（「顺序采样 / 随机采样」及其说明）、按钮与保存提示为中文；Annotation 页标题、`Labeling Instructions` 区域、`Prelabeling` 区域、开关说明、预测集合下拉的分组名与占位符为中文；Danger Zone 页标题为「危险区域」，说明、三个操作卡片标题/说明/按钮与结果 Toast 为中文
- **AND** 英文态下上述页面文案为对应英文；三个页面源码中不再保留截图所示英文界面字面量（项目名、接口字段值与专有名词除外）
- **AND** `GeneralSettings.tsx`、`AnnotationSettings.tsx`、`DangerZone.jsx` 通过 `useT()` 取文案，浏览器标签页标题同步为当前语言

#### Scenario: S4 Danger Zone 保留英文确认词而提示中文化

- **GIVEN** 中文态打开 Danger Zone 子页并分别触发 Reset Cache、Drop All Tabs、Delete Project
- **WHEN** 检查确认弹窗的提示、按钮与输入框标签，并输入确认词
- **THEN** 弹窗标题、说明、取消/确认按钮文案与输入框标签（如「请在下方输入 cache 以继续」）为中文，Toast 为中文
- **AND** `web/apps/labelstudio/src/pages/Settings/DangerZone.jsx` 中三种操作的 `requiredWord` 仍为 `cache`、`tabs`、`delete`，输入框校验仍按不区分大小写与去空格匹配这三个英文词，输入中文或其他文本时确认按钮保持禁用
- **AND** 输入正确英文确认词后操作可提交，`data-testid` 仍为 `danger-zone-confirm-modal`、`danger-zone-cancel-button`、`danger-zone-confirm-button`、`danger-zone-confirmation-input`

#### Scenario: S5 标注界面页仅外层 UI 框架中文化

- **GIVEN** 中文态进入 Labeling Interface 子页
- **WHEN** 检查页面外层框架与标签参数检查器
- **THEN** 保存/取消按钮、代码与可视化切换、编辑器工具栏提示、模板搜索框占位符、未保存变更提示弹窗与模板弹窗按钮为中文，`Config.jsx`、`TemplatesList.jsx`、`UnsavedChanges.tsx` 通过字典渲染这些文案
- **AND** 标签参数检查器字段名（如 `Width of region borders`、`Data field name`）与模板库名称/描述保持英文，`web/apps/labelstudio/src/pages/CreateProject/Config/recipes.js`、`tags.js`、`Config.test.jsx`、`CreateProject.test.jsx` 无 diff 且测试通过

#### Scenario: S6 模型与预测子页双语

- **GIVEN** 中文态进入 Model 与 Predictions 子页并打开新增/编辑/删除相关弹窗
- **WHEN** 检查页面标题、列表空态、表单标签、按钮、确认弹窗与提示
- **THEN** `MachineLearningSettings.jsx`、`MachineLearningList.jsx`、`Forms.tsx`、`ModelTrainingSection.tsx`、`StartModelTraining.jsx`、`TestRequest.jsx` 与 `PredictionsSettings.jsx`、`PredictionsList.jsx`、`ImportPredictionsExample.jsx` 中的界面文案取自字典，中文态显示中文、英文态显示英文
- **AND** 字段 label/placeholder/aria 与确认弹窗文案双语化，后端返回的模型名、URL、ID 与状态原值不被改写

#### Scenario: S7 云存储子页与连接向导双语

- **GIVEN** 中文态进入 Cloud Storage 子页并打开新增 Source/Export Storage 弹窗
- **WHEN** 检查列表、摘要、弹窗步骤条、按钮、各厂商字段与校验提示
- **THEN** 中文态下「连接源存储 / 连接导出存储」标题、存储卡片/摘要字段、向导步骤标题、上一步/下一步/测试连接/保存并同步/完成按钮、各厂商（S3、GCS、Azure、Azure SPI、GCS WIF、Databricks、Local Files、Redis）字段 label、description 与必填校验文案为中文
- **AND** 英文态下上述文案为对应英文；`StorageProviderForm` 字段 `label` / `description` 支持函数形式且既有字符串写法保持兼容
- **AND** 存储类型专有名词（如 `Amazon S3`）、bucket 名、URL 与密钥值不被改写

#### Scenario: S8 Webhooks 页双语

- **GIVEN** 中文态与英文态分别进入 Webhooks 子页
- **WHEN** 打开空态、新增/编辑弹窗、删除确认与详情页事件列表
- **THEN** `WebhookPage.jsx`、`WebhookList.jsx`、`WebhookDetail.tsx` 的页面标题、说明、空态、表单标签与占位符、事件分组与选项说明、删除确认弹窗、状态与操作提示取自字典，两语言显示对应文案
- **AND** Webhook 名称、URL、ID 与事件标识值保持原样；`WebhookPage.title` 返回当前语言文案

### Requirement: 共享表单契约兼容与既有测试语言环境固定

设置页复用的共享表单操作区 MUST 保持既有调用方默认输出英文不变，仅通过可选属性扩展中文化能力；依赖英文界面文案的既有测试 MUST 仅在测试内固定英文语言环境，断言内容与数量不可修改。

#### Scenario: S9 共享表单组件默认契约向后兼容

- **GIVEN** `web/libs/app-common/src/forms/form.tsx` 与 `web/libs/app-common/src/forms/settings.ts`
- **WHEN** 分别以不传新增属性与传入 `savingLabel` / `savedLabel` 渲染 `FormActions`，并检查既有测试与令牌设置弹窗
- **THEN** 未传入新增属性时 `FormActions` 仍渲染 `Save`、保存中 `Saving...`、成功后 `Saved`；传入属性时对应状态显示传入文案；`FormActionsProps` 包含可选 `savingLabel` 与 `savedLabel`
- **AND** `web/libs/app-common/src/forms/settings.ts`、`web/libs/app-common/src/forms/forms-parts.test.tsx`、`web/libs/app-common/src/forms/forms.test.tsx`、`web/libs/app-common/src/blocks/TokenSettingsModal/**` 无 diff，且 `cd web && bun test libs/app-common/src/forms` 通过

#### Scenario: S10 既有英文断言测试固定语言环境后原样通过

- **GIVEN** `web/apps/labelstudio/src/pages/FormsKit.parity.test.tsx`、`web/libs/app-common/src/blocks/StorageProviderForm/components/provider-form.test.tsx`、`web/libs/app-common/src/blocks/StorageProviderForm/components/form-footer.test.tsx`、`web/libs/app-common/src/blocks/StorageProviderForm/StorageProviderForm.test.tsx`、`web/libs/app-common/src/blocks/StorageProviderForm/StorageProviderForm.parity.test.tsx`、`web/apps/labelstudio/src/pages/Settings/StorageSettings/__tests__/StorageSet.test.jsx`、`web/apps/labelstudio/src/pages/Settings/StorageSettings/__tests__/StorageSummary.error.test.jsx`
- **WHEN** 检查上述 7 个测试文件 diff 并执行它们对应的测试
- **THEN** 每个文件仅新增固定 `en-US` 语言环境的初始化语句（及所需 import），不删除、跳过或改写任何断言与查询语句；`git diff` 中不出现 `expect(`、`getBy`、`queryBy`、`findBy` 等断言/查询行的删改
- **AND** 上述测试与 `cd web && bun test libs/app-common/src/blocks/StorageProviderForm`、`cd web && bun test apps/labelstudio/src/pages/FormsKit.parity.test.tsx`、`cd web && bun test apps/labelstudio/src/pages/Settings/StorageSettings` 均退出码为 0

### Requirement: 主应用页面与共享组件双语渲染

账号设置页、组织/成员/模型仓库、项目列表与项目内页入口、新建项目与导入弹窗、导出页、占位页以及共享 UI/app-common 中可见的界面文案 MUST 按当前语言渲染；切换语言后已打开的页面 MUST 即时更新，无需刷新或重新导航；专有名词、项目/用户数据与接口字段值 MUST 保持原样。

#### Scenario: S1 账号设置全部分区中英文渲染

- **GIVEN** `web/libs/app-common/src/pages/AccountSettings/AccountSettings.tsx`、`sections/index.tsx`、`sections/Profile.tsx`、`sections/PersonalInfo.tsx`、`sections/EmailPreferences.tsx`、`sections/MembershipInfo.tsx`、`sections/PersonalJWTToken.tsx`、`sections/PersonalAccessToken.tsx`、`sections/Hotkeys.tsx`、`sections/Hotkeys/*.tsx`、`components/ProjectHotkeyScopeSelector.tsx` 与 `web/libs/app-common/src/blocks/TokenSettingsModal/index.tsx`
- **WHEN** 分别以 `zh-CN` 与 `en-US` 渲染 `/user/account/personal-info` 及账号设置其它分区
- **THEN** 页面标题、侧栏分区名、表单 label/placeholder、按钮、说明、确认弹窗与 Toast 均取自字典；中文态下 `AccountSettingsPage` 标题与分区名显示中文（如 `My Account` 对应「我的账号」、`Profile` 对应「个人资料」、`Hotkeys` 对应「快捷键」、`Email Preferences` 对应「邮件偏好」、`Membership Info` 对应「会员信息」），英文态显示原文
- **AND** 上述文件中除字典 key、项目/用户数据与专有名词外，不再保留硬编码的英文字符串作为界面文案；浏览器标签页标题随语言变化

#### Scenario: S2 主应用页面与项目入口文案双语化

- **GIVEN** `web/apps/labelstudio/src/pages/Projects/ProjectsList.jsx`、`web/apps/labelstudio/src/pages/Projects/Projects.jsx`、`web/apps/labelstudio/src/pages/DataManager/DataManager.jsx`、`web/apps/labelstudio/src/pages/Organization/**`、`web/apps/labelstudio/src/pages/CreateProject/**`、`web/apps/labelstudio/src/pages/ExportPage/ExportPage.tsx`、`web/apps/labelstudio/src/pages/Placeholder/**` 与 `web/apps/labelstudio/src/pages/index.js`
- **WHEN** 分别以 `zh-CN` 与 `en-US` 检查上述页面与项目内页顶栏
- **THEN** 项目卡片菜单的 `Settings` / `Label`、数据管理器顶栏的 `Settings` / `Labeling` / `Instructions` / `Labeling Instructions`、项目列表标题与操作、组织/成员/邀请/模型仓库空态与操作、新建项目向导与导入弹窗、导出页表单与按钮、占位页标题均取自字典，中文态为中文、英文态为对应英文
- **AND** 新建项目 `CreateProject/Config/recipes.js`、`tags.js` 的模板数据与标签参数检查器字段名保持原样；项目名称、模型名称、URL、ID 与用户数据不被翻译

#### Scenario: S3 共享 UI 与 app-common 默认文案向后兼容

- **GIVEN** `web/libs/ui/src/lib/modal-window/confirm-dialog.tsx`、`modal-window.tsx`、`property-table/property-table.tsx`、`select/select.tsx`、`input/input.tsx`、`text-area/text-area.tsx`、`toast/toast.tsx`、`shad/window` 关闭按钮，以及 `web/libs/app-common/src/forms/**`、`web/libs/app-common/src/components/step-up/**`、`web/libs/app-common/src/components/state-chips/**`、`web/libs/app-common/src/blocks/**`
- **WHEN** 不传新增可选属性渲染上述共享组件，并传入当前语言文案属性再次渲染
- **THEN** 不传属性时默认输出与改动前一致（如 `ConfirmDialog` 默认 `Cancel`、`FormActions` 默认 `Save` / `Saving...` / `Saved`、`Select` 加载文案仍为 `Loading...`）
- **AND** 传入翻译后的属性或通过组件内部 `useT()` 时显示当前语言文案；表单校验、离开确认、step-up 与状态标签的可见提示在中文态为中文、英文态为英文

#### Scenario: S4 T04 保留英文清单与中英结合风格

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/` 与业务组件中的专有名词、数据与标签参数
- **WHEN** 检查中文态页面与字典值
- **THEN** `Webhooks`、`Amazon S3`、`GCS`、`Azure`、`Redis`、`JSON`、`CSV`、键盘按键名、模板库名称、标签参数检查器字段名与 Danger Zone 确认词 `cache` / `tabs` / `delete` 保持英文原样；项目名、用户名、模型名、存储桶名、URL、API 字段值不进入字典且不被翻译
- **AND** 中文态界面 prose 为中文，专有名词以英文嵌入中文句子（如「连接 S3 存储」「Webhooks 设置」），不出现整句英文或中英文重复并列

#### Scenario: S5 语言切换即时刷新

- **GIVEN** 账号设置页、项目列表页、组织页或新建项目页已打开
- **WHEN** 通过账号菜单把语言从中文切换为 English，再切回中文
- **THEN** 当前页面的菜单、标题、正文、弹窗与 aria 文案即时切换为对应语言，无需刷新或重新导航
- **AND** 原有 `getLocale` / `setLocale` / `subscribeLocale` / `useT` 契约与 `preferred-language` 本地持久化保持不变

### Requirement: DataManager 全量双语与本地化格式

DataManager 库所有可见界面文案 MUST 按当前语言渲染，动态生成的列/筛选/校验/提示文案 MUST 在使用时按当前语言求值，日期、相对时间、数字与文件大小 MUST 按当前语言格式化；专有名词与数据值 MUST 保持原样。

#### Scenario: S6 DataManager 界面文案双语化

- **GIVEN** `web/libs/datamanager/src/components/**`、`web/libs/datamanager/src/stores/**`、`web/libs/datamanager/src/sdk/**` 与 `web/libs/datamanager/src/utils/**`
- **WHEN** 分别以 `zh-CN` 与 `en-US` 打开 `/projects/:id/data`
- **THEN** 工具栏按钮与 tooltip、Tab 标签、筛选器名称/操作符/占位符、列选择与表头、空态与加载态、单元格视图、行操作菜单、设置弹窗、错误与成功提示、aria-label 均取自字典；中文态显示中文（如 `Cloud Storage` 之外的通用 UI 文案），英文态显示对应英文
- **AND** 上述文件不再使用硬编码英文界面字面量；任务数据、标注内容、字段名、项目名、用户/标注者名与 URL 不被翻译

#### Scenario: S7 DataManager 动态文案与校验消息按当前语言求值

- **GIVEN** DataManager 的过滤器类型定义、列定义、设置项、空态文案与校验消息在模块加载后被使用
- **WHEN** 在 DataManager 页面打开后切换语言，以及切换语言后新建筛选/打开设置菜单/触发校验
- **THEN** 已渲染的文案随语言即时更新，新建筛选器/设置项的 label、placeholder、选项与校验消息使用切换后的语言，不出现启动时语言被固化的情况
- **AND** 校验逻辑与筛选行为不变，仅提示文案随语言变化

#### Scenario: S8 DataManager 日期、数字与文件大小本地化

- **GIVEN** DataManager 中显示时间、任务数量、标注数量或文件大小的单元格与摘要
- **WHEN** 分别以 `zh-CN` 与 `en-US` 渲染
- **THEN** 日期与时间使用当前语言的 `Intl` 日期格式、数字使用当前语言的千分位/格式、文件大小使用统一 `B` / `KB` / `MB` / `GB` 单位并保持数值一致
- **AND** 排序、筛选与接口请求参数仍使用原始值，不因显示格式化而改变数据行为

### Requirement: 字典域组织与验证

本次新增字典 MUST 沿用既有 i18n 约定：按键集合约束英文文件、保持键集合一致性，且不修改翻译引擎与语言状态契约；既有英文断言测试 MUST 仅在测试内固定 `en-US` 语言环境。

#### Scenario: S9 字典键集合一致且引擎契约不变

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/`、`en-US/` 与其 `index.ts`
- **WHEN** 执行 `cd web && bun run test:unit libs/core/src/lib/i18n`
- **THEN** `zh-CN` 与 `en-US` 新增域均被合并导出，英文域以 `satisfies Record<MessageKey, string>` 约束，两语言键集合完全一致的测试通过
- **AND** `web/libs/core/src/lib/i18n/translate.ts`、`hooks.ts`、`state.ts` 与 `web/package.json`、`web/bun.lock` 无 diff

#### Scenario: S10 既有英文断言测试固定语言环境后原样通过

- **GIVEN** 本变更修改范围内的既有 `*.test.*` / `*.spec.*`（app-common、ui、datamanager、apps/labelstudio）
- **WHEN** 检查测试文件 diff 并执行对应测试
- **THEN** 依赖英文界面文案的测试仅在初始化处新增 `setLocale("en-US")` 及必要 import，断言与查询语句行无删改
- **AND** 对应测试、`cd web && bun run test:unit libs/datamanager`、`cd web && bun run test:unit libs/app-common/src/forms`、`cd web && bun run test:unit apps/labelstudio/src/pages/FormsKit.parity.test.tsx` 均退出码为 0

### Requirement: LSF 编辑器可见 UI 双语渲染

标注编辑器 LSF 所有可见界面文案 MUST 按当前语言渲染，包括工具栏、侧栏、面板、弹窗、快捷键、空态、确认提示、校验与资源加载错误；模块级静态文案与错误构造函数 MUST 在使用时按当前语言求值；专有名词、模板标签名、URL 与用户数据 MUST 保持原样。

#### Scenario: S1 编辑器工具栏、顶栏、底栏与侧栏双语化

- **GIVEN** `web/libs/editor/src/components/TopBar/**`、`BottomBar/**`、`Toolbar/**`、`Tools/**`、`SidePanels/**`、`AnnotationsCarousel/**`、`CurrentEntity/**` 与 `core/settings/editorsettings.js`
- **WHEN** 分别以 `zh-CN` 与 `en-US` 打开标注编辑页
- **THEN** 工具按钮与 tooltip、提交/更新/跳过/撤回等操作按钮、面板标题与折叠按钮、区域列表与标签选择器、设置项 label/description、空态与加载态均取自字典
- **AND** 中文态显示中文、英文态显示对应英文；`web/libs/editor/src` 中上述范围不再保留硬编码英文界面字面量；标注内容、标签名、任务数据与模板标签名保持原样

#### Scenario: S2 编辑器面板、弹窗与高级功能双语化

- **GIVEN** `web/libs/editor/src/components/Comments/**`、`Taxonomy/**`、`NewTaxonomy/**`、`Timeline/**`、`TaskSummary/**`、`Dialog/**`、`InstructionsModal/**`、`Settings/**`、`ml-interactive/**` 与快捷键帮助组件
- **WHEN** 分别以 `zh-CN` 与 `en-US` 打开评论、分类、时间轴、任务汇总、快捷键、指令、设置与 ML 交互操作栏
- **THEN** 标题、说明、占位符、按钮、确认弹窗、空态、状态与 aria/tooltip 均取自字典，中文态为中文、英文态为对应英文
- **AND** 快捷键按键名、模型名、用户/评论者名、分类标签值与时间轴数据保持原样

#### Scenario: S3 编辑器校验与资源加载错误提示双语化

- **GIVEN** `web/libs/editor/src/utils/messages.jsx` 及标签校验、对象加载错误（音频、S3、CORS、视频等）与通用内部错误提示
- **WHEN** 分别以 `zh-CN` 与 `en-US` 触发标签校验失败、资源加载失败与内部错误，并在页面打开后切换语言再次触发
- **THEN** 错误提示的说明性 prose 为当前语言，且模板标签名、字段名、URL、技术错误详情与 `data-testid` 保持原样
- **AND** 错误消息的返回形态（字符串或 JSX）与调用方既有契约兼容；在模块加载后切换语言不会冻结为加载时文案

#### Scenario: S4 语言切换在编辑器与独立运行场景同步

- **GIVEN** 主应用内通过动态加载挂载的 LSF，以及独立 bundle / iframe / 外部嵌入方式运行的 LSF
- **WHEN** 在宿主中切换语言，或在编辑器打开后通过语言入口切换语言
- **THEN** 同页动态加载场景下，编辑器订阅 core 语言状态并在不刷新页面的情况下更新全部可见文案；独立 bundle / iframe 场景通过初始 locale 注入与 `storage` 事件或 `postMessage` 桥接，在收到语言变化后更新可见文案
- **AND** 既有 LSF 初始化参数、事件与销毁流程保持兼容；未注入语言时回退默认 `zh-CN`，非法语言值回退默认值

#### Scenario: S5 编辑器日期、数字与文件大小本地化

- **GIVEN** 编辑器中显示相对时间、任务数量、时长或文件大小的位置
- **WHEN** 分别以 `zh-CN` 与 `en-US` 渲染
- **THEN** 日期与相对时间使用当前语言格式化、数字使用当前语言的千分位/格式、文件大小使用统一 `B` / `KB` / `MB` / `GB` 单位并保持数值一致
- **AND** 底层时间戳与标注/任务数据不变，格式化不改变提交或回调中的数据值

#### Scenario: S6 T04 保留英文清单与中英结合风格

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/` 与编辑器界面中的专有名词、模板标签名与用户数据
- **WHEN** 检查中文态编辑器与字典值
- **THEN** 模板标签名、标签参数检查器字段名、快捷键按键名、品牌/产品名、协议与厂商名、数据格式与 Danger Zone 确认词保持英文原样；用户数据、标注内容、URL 与 API 字段值不进入字典且不被翻译
- **AND** 中文态界面 prose 为中文，专有名词以英文嵌入中文句子，不出现整句英文或中英文重复并列

### Requirement: 前端剩余边缘文案与字典约定

`i18n-app-and-datamanager` 边界之外的前端残留可见文案 MUST 补齐双语；新增字典 MUST 沿用既有键集合约束且不破坏翻译引擎契约；既有英文断言测试 MUST 仅在测试内固定 `en-US` 语言环境；本次不修改任何后端与 Django 模板文案。

#### Scenario: S7 前端边缘页面与组件补漏

- **GIVEN** `web/apps/labelstudio/src/pages/Placeholder/**`、`DesignSystemShowcase/**`、`web/apps/labelstudio/src/components/**`、`providers/**`、`utils/**`、`services/**`、`web/libs/app-common/src/**` 与 `web/libs/ui/src/**` 中尚未接入字典的可见文案
- **WHEN** 检查源码并在中英文态下打开占位页、设计系统展示页及通用通知/错误/确认提示
- **THEN** 上述范围内用户可见的标题、说明、按钮、提示、确认弹窗与 aria 均取自字典，中文态为中文、英文态为对应英文
- **AND** 已由 `i18n-app-and-datamanager` 完成的页面与组件不回归；后端 Django 页面、接口错误原文与邮件模板不在本次改动内

#### Scenario: S8 字典键集合一致且编辑器语言桥接契约稳定

- **GIVEN** `web/libs/core/src/lib/i18n/locales/zh-CN/`、`en-US/` 与其 `index.ts`
- **WHEN** 执行 `cd web && bun run test:unit libs/core/src/lib/i18n`
- **THEN** 新增 `editor` 域与边缘补漏 key 在两语言中合并导出，英文域以 `satisfies Record<MessageKey, string>` 约束，键集合一致性测试通过
- **AND** `translate.ts` 无 diff；`hooks.ts` / `state.ts` 如有新增桥接辅助导出则保持 `getLocale` / `setLocale` / `subscribeLocale` / `useT` 既有签名与行为不变，`web/package.json`、`web/bun.lock` 无 diff

#### Scenario: S9 既有英文断言测试固定语言环境后原样通过

- **GIVEN** 本变更修改范围内的既有 `*.test.*` / `*.spec.*`（editor、app-common、ui、apps/labelstudio）
- **WHEN** 检查测试文件 diff 并执行对应测试
- **THEN** 依赖英文界面文案的测试仅在初始化处新增 `setLocale("en-US")` 及必要 import，断言与查询语句行无删改
- **AND** 对应测试、编辑器相关聚焦测试与新增语言桥接测试均退出码为 0
