---
name: code-review-report
description: 当用户要求为入口/调用链生成评审报告、复核未修项或归档评审报告时使用。
---

# 评审报告维护

维护 `.codebuddy/reviews/` 下的评审报告：生成报告、复核未修项、按日期归档。

**唯一契约**：报告结构与状态位以 `.codebuddy/reviews/REPORT-TEMPLATE.md` 为准；跨模块共性问题可选维护在 `.codebuddy/reviews/same-source-issues.md`。日常 `/review <change>` 的轻量评审见 `.codebuddy/commands/review.md`，不要求落盘报告。

**模式选择**（由输入推断，一次只跑一个模式）：

| 输入 | 模式 |
| --- | --- |
| 入口文件/调用链或变更名 | 生成报告 |
| `--pending`、「还有哪些没修」 | 复核未修项 |
| `--archive`、「归档评审」 | 归档 |

## 模式一：生成报告

1. **记录基准**（必须在读代码前完成）
   - `git rev-parse --short HEAD` → `scope_commit`
   - 当天日期 → `reviewed_at`
   - `git status --short` 有未提交改动时先告知用户「基准含未提交改动」，由用户决定是否继续。
2. **确定范围**：入口及直接关联文件，逐项列出仓库相对路径：
   - 后端：路由/视图、serializer、权限与作用域过滤、queryset/服务函数、模型与迁移、相关异步任务或信号；
   - 前端：页面/组件、状态（Jotai）、请求层、样式/token、类型与测试。
3. **逐项评审**（只覆盖本次范围，不追溯无关存量）：
   - 权限与数据隔离：是否绕过 DRF 权限类/对象权限、是否缺少 `organization`/项目过滤；
   - 契约：输入校验、错误语义、响应字段、分页/筛选行为、向后兼容；
   - 数据层：N+1 或大表全量遍历、危险 raw SQL、迁移与模型一致性、事务边界；
   - 前端：硬约束（lodash、直接 es-toolkit、语义 token、`@humansignal/ui` 导入、依赖方向）、状态与请求、可访问性；
   - 通用：命名、无用 import、被注释代码、注释与实现不一致。
4. **分级**：级别与编号前缀以模板为准，不新增级别；阻断项写清因果链。
5. **同源问题**：若已存在 `same-source-issues.md`，命中编号直接引用；新共性问题先登记 `SS-xx` 再引用。
6. **落盘**：写入 `.codebuddy/reviews/review-<scope>.md`，按模板生成 front-matter（`status: open`）、处理状态表（全部 `待处理`）、分级正文与同源问题段。
7. **汇报**：按级别给条数统计与阻断项标题，不复制正文。

## 模式二：复核未修项（`--pending`）

1. 选报告：未指定时列出全部 `review-*.md`，带 `status` 与待处理条数。
2. 按 `scope_commit` 定位差异：`git diff --stat <scope_commit>..HEAD -- <评审范围文件>`；无改动的文件直接判为未修，不做语义猜测。
3. 有改动文件逐条核对：
   - 已修 → 状态改为 `已修（<引入修复的 commit>）`，同步状态表；
   - 问题仍在 → 状态不变；
   - 位置变化但问题仍在 → 仍算未修，更新行号。
4. 全部条目为「已修」或「不改」时，front-matter `status` 改为 `closed`。
5. 只输出未修项清单（编号、级别、问题、位置），不重复已修项。

## 模式三：归档（`--archive`）

1. 只归档 `status: closed` 的报告；存在「阻断」级未修且未给出理由时拒绝归档并说明原因。
2. 移动到 `.codebuddy/reviews/archive/<今天 YYYY-MM-DD>/`（按归档日期分目录）。
3. 更新 front-matter：`status: archived`、`archived_at: <今天>`。
4. 在 `archive/INDEX.md` 追加一行。
5. 归档后不回写正文；新问题开新报告。

## 护栏

- **只读不改代码**：评审只产出报告，代码修改须由用户确认后另行执行。
- **基准锚点必填**：`scope_commit` 缺失时不得开始评审；不得凭语义记忆判断「已修」。
- **不改模板结构**：字段、级别词表、编号规则以模板为准；模板需要变更先问用户。
- **`archive/` 只读**：归档后的报告不再修改。
- 「不改」必须写明具体理由，不接受空理由或「后续优化」。
