---
name: roadmap-run
description: 按 docs/roadmaps/<计划名>/plan.yaml 统筹多 agent 并行执行 roadmap 任务对应的 OpenSpec 变更：S0 预检、S1 执行计划（唯一大门禁）、S2 批量 propose、S3 总评审、S4 波次 apply、S5 波闸门聚合停顿、S6 终态归档。
---

# Roadmap Run

按计划目录 `docs/roadmaps/<计划名>/` 中 `plan.yaml` 声明的泳道与门禁策略，把 roadmap 任务批量走完 OpenSpec propose → apply → 评审 → 归档流程。本技能是调度器：propose / apply / 评审 / 归档一律复用现有 `openspec-*` 技能与 `openspec/config.yaml` 的 lifecycle 口径，本技能不重复定义它们的内部步骤，也不修改任何 CLI 生成物（`.codebuddy/skills/openspec-*`、`.cursor/**`、`.codebuddy/commands/opsx/*.md`）与 `openspec/config.yaml`。

## 计划发现

- 传入计划名：校验 `docs/roadmaps/<计划名>/plan.yaml` 存在；不存在时报错并列出 `docs/roadmaps/` 下全部可用计划名，不猜测。
- 缺省计划名：`docs/roadmaps/` 下仅一份计划则直取；存在多份时列出计划名与各自 lanes 概要，等待用户选择，不猜测。
- 计划解析：读 plan.yaml 的 `name`、`source.tasks_dir`（任务文件目录，相对计划目录）、`source.readme`（共享上下文）；任务文件一律经 `source.tasks_dir` 定位，不依赖固定路径。
- 计划发现全程只读，属于 S0 的一部分；不满足发现条件时不进入任何后续阶段。

## 执行纪律

- 每个阶段开始先输出一行阶段进度（阶段号 + 动作 + 涉及变更数），不逐条播报。
- 阶段产物（S1 计划、S3/S5 汇总单）直接在对话输出，不落盘新文件；问答留痕按提问纪律进各变更 `design.md` 的「澄清问答」。
- 任何终止输出：当前阶段、各变更状态表、被阻塞任务及原因、续跑方式（`/roadmap-run resume`）。
- 问答纪律遵循 `openspec/config.yaml` 的提问纪律：先查后问、先量后问、批量编号 Q1..Qn、每问一句话、附 AI 倾向方案、答复回填各变更 design.md「澄清问答」。

## 术语

| 符号 | 含义 |
| --- | --- |
| `plan` | 计划目录 `docs/roadmaps/<计划名>/plan.yaml`：泳道、任务串行队列、门禁策略 |
| 计划目录 | `docs/roadmaps/<计划名>/`：plan.yaml + 共享上下文 README + 任务文件目录，由 `/roadmap-explore` 产出 |
| 泳道 | 一组串行执行的任务队列；泳道之间文件域不相交，可并行 |
| 任务就绪 | 任务声明的全部依赖变更处于 `complete` 且无未处置阻断 |
| 阻断 | 自动评审产出 `openspec/changes/<change>/review.md` 且含阻断编号 |
| 波 | 全部泳道同时处于「等待闸门输入」的聚合点；非全局概念，泳道各自到达即停 |

## S0 预检（只读）

任一硬阻断命中即终止，输出诊断，不先修再跑。

| # | 检查 | 判定方式 | 阻断条件 |
| --- | --- | --- | --- |
| 0 | 计划发现 | 按「计划发现」小节解析 `docs/roadmaps/<计划名>/plan.yaml` | 计划不存在或无法唯一确定 |
| 1 | plan 可解析 | 读计划目录 `plan.yaml`，含 `name` 与 `source.tasks_dir` | 文件缺失或 YAML 不可解析或缺契约字段 |
| 2 | 任务文件齐全 | plan 中每个任务在 `<计划目录>/<source.tasks_dir>/` 有对应文件 | 缺文件 |
| 3 | 泳道任务不重叠 | 比对各泳道任务列表 | 同一任务出现在多个泳道 |
| 4 | 无在途变更冲突 | `openspec list --json` | 存在既非 plan 内任务、又未归档的变更（需用户先处理，不得擅自归档他人变更） |
| 5 | 工作区状态 | `git status --porcelain` | 非空时**不终止**，列入 S1 计划提示用户先提交或 stash |
| 6 | 依赖可满足 | plan 内任务依赖均在 plan 任务全集内 | 依赖了 plan 外任务 |
| 7 | CLI 可用 | `openspec list --json` 退出码 | 命令不存在时按 OpenSpec CLI 调用约定改用 npx 兜底重试一次，仍失败终止 |

