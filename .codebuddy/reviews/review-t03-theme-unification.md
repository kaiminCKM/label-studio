---
change: t03-theme-unification
reviewed_at: 2026-12-22
scope_commit: a773baa
status: closed
---

# Review: t03-theme-unification

复评结论：首轮阻断 B1 与建议 G1、存量债务 D1/D2 均已修复并验证，无遗留阻断与建议项。

## 处理状态

| 编号 | 级别 | 问题 | 位置 | 状态 |
| --- | --- | --- | --- | --- |
| B1 | 阻断 | 新建 `AccountMenu.prefix.css` 使用硬编码间距 `padding: 4px`、`gap: 2px`，未使用语义 spacing token | `web/apps/labelstudio/src/components/AccountMenu/AccountMenu.prefix.css:29,32` | 已修（工作区：改为 `var(--spacing-tighter)` / `var(--spacing-tightest)`） |
| G1 | 建议 | 任务文档仍写「自评审：未执行」，`tasks.md` 自评审项未勾选；本次 `/review` 已执行需按结论补记 | `docs/roadmap/tasks/T03-深浅色主题统一.md:78`、`openspec/changes/t03-theme-unification/tasks.md:92` | 已修（工作区：补记评审与修复结论并勾选） |
| D1 | 存量债务 | 本地 Django 实际首屏脚本 `handleThemeColor` 无 localStorage 异常兜底且缺失偏好默认 Light，与 `index.html` 新脚本行为不一致 | `label_studio/templates/base.html:27-38`、`label_studio/templates/simple.html:33-49` | 已修（工作区：两个模板均对齐 `index.html` 逻辑） |
| D2 | 存量债务 | `ProjectStateAPI` 未向 `ProjectSerializer` 传 `request`/`user_cache` 上下文，`/api/dm/project` 返回 500 `KeyError: 'user_cache'` | `label_studio/data_manager/api.py:713` | 已修（工作区：补充 `context={'request': request}`，接口返回 200） |

## 验收句核对

