---
name: cypress-testing
description: 当新增、修改或调试 Label Studio 的 Cypress 端到端/集成测试时使用。
---

# Cypress 集成测试约定

完整模式、示例与 helper 细节见 `.cursor/rules/cypress_tests.mdc`；本技能给出入口与高频约束。

## 1. 目录与命名

- 测试文件放 `web/libs/editor/tests/integration/e2e/`，按语义子目录组织（如 `core/`、`image_segmentation/`、`audio/`、`video/`、`relations/`、`outliner/`、`ner/`、`config/`、`sync/` 等）。
- 文件名以 `.cy.ts` 结尾，使用 kebab-case 描述性命名（如 `image-segmentation.cy.ts`）。
- 测试数据放 `web/libs/editor/tests/integration/data/` 下对应语义目录，以相对路径导入。

## 2. 导入与 helper

- 统一从集中 helper 导入：

  ```ts
  import { LabelStudio, ImageView, Sidebar, Labels, Hotkeys } from "@humansignal/frontend-test/helpers/LSF";
  ```

- 常用 helper：`LabelStudio`（初始化与流程）、`ImageView`/`VideoView`/`AudioView`（媒体交互）、`Sidebar`（区域/outliner）、`Labels`、`Hotkeys`（跨平台快捷键）、`Relations`、`ToolBar`、`Modals`、`Tooltip`、各类 control tag helper。
- 优先使用 helper 的语义方法，不直接堆砌底层 Cypress 命令；避免直接使用 Cypress 键盘命令，统一用 `Hotkeys` 保证 Mac/PC 兼容。
- 新 helper 应简单、可复用、带必要错误处理；纯工具函数若不用 Cypress 则抽到独立 utils 文件；复杂场景留在测试文件内，不塞进 helper。

## 3. 测试结构

- 使用 `describe` 按功能与子区域分层，`it` 描述具体行为。
- 初始化通常显式：

  ```ts
  LabelStudio.init({ config, task });
  LabelStudio.waitForObjectsReady();
  Sidebar.hasNoRegions();
  ```

- 涉及图片/视频/音频时按需等待媒体加载（如 `ImageView.waitForImage()`），不要用固定 `cy.wait(毫秒)` 等待，改用事件或状态断言。
- 断言优先使用 helper 提供的语义断言（如 `Sidebar.hasRegions(count)`、`ImageView.canvasShouldChange(...)`）与标准可见性/文本断言；需要验证内部状态时参考既有 `cy.window()` 模式，但尽量从用户可见结果断言。
- 坐标交互优先使用相对坐标（如 `drawRectRelative`、`clickAtRelative`），保证不同视口下稳定。
- 测试数据拆分为 `config`、`data`、`result` 三部分导出，结构完整；feature flag 场景参考既有 `cypress_tests.mdc` 的 flag 管理方式。

## 4. 运行与排查

- 目标运行遵循仓库既有脚本：`cd web && bun run lsf:integration`（或项目脚本中对应命令）；本地单个 spec 可参考既有开发脚本，不自行改动测试配置来缩小范围。
- 调试输出与失败截图沿用项目既有机制；提交前确认新增/修改的 spec 与 helper 在本地通过，未运行则如实说明。
- 只在测试中需要的准备逻辑放测试数据/helper，不污染生产代码。
