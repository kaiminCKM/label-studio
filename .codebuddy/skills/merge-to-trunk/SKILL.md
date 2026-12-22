---
name: merge-to-trunk
description: 当用户明确要求把当前开发分支合并到主干（默认远端默认分支，如 develop）时使用；执行预检、单次确认、快进合并、改动范围验证与推送。
---

# 合并到主干

把当前开发分支合入主干，是本流程的唯一真相源；`.codebuddy/commands/merge-trunk.md` 只负责解析参数与加载本技能。

## 坐标与术语

| 符号 | 含义 |
| --- | --- |
| `<dev>` | 当前开发分支，取 `git symbolic-ref --short HEAD` |
| `<trunk>` | 目标主干；命令行参数优先，否则取 `git symbolic-ref --short refs/remotes/origin/HEAD` 去掉 `origin/`（当前仓库为 `develop`）；解析失败或分支不存在时终止询问，不猜测 |
| `snapshot` | 授权快照 `(dev_sha, trunk_sha)`，S0 末尾采集，S1 确认后生效 |
| 自愈轮次 | 因远端被插队、推送 non-fast-forward 或授权漂移回到 S2 的次数，上限 2 次；第 3 次停止 |

## 执行纪律

- 每条 git 命令单独执行并检查退出码，不凭直觉重试。
- 每完成一个阶段输出一行进度，不逐条播报命令。
- 不使用 `--force`、`--no-verify`、`--no-gpg-sign` 等绕过检查的开关；不修改 git config。
- 任何一步失败，按对应章节判定继续、自愈或终止；终止时输出已执行到哪一步、当前仓库状态与回到起始状态所需命令。

## S0 预检（只读）

任一硬阻断命中即终止，输出诊断并声明「仓库引用未发生变化」，不得先修再跑。

| # | 检查 | 判定命令 | 阻断条件 |
| --- | --- | --- | --- |
| 1 | 工作区干净 | `git status --porcelain` | 输出非空 |
| 2 | 无中间态 | 检查 `git rev-parse --git-path MERGE_HEAD`、`CHERRY_PICK_HEAD`、`REVERT_HEAD`、`rebase-merge`、`rebase-apply` 是否存在的命令 | 任一存在 |
| 3 | 无 stash | `git stash list` | 输出非空 |
| 4 | 非 detached HEAD | `git symbolic-ref --quiet --short HEAD` | 退出码非零 |
| 5 | 分支不同名 | 比较 `<dev>` 与 `<trunk>` | 相同 |
| 6 | 远端可达 | `git fetch origin` | 退出码非零 |
| 7 | 本地主干不领先远端 | `git rev-list --count origin/<trunk>..<trunk>` | 计数大于 0 |

- `<trunk>` 必须已存在于 `refs/heads/<trunk>` 与 `refs/remotes/origin/<trunk>`；不存在时终止，不自动创建。
- 软性项（不阻断，写入计划）：upstream 未设置时标注「将执行 `push -u`」；`openspec list --json` 有未归档变更时提示条数。

采集快照：

```bash
git rev-parse HEAD
git rev-parse refs/heads/<trunk>
git rev-parse refs/remotes/origin/<trunk>
git rev-list --left-right --count <trunk>...<dev>
git remote get-url origin
```

## S1 执行计划（唯一确认点）

在用户确认前不做任何写操作。输出以下内容后请求确认：

```markdown
## 合并执行计划

开发分支 <dev> (<dev_sha>)  ->  目标主干 <trunk> (<trunk_sha>)
远端     origin  <remote_url>
分叉状态 落后 <n> / 领先 <m>

### 预检
| 检查项 | 结果 |
| --- | --- |
| 工作区干净 | 通过 |
| 无进行中合并/变基 | 通过 |
| 无 stash | 通过 |
| 非 detached HEAD | 通过 |
| upstream | 通过 / 未设置，将执行 git push -u |
| 本地主干 == 远端 | 通过 |
| 远端可达 | 通过 |
| 活跃 OpenSpec change | 无 / <k> 个未归档（不阻断） |

### 将执行的步骤
1. git fetch origin
2. git merge --no-edit origin/<trunk>   预期：已是 / 快进 / 产生合并提交
3. 改动范围验证（按 project-verification 技能）：静态检查 <命令>；受影响测试 <命令或手工验证点>
4. git push <dev>（无 upstream 时带 -u）
5. git checkout <trunk> 并同步 origin/<trunk>，比对授权快照
6. git merge --ff-only <dev>
7. git push origin <trunk>

### 回滚锚点
dev -> <dev_sha>    trunk -> <trunk_sha>

### 明确不做
force push / rebase / 删除分支 / 修改 git config / stash / 跳过 hooks / 跳过签名

确认执行？(y/N)
```

