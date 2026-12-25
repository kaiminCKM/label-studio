---
name: "Roadmap Run"
description: "按 docs/roadmaps/<计划名>/plan.yaml 的泳道与门禁策略，统筹多个 agent 批量执行 roadmap 任务对应的 OpenSpec 变更：批量 propose、总评审授权、波次 apply、波边界聚合停顿。"
argument-hint: "[start|resume|status] [计划名] 缺省 start + 唯一计划"
---

按 roadmap 计划统筹执行 OpenSpec 变更流水线。

**参数**：`$ARGUMENTS` 为 `[start|resume|status] [计划名]`。动作缺省 `start`；`resume` 用于中断后续跑（先对账再续跑）；`status` 只读输出当前流水线状态，不做任何写操作。计划名缺省时取 `docs/roadmaps/` 下唯一计划（多份计划时列出待选，不猜测）；传入计划名必须是 `docs/roadmaps/<计划名>/plan.yaml` 存在的计划。传入其他值时报错并列出合法取值，不猜测。

**执行**：加载 `.codebuddy/skills/roadmap-run/SKILL.md`，严格按其步骤执行。该技能是流程唯一真相源，本命令不重复其内容，也不得跳过或简化步骤。

**三条不可省略的约束**：

1. 在技能 S1 执行计划获得用户明确确认之前，不得执行任何写操作（含创建 OpenSpec 变更）。
2. propose / apply 一律复用现有 `openspec-*` 技能口径；不修改 `.codebuddy/skills/openspec-*`、`.cursor/**`、`.codebuddy/commands/opsx/*.md` 等 CLI 生成物，不修改 `openspec/config.yaml`。
3. 任何终止都必须输出：已推进到哪个阶段、每个变更的当前状态、被阻塞的任务与其原因、续跑命令（`/roadmap-run resume`）。
