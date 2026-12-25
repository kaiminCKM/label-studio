# OpenSpec CLI 调用约定

## 1. 调用方式

- 默认先执行裸命令：`openspec <子命令>`。
- 仅当裸命令报「不是内部或外部命令 / command not found」时，在**同一轮内**改用 npx 兜底重试：

```bash
npx -y @fission-ai/openspec@latest <子命令>
```

- 例：`npx -y @fission-ai/openspec@latest status --change <name> --json`

## 2. 禁止项

- 禁止把「`openspec` 命令找不到」等同于「用户未安装 OpenSpec CLI」并中断工作流、要求用户安装。
- 禁止因 CLI 不可用就手写变更脚手架（`openspec/changes/<name>/` 与 `.openspec.yaml`）——脚手架必须由 `openspec new change` 生成。
- 不修改 `.agents/skills/openspec*`、`.agents/skills/.openspec-target` 与 `.codebuddy/skills/openspec*` 中的生成内容；它们由 `openspec update` 维护，调用口径以本条规则为准。
- 项目使用 `openspec/config.yaml` 的 `skillsScope: project`（项目级技能，团队共享）；`openspec init --tools codebuddy --scope project` 首次生成，`openspec update` 同步，不依赖全局 `~/.agents/skills`。
- `openspec` 变更产物规则以 `openspec/config.yaml` 与 `openspec/schemas/review-gated/` 为准，不在对话中另立口径。