确认后的行为：

- 记录 `snapshot = (dev_sha, trunk_sha)`；用户附带的自定义合并提交信息替代第 2 步默认消息。
- 此后不再请求确认，直到遇到冲突、验证失败或授权漂移超限。
- 用户否定、仅追问或未答复则终止，零副作用。

## S2 合入开发分支

```bash
git fetch origin
git merge --no-edit origin/<trunk>
```

必须用 `origin/<trunk>` 作为合并源；用户给了自定义消息时用 `git merge -m "<message>" origin/<trunk>`。

- 退出码 0 且无冲突：进入 S3；如产生合并提交，记录其 SHA 与消息。
- 存在冲突（`git diff --name-only --diff-filter=U` 非空）：进入 S2c。
- 退出码非 0 且无冲突文件：终止并输出 git 原始错误，不猜测原因。

## S2c 冲突裁决

一次性汇总全部冲突并逐文件给出：路径、冲突位置、双方改动摘要、依据、建议方案与风险等级；不逐文件反复询问。

### 依据优先级

1. 活跃 change 的 delta spec：`openspec/changes/<name>/specs/**/spec.md`；
2. 主 spec：`openspec/specs/<capability>/spec.md`；
3. 结构化分析；
4. 以上不收敛 → 待决清单。

- `openspec/**` 冲突直接列入待决清单，不自行裁决。
- 红线区与谨慎区以 `.codebuddy/rules/修改边界/RULE.md` 为准；红线区冲突不得自行裁决。
- 依赖清单/锁文件（`pyproject.toml`、`uv.lock`、`web/package.json`、`web/bun.lock`）、模型与迁移冲突不得自行裁决。
- 仅空白差异（`git diff -w` 为空）可取一侧并记录；冲突块全部为 import 语句时可合并两侧；不同位置无交叠的新增可保留两侧。其他情况写不出具体事实即列入待决清单。
- 用户未回复时保持等待，不推进、不自行选边。

用户给出裁决后：按裁决编辑并逐个 `git add <path>`，确认冲突列表为空，`git commit --no-edit` 完成合并提交（人工裁决时在正文追加「冲突解决说明」列出文件与依据），然后回到 S3。

## S3 改动范围验证闸门

以 `.codebuddy/skills/project-verification/SKILL.md` 为准，针对本次合并后相对 `<trunk>` 的改动文件执行：

- Python 改动：`uv run ruff check <改动路径>`；
- 前端改动：`cd web && bunx biome check <改动路径>`；
- 本次变更的 tasks/proposal 中登记的受影响测试或手工验证点：逐项执行/核对。

不默认执行全量 `make test` 或全量前端单测；用户明确要求或发布前才执行完整套件。

- 验证通过：直接进入 S4，不额外请求确认。
- 验证失败：终止，输出第一条决定性错误、回滚锚点与恢复命令，并声明「未修改任何代码」；不得自动改代码修复。

## S4 推送开发分支

```bash
git push
# 无 upstream 时：git push -u origin <dev>
```

- `non-fast-forward` 被拒：自愈轮次 +1，回到 S2。
- 分支保护、hook 拒绝、凭据失败或网络重试后仍失败：终止，不重试；说明具体原因。

## S5 切主干并比对授权快照

```bash
git checkout <trunk>
git fetch origin
git rev-parse refs/remotes/origin/<trunk>
git merge --ff-only origin/<trunk>
```

- `origin/<trunk>` SHA 与 `snapshot.trunk_sha` 不同：授权漂移，自愈轮次 +1，`git checkout <dev>` 后回到 S2。
- `merge --ff-only origin/<trunk>` 失败：终止并说明原因（不应在 S0 之后出现），不强行覆盖。

## S6 快进合并主干

```bash
git merge --ff-only <dev>
```

无法快进时终止，不得改用普通 merge 在主干制造合并节点。

## S7 推送主干与收尾

- 推送 `git push origin <trunk>`；失败按 S4 的错误分类处理，不强制推送。
- 成功后输出：实际执行轨迹（含自愈轮次与原因）、新旧 SHA 对照、回滚锚点，并切回原开发分支 `<dev>`。
- 若任意步骤终止：输出当前分支、工作区状态、已完成步骤与确切的恢复命令；用户未确认前不继续。
