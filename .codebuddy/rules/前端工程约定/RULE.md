# 前端工程约定

> 以下为从 `.cursor/rules/` 提取的常驻硬约束；完整细则与示例以 `.cursor/rules/{no-lodash,react,typescript,tailwind,design}.mdc` 及 `DESIGN.md` 为准。

## 1. 工具与依赖

- 禁止引入或使用 `lodash`；不得在应用代码直接 import `es-toolkit` 或 `es-toolkit/compat`。
- 统一从 `@humansignal/core` 包装模块导入：
  - `debounce`：`@humansignal/core/lib/utils/debounce`
  - 字符串工具：`@humansignal/core/lib/utils/string`
  - `throttle`、`clamp`、`get`、`isMatch`、`uniqBy`：`@humansignal/core/lib/utils/lodash-replacements`
- 深拷贝使用原生 `structuredClone`；缺少的工具先加到 `web/libs/core` 包装模块，不直接引入 `es-toolkit`。

## 2. 组件与包

- 使用 `@humansignal/ui` 的组件，`@humansignal/icons` 的图标，`@humansignal/core` 的通用工具，`@humansignal/app-common` 的应用共享组件。
- 禁止直接引用 `web/libs/ui/src/shad`；禁止用原生 `<button>` 替代已有 `<Button>` 等组件。
- 新增共享 UI 前先检查 `@humansignal/ui` 是否已有可复用组件或可组合方案；共享 UI 组件需补 Storybook story。
- 表单默认受控组件，提交中与错误状态完整呈现；破坏性操作需确认，高风险操作需二次输入校验。

## 3. 样式与 Token

- Tailwind 只使用 `web/libs/ui/src/tokens/tokens.js` 中定义的语义化 token（如 `p-tight`、`text-body-medium`、`bg-primary-surface`），禁止默认 Tailwind 数值/调色类名。
- 禁止硬编码颜色、间距、字号，避免内联主题样式；Canvas/JS 需要颜色时使用 `getTokenColor`。
- 组件样式优先 Tailwind；确需 CSS Module 时用语义变量引用 token，保持暗色模式兼容。
- 颜色不得作为唯一信息表达方式；文本对比度至少 4.5:1。

## 4. 组件与状态约定

- 使用函数组件；逻辑复用时抽自定义 hook；组件保持单一职责。
- 全局共享状态唯一来源是 Jotai，不使用 Context 管理共享状态；优先 `useState` 管局部状态，状态尽量靠近使用处。
- 文件组织：单组件单文件；组件文件名遵循目录既有约定（共享 UI/通用 React 用 kebab-case，应用内既有 PascalCase 保持同目录一致）。
- 禁止循环依赖；遵循依赖方向：`web/apps` 可引用 `web/libs`，`web/libs` 不得引用 `web/apps`，其他 `web/libs` 不得引用 `web/libs/app-common`。

## 5. TypeScript

- 保持 strict；避免 `any`，未知类型优先 `unknown`。
- 对象定义优先 `interface`，联合/交叉/映射类型用 `type`。
- 公共函数显式返回类型；谨慎使用类型断言。

## 6. UI 可访问性与一致性

- 遵守 WCAG 2.1 AA：键盘可达、焦点可见、勿用焦点陷阱、语义化 HTML/ARIA、图片有 alt、支持缩放。
- 一个屏幕只允许一个 primary/filled 主按钮；按钮组按左对齐从左到右、右对齐从右到左排列主次。
- 设置/配置页使用显式保存按钮，不做自动保存；无数据时使用 `EmptyState`（含 icon、title、description、actions）。

## 7. 测试与验证

- 前端静态检查：`cd web && bunx biome check <改动路径>`；遵循 `web/biome.json`。
- 前端单测放在目标文件邻近位置，使用现有 bun 测试体系；Cypress 集成测试规范见 `.codebuddy/skills/cypress-testing/SKILL.md`。
- UI 设计系统细节见 `.codebuddy/skills/ui-design-system/SKILL.md`。
