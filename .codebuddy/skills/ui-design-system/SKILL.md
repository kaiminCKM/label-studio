---
name: ui-design-system
description: 当新增或修改前端页面、组件、样式、交互或需要核对 Label Studio 设计系统与可访问性时使用。
---

# UI 设计系统与样式

完整细则见 `.cursor/rules/design.mdc`、`tailwind.mdc`、`react.mdc` 与根目录 `DESIGN.md`；本技能是执行时的高频规则清单。

## 1. Token 与样式

- 语义 token 定义在 `web/libs/ui/src/tokens/tokens.js`，前缀定义在 `web/libs/ui/src/tokens/tokens.prefix.css`。
- 只用语义化工具类：间距用 `p-tight`/`m-base`，字号行高用 `text-body-medium`，颜色用 `bg-primary-surface` 等；禁止 `p-200`、`text-16`、`bg-grape-600` 等默认数值类或调色板类名。
- 禁止硬编码颜色、间距、字号；不写破坏暗色模式的内联主题样式。
- 禁用文本统一用 `text-neutral-content-subtlest`。
- 中性元素（标签、无情感倾向的图表）配强调色时：

| 状态 | 文本 | 背景 |
| --- | --- | --- |
| 默认 | `-bold` | `-subtlest` |
| Hover | `-bold` | `-subtle` |
| Active | `-subtlest` | `-base` |
| 图表 | 不适用 | `-base` |

- CSS Module 中通过组件级变量引用语义 token（如 `--component-bg: var(--color-neutral-surface)`），不在组件内写死色值。
- Canvas/JS 绘制无法使用 CSS 变量时使用 `@humansignal/ui` 的 `getTokenColor('--color-primary-surface')`。
- 尺寸尽量用 `rem`，确有必要可用 `px`；组件 token 必须引用语义 token。

## 2. 组件库与复用

- 组件统一从 `@humansignal/ui` 导入，图标从 `@humansignal/icons` 导入，工具从 `@humansignal/core` 导入；禁止直接引用 `web/libs/ui/src/shad`。
- 新增组件前先查 `@humansignal/ui` 与 Storybook 是否已有同类组件或可组合方案；不要重复造 `<Button>`、`<Message>`、`<Tooltip>`。
- 常用映射：原生 `<button>` → `<Button>`；自定义信息框 → `<Message>`；自定义提示 → `<Tooltip>`；无数据/无搜索结果 → `<EmptyState>`（含 icon、title、description、actions）。
- 共享 UI 组件结构：`component-name/{component-name.tsx,component-name.module.css,component-name.stories.tsx,component-name.test.tsx,index.ts}`。
- 共享 UI 组件必须补 Storybook story；可先用 `cd web && bun run ui:serve` 本地查看。
- 文件命名：`@humansignal/ui` 组件用 kebab-case；应用内组件与同目录既有命名保持一致。

## 3. 交互与布局

- **主按钮唯一**：一个屏幕只允许一个 `primary`/`filled` 主 CTA；按钮组主次顺序：右对齐从右到左，左对齐从左到右。
- 状态变体沿用 `primary` / `neutral` / `positive` / `negative` / `warning` / `gradient`；尺寸沿用 `smaller` / `small` / `medium` / `large`；外观沿用 `filled` / `outlined` / `string`。
- Modal：操作按钮放 footer；默认右对齐；Previous 左对齐；破坏性操作需确认，高影响操作需输入名称/DELETE 校验；避免 modal 叠 modal。
- 设置/配置页使用显式保存按钮，不自动保存。
- 响应式：移动优先；至少核对 375px、768px、1024px+；使用语义间距和字号断点组合（如 `p-tight md:p-base lg:p-wide`）。
- 文案：按钮与导航用 Title Case，标题/标签/正文用 Sentence case；按钮使用动作动词；错误提示明确可操作。

## 4. 可访问性（WCAG 2.1 AA）

- 所有交互元素可键盘访问，Tab 顺序合理，焦点指示可见（至少 3:1 对比度），支持 Esc/Enter/Space/方向键；除 modal 外无焦点陷阱。
- 文本对比度至少 4.5:1；颜色不能是唯一信息载体。
- 使用语义 HTML 与必要 ARIA；图片有 alt；表单错误可被辅助技术读取；支持 200% 缩放不丢内容。
- Canvas 与自定义交互控件需核对键盘与焦点行为。

## 5. 反模式清单

- 使用非 token 数值类或硬编码颜色/间距/字号。
- 已有可复用组件时另起炉灶，或直接用原生 `<button>`。
- 从 `web/libs/ui/src/shad` 直接导入。
- 一个屏幕多个主按钮、破坏性操作无确认、设置自动保存。
- 共享 UI 组件缺 Storybook story。
- 忽略键盘访问、焦点可见性、对比度或响应式布局。
