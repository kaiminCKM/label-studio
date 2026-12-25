# review-artifact-location Specification

## Purpose

评审报告落盘位置能力：规定 OpenSpec change 的评审报告写入 change 目录内（`review.md`），并随 `openspec archive` 的目录搬迁进入 `openspec/changes/archive/<change>/`，使评审产物与 change 规划产物在同一目录下追溯，归档无需单独迁移步骤。

## Requirements

### Requirement: 评审报告落盘位置

OpenSpec change 的评审报告 SHALL 落盘在该 change 目录内，路径为 `openspec/changes/<change>/review.md`；lifecycle 自动评审与手动评审 MUST 使用同一落盘路径。

#### Scenario: S1 apply 完成且评审无阻断时落盘轻量结论

- **GIVEN** 一个 change 已按 `review-gated` schema 完成 apply 全部任务
- **WHEN** lifecycle 自动评审执行完毕且未发现阻断
- **THEN** `openspec/changes/<change>/review.md` 存在，内容包含变更名、已核对验收句条数、「无越界」「无阻断」结论；存在建议或存量债务时逐条列出
- **AND** `openspec/config.yaml` 的 `lifecycle.actions.auto-review.instructions` 中不再出现 `.codebuddy/reviews/review-<change>.md` 作为落盘路径

#### Scenario: S2 apply 完成且评审有阻断时落盘完整报告

- **GIVEN** 一个 change 已按 `review-gated` schema 完成 apply 全部任务
- **WHEN** lifecycle 自动评审发现阻断
- **THEN** `openspec/changes/<change>/review.md` 按 `.codebuddy/reviews/REPORT-TEMPLATE.md` 结构落盘完整报告，并在对话列出阻断/建议/债务编号后停止推进

### Requirement: 归档时评审报告随 change 目录搬迁

`openspec archive` 归档 change 时，评审报告 SHALL 作为 change 目录内的文件随目录整体搬入 `openspec/changes/archive/<change>/review.md`，不需要单独的迁移动作；归档前的阻断检查 SHALL 以 `openspec/changes/<change>/review.md` 的存在与未处置阻断为准。

#### Scenario: S3 归档后报告位于归档目录

- **GIVEN** 某个 change 目录内存在 `review.md`
- **WHEN** 执行 `openspec archive` 归档该 change
- **THEN** `openspec/changes/archive/<change>/review.md` 存在且原 change 目录不再保留 `review.md`
- **AND** `.codebuddy/reviews/` 下不产生该 change 的新报告文件

#### Scenario: S4 归档前阻断检查读取 change 内报告

- **GIVEN** `openspec/config.yaml` 的 `operations.archive.guidance` 已更新
- **WHEN** 在该 guidance 文本中搜索旧路径 `.codebuddy/reviews/review-<change>.md`
- **THEN** 搜索无结果，且 guidance 中阻断检查指向 `openspec/changes/<change>/review.md`
- **AND** guidance 写明报告随 change 目录整体搬迁、不单独迁移

### Requirement: 存量评审报告迁移

与已归档 change 存在对应关系的存量评审报告 SHALL 迁移至对应归档目录并改名为 `review.md`；与 change 无对应关系的共享资产（模板、指南、同源问题登记）与临时评审落点 SHALL 保持在 `.codebuddy/reviews/` 不动。

#### Scenario: S5 存量报告对号迁移

- **GIVEN** `.codebuddy/reviews/` 下存在 `review-t01-app-shell-navigation.md`、`review-t02-design-system-brand.md`、`review-t03-theme-unification.md`、`review-t04-i18n.md`、`review-t05-rbac-foundation.md`、`review-t06-async-job-framework.md`、`review-t08-dashboard-overview.md`、`review-i18n-app-and-datamanager.md`、`review-i18n-editor-and-edge.md`
- **WHEN** 执行存量迁移
- **THEN** 上述每份文件移入 `openspec/changes/archive/<对应 change 名>/review.md`（对应关系见 design.md 文件清单），原位置不再存在这些文件
- **AND** 每份迁移后的报告正文与 front-matter 与迁移前字节一致（仅移动，不改写）

#### Scenario: S6 共享口径资产与临时评审落点保持不动

- **GIVEN** `.codebuddy/reviews/` 下存在 `REVIEW-GUIDE.md`、`REPORT-TEMPLATE.md`、`same-source-issues.md`
- **WHEN** 本次变更完成后检查这些文件位置
- **THEN** 三者仍在 `.codebuddy/reviews/` 原路径；`REPORT-TEMPLATE.md` 内容未变，`REVIEW-GUIDE.md` 仅「结论与落盘」章节按边界表修改，其余章节内容未变
- **AND** `.codebuddy/skills/code-review-report/SKILL.md` 未被修改，其临时评审落点仍为 `.codebuddy/reviews/`
