# roadmap-plan-lifecycle Specification

## Purpose

roadmap 执行工作流需要一个稳定的「计划」契约：`/roadmap-explore` 按统一约定把需求拆分为计划目录（plan.yaml + README + 任务文件），`/roadmap-run` 按计划名消费该目录执行多 agent 流水线。本能力定义计划目录的结构、两条命令的衔接口径与计划路径迁移后的引用一致性，使任意大小的新需求都能复用同一条「先拆分、后执行」管道。

## Requirements

### Requirement: 计划目录结构

每份 roadmap 计划 MUST 是 `docs/roadmaps/<计划名>/` 下的一个自包含目录，包含 `plan.yaml`、`README.md`（共享上下文与基线事实，含核实日期）与任务文件目录；`docs/roadmap/`（无 s）MUST NOT 作为计划目录存在。

#### Scenario: S1 目录迁移完整性

- **GIVEN** 仓库内原 `docs/roadmap/` 含 README、plan.yaml、tasks/T01..T19 与 screenshots
- **WHEN** 执行目录迁移后运行 `ls docs/roadmaps/maizhishu` 与 `ls docs/roadmap 2>/dev/null`
- **THEN** `docs/roadmaps/maizhishu/` 下存在 `README.md`、`plan.yaml`、`tasks/`（含 T01..T19 共 19 份任务文件）、`screenshots/`，且 `docs/roadmap/` 不存在
- **AND** `git log --follow docs/roadmaps/maizhishu/README.md` 可追溯迁移前的提交历史

#### Scenario: S2 计划内互引路径一致

- **GIVEN** 迁移与批量替换已完成
- **WHEN** 执行 `grep -rn "docs/roadmap/" docs/roadmaps --include="*.md"`
- **THEN** 零输出（计划内所有 md 互引均指向 `docs/roadmaps/maizhishu/`）

### Requirement: plan.yaml 契约字段

计划 `plan.yaml` MUST 包含 `name`（计划名）与 `source`（含 `tasks_dir`、`readme` 两个相对路径字段）；`lanes`、`gates`、`archive` 结构保持既有语义不变。

#### Scenario: S3 plan.yaml 字段可解析

- **GIVEN** `docs/roadmaps/maizhishu/plan.yaml` 已更新
- **WHEN** 运行 `uv run python -c "import yaml;d=yaml.safe_load(open('docs/roadmaps/maizhishu/plan.yaml',encoding='utf-8'));print(d['name'],d['source']['tasks_dir'],sum(len(l['tasks']) for l in d['lanes'].values()),d['archive'])"`
- **THEN** 输出 `maizhishu tasks 19 end`，YAML 解析无异常

### Requirement: run 按计划名发现计划

`/roadmap-run` MUST 通过计划名解析计划目录：传入计划名时校验 `docs/roadmaps/<计划名>/plan.yaml` 存在，不存在则报错并列出可用计划名；缺省时 `docs/roadmaps/` 下仅一份计划则直取，多份则列出计划名等待用户选择，MUST NOT 猜测。run 的任务文件读取 MUST 经由 plan.yaml 的 `source.tasks_dir`，MUST NOT 依赖固定路径。

#### Scenario: S4 计划名解析

- **GIVEN** `docs/roadmaps/` 下存在 `maizhishu` 一份计划
- **WHEN** 用户调用 `/roadmap-run status`（不带计划名）或 `/roadmap-run status maizhishu`
- **THEN** 两种调用都读取 `docs/roadmaps/maizhishu/plan.yaml` 并输出泳道 × 任务状态矩阵，不询问计划名

#### Scenario: S5 多计划与非法计划名

- **GIVEN** `docs/roadmaps/` 下存在两份计划，或用户传入不存在的计划名
- **WHEN** 调用 `/roadmap-run status`
- **THEN** 前者列出全部计划名等待选择，后者报「计划不存在」并列出可用计划名，两者均不进入执行阶段、不做任何写操作

#### Scenario: S6 既有开工计划可继续执行

- **GIVEN** maizhishu 计划中部分任务已完成（T01..T05、T08 等状态记录在任务文件内）
- **WHEN** 迁移后执行 `/roadmap-run status`
- **THEN** 输出的状态矩阵正确反映各任务当前进度（任务状态以任务文件与 openspec 变更列表为准，不因目录迁移丢失）

### Requirement: explore 拆分流程与产出

`/roadmap-explore` MUST 按 S0..S5 阶段执行：S0 输入收集与分支同步检查（仅对当前分支 fetch 后判断落后与冲突，不理会其他分支）、S1 基线核实（以当前工作区为准产出 file:line 级事实表并写入计划 README，标注核实日期）、S2 拆分草案、闸 1 拆分清单确认、S3 任务文件撰写、S4 计划 README、S5 泳道与门禁产出 plan.yaml、闸 2 计划确认后交棒 `/roadmap-run`。闸 1 确认前 MUST 零写操作。

#### Scenario: S7 闸 1 前零写操作

- **GIVEN** 用户调用 `/roadmap-explore <需求来源>`
- **WHEN** 流程推进到闸 1（拆分清单确认）之前
- **THEN** 仅执行只读操作（git fetch/status、读源码与文档），`git status --short` 的输出相对调用前无新增条目

#### Scenario: S8 同步检查范围限定

- **GIVEN** 当前分支落后于其上游分支
- **WHEN** explore 执行 S0 同步检查
- **THEN** 仅对当前分支给出「落后 N 个提交 / 能否快进 / 有无冲突文件」的判定结论并写入计划 README；不执行对其他分支的检查或比较，也不自动执行 pull/rebase

#### Scenario: S9 产出物范围

- **GIVEN** explore 完成闸 2
- **WHEN** 检查产出文件
- **THEN** 全部新增文件位于 `docs/roadmaps/<计划名>/` 内（plan.yaml、README.md、tasks/T*.md），无计划目录之外的文件产生

### Requirement: 拆分约定

explore 拆分 MUST 遵守以下约定：一个需求至少拆出一个任务，粒度以需求条目为骨架、不按技术分层切；用户提供示例（截图/设计稿）时对应任务文件 MUST 声明「以用户示例为准」并引用示例路径，未提供时写明「形态由 AI 提议、用户闸门定夺」；视觉/界面一致性验收项 MUST 登记为人工项（`[H]`），AI 产出的截图仅作为人工验收材料，MUST NOT 声称「界面符合示例」。

#### Scenario: S10 示例任务的依据声明

- **GIVEN** 需求来源含示例截图目录，explore 产出任务文件
- **WHEN** 检查消费了示例的任务文件
- **THEN** 其「依据」段引用示例路径并含「以用户示例为准」表述，验收要点中界面一致性项标注为人工项；无示例的任务文件不含虚构的截图依据