软性项（不阻断，写入 S1 计划）：`openspec list --specs` 现有规格清单；计划共享上下文 README 的红线表与本轮任务的交集。

## S1 执行计划（唯一大门禁）

在用户确认前不做任何写操作。输出：

1. **泳道与队列**：每条泳道一行，列出串行任务顺序与各任务依赖。
2. **红线捆绑授权**：plan `gates.red_line_bundle` 内变更将涉及的 `core/settings/**`、`core/urls.py`、`core/permissions.py`、依赖清单、CI/部署等红线文件清单，一次性申请授权（影响面与回滚方式在各自 proposal 落表，本步只做总授权）。
3. **策略确认**：按 plan `gates` 复述——阻断处置（ai_first）、commit 策略（manual / per-wave-auto）、归档时机（per-wave / end）。commit 策略为 `per-wave-auto` 时此步即为 commit 授权来源；为 `manual` 时每波由用户自行提交。
4. **预计停顿点**：S3 一次 + S5 每波一次。
5. 提问纪律检查：本步输出的问题按 Q1..Qn 编号，附倾向方案。

用户明确确认后进入 S2；确认内容视为对整轮流程的授权快照（对应 plan 快照字段，若 plan 记录 dev_sha 则校验当前 HEAD 一致）。

## S2 批量 propose

- 每条泳道派一个 agent（`Agent` 工具，后台并行），任务：对本泳道任务逐个执行 propose（复用 `openspec-propose` 技能口径，`openspec new change` 生成脚手架，不手写变更目录）。
- agent 约束写入派发提示词：只 propose 不改业务代码；red_line_bundle 内任务在 proposal 修改边界表单列红线改动并写明理由与回滚；propose 中命中的升级条件问题以 `- Q<n>: ...  A<n>: 待答` 记入该变更 design.md「澄清问答」，不中断提问。
- 某任务 propose 失败（如 CLI 报错、脚手架生成失败）：记录原因，跳过继续本泳道后续任务（后续任务若依赖失败任务则一并标记不可用），S3 呈报。

## S3 总评审（第二门禁）

- 主会话汇总全部 proposal 差异点：新增 app 清单与 `INSTALLED_APPS`/`core/urls.py` 改动次数、跨任务文件落点重叠（提示合并或串行化）、设计冲突（如两任务对同一 API 的口径不一致）。
- 收集所有变更 design.md「澄清问答」中 `待答` 项与红线授权项，按 Q1..Qn 编号一次列出，每问一句附 AI 倾向方案。
- 用户答复后：主会话将答复回填对应变更 design.md（`待答` → 答复 + 日期）；用户推翻倾向方案时同步修订对应 proposal/design。
- 未决项（用户明确留到 apply 阶段再定的）：在 design.md 保留 `待答`，其任务视为「有条件就绪」，apply 前置检查时若仍待答则阻塞该任务并升级询问。
- 本步结束输出变更状态表（change 名 / 泳道 / planning 完成与否 / 待答数）。

## S4 波次 apply

泳道 agent 循环执行，直到队空或全部被阻塞：