| 编号 | 验收句 | 判定 | 证据 |
| --- | --- | --- | --- |
| S1 | 两处账号下拉均渲染 `AccountMenu` 主题子菜单（主题/浅色/深色/跟随系统），移除 `ThemeToggle` 引用与渲染，`@humansignal/ui` 导出保持 | 已实现 | `web/apps/labelstudio/src/components/AppShell/AppTopbar.jsx:13,63`、`web/apps/labelstudio/src/components/Menubar/Menubar.jsx:27,193`、`web/apps/labelstudio/src/components/AccountMenu/ThemeSubmenu.jsx:5-8`、`web/apps/labelstudio/src/components/Theme/ThemeOptions.tsx:5-9`；两文件无 `ThemeToggle` 引用；`web/libs/ui/src/lib/ThemeToggle/ThemeToggle.tsx:16,27-29`、`web/libs/ui/src/index.ts:12` 导出仍在 |
| S2 | 主题选项选中态正确；点击「深色」写入 `Dark`/应用 `dark`/更新 `themeAtom` 并关闭下拉；浅色/Auto 同理 | 已实现 | `web/apps/labelstudio/src/components/Theme/ThemeOptions.tsx:15-31`（`role="menuitemradio"`、`aria-checked`、点击切换并关闭菜单）、`web/apps/labelstudio/src/components/Theme/ThemeController.tsx:96-107`（写本地并更新偏好）、`:61-65`（写 `data-color-scheme` 与 `themeAtom`）、`web/apps/labelstudio/src/components/Theme/themePreference.ts:11-15,50-60`；本地 Chrome 验证切换三项与菜单关闭 |
| S3 | `/` 与 `/projects/:id/data` 由 `RootPage` 挂载同一根级控制器并覆盖 AppShell/Menubar 分支；键仍为 `preferred-color-scheme`，值 Light/Dark/Auto，属性 light/dark | 已实现 | `web/apps/labelstudio/src/app/RootPage.jsx:10-14` 包 `ThemeController` + `AppShell`；`web/apps/labelstudio/src/components/AppShell/AppShell.jsx:14-24`（Menubar 分支）与 `:28-35`（AppShell 分支）均在其内；`themePreference.ts:3-5,58-60`；本地两页面值验证 |
| S4 | `Auto` 下系统配色变化实时更新 `data-color-scheme` 与 `themeAtom`；切换 `Light` 后保持；卸载移除监听 | 已实现 | `ThemeController.tsx:52-59`（matchMedia change 订阅与清理）、`:61-65`（应用并 `setAppliedTheme`）、`themePreference.ts:50-56`；本地 CDP 模拟系统 light/dark 切换验证 |
| S5 | `index.html` 主模块前同步脚本按本地偏好/Auto/缺失解析并设置 `data-color-scheme`，异常回退系统；Dark 首屏无浅色闪烁 | 已实现 | `web/apps/labelstudio/src/index.html:10-24,28`；`label_studio/templates/base.html:26-42` 与 `label_studio/templates/simple.html:33-49` 首屏脚本已与 `index.html` 对齐；本地设置 `Dark` 并阻断主模块脚本验证首屏属性已为 `dark` |
| S6 | `User.preferences` JSONField 与迁移；GET/PATCH `/api/current-user/preferences` 校验、合并、400 与未登录拒绝 | 已实现 | `label_studio/users/models.py:126-130`；`label_studio/users/migrations/0014_user_preferences.py:12-19`；`label_studio/users/serializers.py:363-372`；`label_studio/users/api.py:497-513`；`label_studio/users/urls.py:33`；`label_studio/users/tests/test_preferences_api.py:15-71` |
| S7 | 登录后按服务端优先/本地兜底同步；切换写本地并 PATCH `light/dark/system`；失败回退本地不阻断 | 已实现 | `web/apps/labelstudio/src/config/ApiConfig.js:12-13`；`ThemeController.tsx:67-94`（GET 一次、校验、写回）、`:96-107`（先本地再 PATCH、`suppressError` 与捕获）；`themePreference.ts:11-21`；本地 Network 与接口阻断验证通过 |
| S8 | 深色 `--color-primary-content` 对 `--color-primary-emphasis` 对比度 ≥4.5:1，测试通过；token 由 JSON 生成 | 已实现 | `web/design-tokens.json:610-634`（dark content `brand.300`、content-hover `brand.200`）；`web/libs/ui/src/tokens/tokens.prefix.css:664-667,674-675`；`web/libs/ui/src/tokens/theme-contrast.test.ts:69-75`；`AppShell.prefix.css:130-133`；测试 3 pass，侧栏实测 4.84:1 |
| S9 | 深色页面底比卡片/表格行/筛选栏/弹窗表面更暗；所有 `--color-component-*` 两段齐全且取值不同；生成命令幂等 | 已实现 | `web/design-tokens.json:2349-2492`（page dark `sand.900`，表面 dark `sand.850`）；`tokens.prefix.css:893-909` 及 12 个 `--color-component-*` 两段均存在且取值不同；`theme-contrast.test.ts:77-99`；`bun run design-tokens` 退出码 0 |
| S10 | 壳层/菜单深色容器背景与语义表面一致，无浅色底；侧栏当前项对比度 ≥4.5:1；自定义子菜单用语义 token | 已实现 | `AppShell.prefix.css:4,21,130-133`、`Menubar.prefix.css:15`、`Menu.prefix.css:10,130-131`、`AccountMenu.prefix.css:33-36,49-52`；本地深色实测 body/sidebar/topbar 背景 `rgb(38 37 34)`，侧栏当前项 4.84:1 |
| S11 | DesignSystem/Showcase 无硬编码颜色，深色采样页面无浅色块/不可读文本；数据管理器/编辑器画布与工具条随主题 | 已实现 | `DesignSystem/StatusTag.jsx:2-6,17`、`FilterBar.jsx:17`、`TableContainer.jsx:12,27`、`DialogShell.jsx:27-29`、`MetricCard.jsx:17-34`、`DesignSystemShowcasePage.jsx:52-66`；目录 grep 无硬编码颜色；`web/libs/datamanager/src/components/App/App.prefix.css:4,10,59`、`web/libs/editor/src/components/App/App.prefix.css:4,13,129` 使用 `--color-neutral-*`；本地采样无高亮块/低对比文本，`web/libs/editor/**` 与 `web/libs/datamanager/**` 未改动 |
| S12 | 既有 `ThemeToggle`/`getCurrentTheme`/`resolveThemePreference`/`themeAtom` 导出与编辑器、playground 消费方不变；`useTokenColor` 随 `themeAtom` 更新 | 已实现 | `ThemeToggle.tsx:16,27-29`、`web/libs/ui/src/index.ts:12`；`TimeSeriesVisualizer.jsx:9,587`、`Timeline.ts:1,27`、`playground/.../TopBar.tsx:2,81` 未改；`web/libs/ui/src/hooks/useTokenColor.ts:10-25`；`ThemeController.tsx:61-65` |
| S13 | 指定 biome、theme-contrast 测试、build、ruff、pytest 全部退出码 0 且未放宽断言 | 已实现 | 复跑结果：biome 退出码 0（30 条既有 warning）、`bun test libs/ui/src/tokens/theme-contrast.test.ts` 3 pass、`bun run build` 退出码 0、ruff All checks passed、pytest 6 passed；记录见 `docs/roadmap/tasks/T03-深浅色主题统一.md:62-65` |
| S14 | 至少 2 张 `T03-主题-*.png` 真实界面截图；任务文档状态与验证记录、changelog 五段式、新文件 `git add` | 已实现 | `docs/roadmap/screenshots/T03-主题-账号主题菜单.png`、`T03-主题-首页深色态.png`、`T03-主题-数据管理深色态.png`、`T03-主题-标注编辑器深色态.png`；`docs/roadmap/tasks/T03-深浅色主题统一.md:3,60-78`；`.codebuddy/changelog.md:66-75`；新增文件已 staged |

## 边界越界

无。T03 改动均在 `proposal.md`「将改动」清单内；未触及 `web/libs/editor/**`、`web/libs/datamanager/**`、`web/libs/ui/src/lib/**`、`web/libs/core/**`、`web/apps/playground/**` 与红线区。

## 问题清单

### 阻断

- **B1**（已修）：`AccountMenu.prefix.css` 硬编码间距已改为 `var(--spacing-tighter)` / `var(--spacing-tightest)`。

### 建议

**风格档**

无。

**规划产物档**

无。

## 存量债务

无（D1、D2 已修复）。

## 同源问题

无

## 已忽略的阻断

无

## 结论

通过（B1、G1 已修复并复验；存量债务 D1、D2 已修复）。
