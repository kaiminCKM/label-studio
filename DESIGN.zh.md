> 中文翻译，原文：[DESIGN.md](DESIGN.md)。两者不一致时以原文为准。

# Label Studio 设计系统

## 目录

- [品牌与设计原则](#品牌与设计原则)
- [内容指南](#内容指南)
- [无障碍标准](#无障碍标准)
- [设计令牌](#设计令牌)
- [组件库](#组件库)
- [样式指南](#样式指南)
- [组件开发](#组件开发)
- [常见模式](#常见模式)
- [组件复用与最佳实践](#组件复用与最佳实践)
- [应避免的反模式](#应避免的反模式)
- [快速参考](#快速参考)

---

## 品牌与设计原则

**个性**：人性化、乐观、轻松、可靠、适应性强、精雕细琢。

**设计原则**：解决人的问题，增强人的能力，值得信赖，透明，整体，可预测。

---

## 内容指南

### 语气与语调

- 对话式、开放、清晰、实用
- 非正式、乐观、积极、友好
- 让用户感到被鼓励和有动力

### 写作风格

- 使用简短的句子，阅读难度控制在七年级水平或更低
- 全应用对同一元素使用相同名称（例如：标注用词选定 "category"，就始终用 "category"，不要混用 "type" 或 "group"）
- 尽可能使用主动语态以保证清晰（例如写 "Reviewers review and update annotations"，不写 "Annotations are reviewed by reviewers"）
- 标题、输入标签和控件使用句首大写（sentence case，例如 "Selection details"、"Email address"、"Enable notifications"）
- 按钮和导航项使用标题式大写（Title Case，例如 "Save Changes"、"Upload Dataset"、"View Documentation"）
- 使用缩写形式让语言更口语化（例如用 "can't"、"don't"、"it's"，而不是 "cannot"、"do not"、"it is"）

### UI 文案指南

**错误消息**：
- 清晰、具体、有帮助
- 告诉用户哪里出错以及如何修复

**反馈消息**：
- 积极、鼓励、信息充分

**标签与按钮**：
- 按钮使用动作动词（Save、Cancel、Upload）
- 标签简洁但有描述性
- 按钮使用标题式大写
- 标签使用句首大写

**链接**：
- 使用能指明目的地的描述性链接文本

### 术语

领域术语（Project、Task、Annotation 等）参见 `terminology.mdc` cursor 规则。

---

## 无障碍标准

需符合 **WCAG 2.1 Level AA**。

### 关键要求

**键盘导航**：
- ✅ 所有交互元素必须可键盘访问
- ✅ 界面内合理的 Tab 顺序
- ✅ 可见的焦点指示（对比度至少 3:1）
- ✅ 支持 ESC、Enter、Space、方向键
- ✅ 无焦点陷阱（模态框除外）
- ✅ 模态框/对话框关闭后焦点返回合适位置

**视觉**：
- 文本对比度至少 4.5:1
- 不得仅靠颜色传达信息
- 界面可缩放至 200% 而不丢失内容
- 所有图片提供替代文本

**结构**：
- 全程使用语义化 HTML
- 需要时使用 ARIA 属性
- 正确的标题层级（H1 → H2 → H3）
- 表单标签与输入框关联
- 错误消息通过 `aria-describedby` 关联到字段
- 动态内容使用 ARIA live 区域

---

## 设计令牌

**位置**：`web/libs/ui/src/tokens/tokens.prefix.css`

**始终使用语义化令牌**，不要用数值：

| 类别 | ✅ 使用语义化 | ❌ 不要使用数值 |
|----------|----------------|---------------------|
| **间距** | `p-tight`、`m-base`、`gap-wide` | `p-200`、`m-400`、`gap-600` |
| **排版** | `text-body-medium`、`text-label-small` | `text-16`、`text-14` |
| **颜色** | `bg-primary-surface`、`text-neutral-content` | `bg-grape-600`、`text-sand-800` |

### 颜色令牌

**语义颜色类别**：
- **Primary**：品牌色（grape/blue）
- **Neutral**：灰阶色（sand）
- **Positive**：成功状态（kale/green）
- **Negative**：错误状态（persimmon/red）
- **Warning**：警告状态（canteloupe/orange）
- **Accent**：装饰色（grape、blueberry、kale、kiwi、mango、canteloupe、persimmon、plum、fig、sand）

**颜色令牌结构**：
```css
/* Surface colors (for backgrounds of interactive elements) */
--color-primary-surface
--color-primary-surface-hover
--color-primary-surface-active

/* Content colors (for text) */
--color-neutral-content
--color-neutral-content-subtle
--color-neutral-content-subtler
--color-neutral-content-subtlest  /* Use for disabled text */

/* Background colors (for page/container backgrounds) */
--color-neutral-background
--color-primary-background

/* Border colors */
--color-neutral-border
--color-primary-border-subtle

/* Icon colors */
--color-primary-icon
--color-negative-icon
```

**强调色**（标签、图表、分类）：
- 默认：`-bold` 文字，`-subtlest` 背景
- 悬停：`-bold` 文字，`-subtle` 背景
- 激活：`-subtlest` 文字，`-base` 背景
- 图表：`-base` 背景

### 间距令牌

**语义刻度**：
- `--spacing-tightest` / `tightest`：2px
- `--spacing-tighter` / `tighter`：4px
- `--spacing-tight` / `tight`：8px
- `--spacing-base` / `base`：16px
- `--spacing-wide` / `wide`：24px
- `--spacing-wider` / `wider`：32px
- `--spacing-widest` / `widest`：40px

### 排版令牌

**语义刻度**：
- `text-body-smallest` / `--font-size-body-smallest`：10px
- `text-body-smaller` / `--font-size-body-smaller`：12px
- `text-body-small` / `--font-size-body-small`：14px
- `text-body-medium` / `--font-size-body-medium`：16px
- `text-label-small` / `--font-size-label-small`：14px
- `text-label-medium` / `--font-size-label-medium`：16px
- `text-title-small` / `--font-size-title-small`：18px
- `text-title-medium` / `--font-size-title-medium`：20px
- `text-title-large` / `--font-size-title-large`：24px

### 深色模式

使用语义化令牌时自动适配。绝不使用硬编码颜色、数值令牌（grape-600）或内联颜色样式。


---

## 组件库

### 位置

所有共享 UI 组件都在 `@humansignal/ui` 包中：
- 源码：`web/libs/ui/src/lib/`
- 导入：`import { Button, Badge } from '@humansignal/ui';`

### 组件查找

浏览 `@humansignal/ui` 中可用的组件：
- **源码**：`web/libs/ui/src/lib/`
- **Storybook**：运行 `yarn nx storybook storybook`（端口 4400）

**重要**：创建新组件前务必先检查 `@humansignal/ui`。信息提示框用 `Message`，空状态用 `EmptyState`，用 `Button` 而非 `<button>`。

### 导入模式

```tsx
// UI components
import { Button, Badge, Message } from '@humansignal/ui';

// Icons
import { IconCheck, IconCross } from '@humansignal/icons';

// Core utilities
import { cn } from '@humansignal/core';
```

### shadcn/ui 集成

部分组件基于 shadcn/ui 构建。始终通过 `@humansignal/ui` 导入，不要从 `/src/shad/` 直接导入。

---

## 样式指南

### Tailwind CSS

完整规范见 `tailwind.mdc`。

**使用语义化工具类**：`p-tight`、`bg-primary-surface`、`text-body-medium`（不要用 `p-200`、`bg-grape-600`、`text-16`）

**响应式**：`sm:`、`md:`、`lg:` 工具类

### CSS Modules

`.module.css` 与组件放在同一目录。

**组件令牌模式**：
```css
.base {
  --background-color: var(--color-primary-surface);
  --text-color: var(--color-primary-surface-content);
  background-color: var(--background-color);
  color: var(--text-color);
}

.variant-neutral {
  --background-color: var(--color-neutral-surface);
  --text-color: var(--color-neutral-content);
}
```

**在 CSS 中使用 Tailwind**：`@apply flex items-center gap-tight;`

**Canvas 元素**：

对于无法使用 CSS 变量的 canvas / JS 渲染，使用 `getTokenColor`：

```tsx
import { getTokenColor } from '@humansignal/ui';
ctx.fillStyle = getTokenColor('--color-primary-surface');
```

---

## 组件开发

完整 React 模式见 `react.mdc`。

### 文件结构

- `@humansignal/ui` 组件：kebab-case（`button.tsx`、`empty-state.tsx`）
- 应用组件：可以接受 PascalCase（`DataManager.tsx`）
- 同目录放置：`.tsx`、`.module.css`、`.stories.tsx`、`.test.tsx`
- 每个组件都必须有 Storybook stories

---

## 常见模式

### 组件变体

**状态（State）**：`primary`、`neutral`、`positive`、`negative`、`warning`、`gradient`
**尺寸（Size）**：`smaller`（24px）、`small`（32px）、`medium`（40px）、`large`（48px+）
**外观（Look）**：`filled`（实心）、`outlined`（描边）、`string`（纯文本）

### 禁用状态

禁用文本使用 `neutral-content-subtlest`：`<button disabled className="text-neutral-content-subtlest">`

### 加载状态

使用 `waiting` 属性：`<Button waiting={isLoading}>Save</Button>`

### 空状态

始终使用 `EmptyState`，提供图标、标题、描述和操作：
```tsx
<EmptyState icon={<IconInbox />} title="No tasks yet" description="..." actions={<Button>Create</Button>} />
```

### 模态框模式

**底部操作区**：所有主操作（CTA）和导航按钮放在底部（默认右对齐；“上一步”类按钮左对齐）

**按钮视觉层级**：见“按钮层级”一节。

**破坏性操作**：需要二次确认。影响大的操作需要输入校验文本（如 "DELETE" 或实体名称）。

**模态框叠加**：避免模态框上再弹模态框，改用多步模态框或抽屉。

```tsx
// Right-aligned footer (default)
<Modal.Footer align="right">
  <Button variant="neutral" look="outlined">Cancel</Button>
  <Button variant="primary" look="filled">Save Changes</Button>
</Modal.Footer>

```

---

## 组件复用与最佳实践

### 组件选择

创建新组件前，先检查 `@humansignal/ui` 和 Storybook。

**始终使用已有组件**：
- `<Button>` 而非 `<button>`
- 信息框用 `<Message>`
- 提示用 `<Tooltip>`
- 模态框用 `<Modal>`
- 空状态用 `<EmptyState>`

### 命名约定

- `@humansignal/ui`：kebab-case（`button.tsx`）
- 应用组件：可用 PascalCase（`DataManager.tsx`）
- Props：`ComponentNameProps`

### 取值与令牌

绝不硬编码取值，使用语义化令牌：`text-primary-content p-tight text-body-medium`

创建组件令牌：
```css
.component {
  --component-bg: var(--color-neutral-surface);
  background: var(--component-bg);
}
```

尺寸优先用 `rem`，必要时可用 `px`。

### 按钮层级

**每个屏幕只允许一个 primary/filled 按钮**（单一 CTA）。

**按对齐方式确定视觉层级**：
- 右对齐：从右到左（主操作在最右）：`[Cancel] [Save]`
- 左对齐：从左到右（主操作在最左）：`[Next] [Skip]`

### 响应式设计

确保布局可自适应：`flex-col md:flex-row`、`p-tight md:p-base`、`text-title-medium md:text-headline-small`


### 保存设置

设置/配置页面使用显式的保存按钮（不要自动保存）。

例外：草稿内容、偏好设置、即时生效的开关。



---

## 应避免的反模式

- ❌ 数值令牌（`p-200`、`bg-grape-600`）
- ❌ 硬编码取值（`color: #4C5FA9`）
- ❌ 内联样式（会破坏深色模式）
- ❌ 存在同类组件时仍新建组件
- ❌ 用 `<button>` 而不是 `<Button>`
- ❌ 直接从 `/src/shad/` 导入
- ❌ 每个屏幕出现多个 primary/filled 按钮
- ❌ 缺少键盘导航
- ❌ 缺少焦点指示
- ❌ 仅靠颜色传达信息
- ❌ 对比度不足（< 4.5:1）
- ❌ 非语义化 HTML
- ❌ 非响应式布局

---

## 快速参考

### 关键文件

- 组件：`web/libs/ui/src/lib/`
- 令牌：`web/libs/ui/src/tokens/tokens.prefix.css`
- 图标：`@humansignal/icons`
- Storybook：`yarn nx storybook storybook`

### 相关文档

- `react.mdc` - 组件结构、hooks、状态管理
- `tailwind.mdc` - 工具类、响应式设计
- `typescript.mdc` - 类型约定
- `frontend-unit-tests.mdc` - 测试模式
- `terminology.mdc` - 领域术语

### 常用导入

```tsx
import { Button, Message, EmptyState } from '@humansignal/ui';
import { IconCheck } from '@humansignal/icons';
import { cn } from '@humansignal/core';
```

### 令牌示例

`p-tight`、`m-base`、`gap-wide`、`text-body-medium`、`bg-primary-surface`、`text-neutral-content`、`text-neutral-content-subtlest`（禁用）

---