1. **取队首**：检查队首任务就绪（依赖变更 `complete` 且无未处置阻断；design.md 无影响实施的 `待答`）。不就绪则跳过，取下一个就绪任务（不乱序破坏泳道内依赖；仅允许越过「依赖未满足」的任务）。
2. **apply**：复用 `openspec-apply-change` 技能口径完整实施；lifecycle 自动评审照常触发。
3. **阻断处置（ai_first）**：
   - 评审产出阻断或建议：agent 先自判断是否影响代码层——能定位根因且修复方案明确的，直接修复、重新核对对应验收句并留痕（修复说明写入评审报告对应条目下），任务视为完成，继续下一任务。
   - 自判断后无法处理（根因不明、修复涉及用户裁决、命中升级条件）：标记任务 `blocked`，在波报告登记阻断编号与问题；**其全部后继依赖任务一并冻结**（不取、不做），泳道内无依赖关系的其余任务继续。
   - 修复不得违反代码修改与验证规范三条硬禁令（不改测试配置提速、不弱化测试、不虚报验证）。
4. **红线确认**：apply 中触及 red_line_bundle 之外的红线文件 → 停下按修改边界规则申请授权，不得先改再报。
5. **波报告**：泳道队空（或全冻结）时上报主会话：完成任务、blocked 任务与阻断编号、[H] 人工项清单、changelog 更新情况、建议提交点。

主会话不等待全部泳道：任一泳道到达波报告即登记；全部泳道到达后进入 S5。

## S5 波闸门（每波唯一人工停顿）

- 汇总单（一次输出）：
  1. 本波完成变更清单（变更名 / 任务号 / 是否有建议项）。
  2. blocked 任务：编号 Q1..Qn，每项一句话（变更名 + 阻断编号 + AI 处置建议），用户逐条裁决：修复 / 忽略阻断（记录编号）/ 撤销该变更。
  3. `[H]` 人工项清单（变更 + 人工项原文），等用户答复；答复后由主会话按归档口径在 tasks.md 追加确认标注。
  4. changelog / 提交建议：commit 策略 `manual` 时列出建议提交点（分组），由用户提交；`per-wave-auto` 时按授权执行分功能点提交。
- 裁决后：解除 blocked 任务的冻结（忽略阻断时记录编号，归档摘要需写明），泳道继续 S4。
- 无 blocked、无待答人工项的泳道：按 plan `archive` 策略处理——`per-wave` 直接进入归档，`end` 留到 S6。

## S6 终态归档

- plan `archive: end` 时：全部任务完成后复用 `openspec-bulk-archive-change` 批量归档。归档前按归档口径核对：tasks.md 无未完成 `- [ ]`、`[H]` 项已逐条列示并获答复、存在阻断报告的变更列出被忽略阻断编号。
- 归档后总结：是否执行过评审、被忽略的阻断编号、被跳过的人工项、全流程 commit 清单。

## Resume（中断续跑）

`/roadmap-run resume` 时不重跑 S0/S1 确认（计划已在 S1 获得过授权），改为对账：

1. `openspec list --json` 列出全部变更，与 plan 对比：planning complete 且未实施 → 直接进 S4；tasks 全勾且未归档 → 进 S5/S6；部分实施 → 从 tasks.md 未勾项续做。
2. 被阻塞任务沿用波报告中的记录（主会话上下文丢失时以 `openspec/changes/<change>/review.md` 为准；归档变更则为 `openspec/changes/archive/<change>/review.md`）。
3. 对账结果先输出（变更状态表 + 将续跑的动作），用户确认后继续。

## Status

`/roadmap-run status` 只读：输出 plan 泳道 × 变更状态矩阵（未开始 / propose 完成 / apply 完成 / blocked / 归档）与待办人工项数。不加载其余阶段。

## Guardrails

- 不手写 `openspec/changes/<name>/` 目录与 `.openspec.yaml`；脚手架必须 `openspec new change` 生成。
- 不修改 `.codebuddy/rules/**`、`openspec/config.yaml`、CLI 生成物；发现需要调整时停下向用户呈报。
- 不自动 commit / push，除非 plan `commit_policy: per-wave-auto` 且用户在 S1 明确确认。
- 泳道 agent 数量 ≤ 3；agent 失败重试一次，再失败标记该泳道 blocked 并呈报。
- 本技能不覆盖 `openspec/config.yaml` lifecycle 的 auto-review 行为：apply 完成的评审照常自动触发，本技能只在评审结果产出后做 ai_first 处置。
