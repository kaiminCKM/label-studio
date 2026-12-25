# CODEBUDDY.md

本文件为 AI 编码助手提供本仓库的工作指引，仅收录仓库内可验证的事实与约定。

## 1. 项目定位

- Label Studio 开源数据标注平台（fork 自 HumanSignal/label-studio，版本 `1.24.0.dev0`）。
- 后端：Python >=3.11、Django 5.2、Django REST Framework、Celery 同类队列（`django-rq` / RQ）、Redis、PostgreSQL / SQLite。
- 前端：React + TypeScript、Vite、Tailwind CSS、Ant Design、jotai、TanStack Query，使用 `bun` 管理依赖与运行脚本。
- Python 依赖由 `uv` 管理（`pyproject.toml` + `uv.lock`）。

## 2. 目录结构

```
label_studio/                 后端 Django 工程
  core/                       核心模型、视图、权限、settings、通用工具
    settings/                 base.py / label_studio.py（开发默认 SQLite）
  data_manager/               数据管理器（筛选/视图/列）
  data_export/ data_import/   导入导出
  io_storages/                云存储连接器（S3/GCS/Azure 等），新增见 .cursor/rules/storage-provider.mdc
  ml/ ml_models/              模型连接与预测
  fsm/ session_policy/ jwt_auth/ 状态机、会话策略、鉴权
  organizations/ projects/ tasks/ users/ labels_manager/ webhooks/ 业务域
  annotation_templates/       标注模板
  tests/                      后端集成/单元测试（pytest + tavern YAML）
web/                          前端 Monorepo（bun workspaces）
  apps/labelstudio/           主应用
  apps/labelstudio-e2e/       端到端测试（Cypress）
  apps/playground/            编辑器调试页
  libs/editor/                标注编辑器（LSF）
  libs/datamanager/           数据管理器
  libs/ui/ libs/core/ libs/app-common/ libs/storybook/ libs/frontend-test/
openspec/                     OpenSpec 规格与变更（config.yaml schema: review-gated）
.cursor/rules/                工程规则（设计、React、TS、Tailwind、异步迁移、存储提供方、Cypress）
.agents/skills/               OpenSpec 工作流技能（项目级事实来源，skillsScope: project）
.codebuddy/skills/            CodeBuddy 技能目录（含 openspec-* 副本与项目自定义技能）
docs/                         文档
```

## 3. 常用命令

根目录 `Makefile`（需要先安装 `uv`，前端需要 `bun`）：

```bash
make run-dev               # 启动 Django 开发服务（SQLite）
make migrate-dev           # 执行迁移（SQLite）
make makemigrations-dev    # 生成迁移
make test                  # 后端测试：DJANGO_DB=sqlite uv run pytest label_studio -v -m "not integration_tests"
make fmt                   # 格式化分支改动（pre-commit）
make fmt-check             # 分支 lint 检查
```

前端（`web/`）：

```bash
bun install --frozen-lockfile
bun run dev                # 主应用开发服务
bun run build              # 构建主应用
bun run lsf:build          # 构建编辑器 LSF
bun run test:unit          # 前端单元测试（全部包）
bun run test:unit:labelstudio   # 仅 apps/labelstudio
bun run lint               # biome 检查并修复
bun run test:e2e           # Cypress 端到端测试
```

其他：`make frontend-storybook-serve`、`make generate-swagger`、`make update-urls`。

## 4. 编码约定

- 前端禁止使用 `lodash` 或直接引入 `es-toolkit`；从 `@humansignal/core/lib/utils/...` 包装模块导入（详见 `.cursor/rules/no-lodash.mdc`）。
- Tailwind 只使用 `web/libs/ui/src/tokens/tokens.js` 中定义的语义化 token（如 `p-tight`、`text-body-medium`），不使用默认 Tailwind 类名（`.cursor/rules/tailwind.mdc`）。
- UI 遵循 `DESIGN.md` 与 `.cursor/rules/design.mdc`；React / TypeScript 规范见 `.cursor/rules/react.mdc`、`typescript.mdc`。
- 大表索引等长耗时 DDL 使用异步迁移：`atomic = False` + `start_job_async_or_sync` 队列执行（`.cursor/rules/async_migrations.mdc`）。
- 新增存储连接器按 `.cursor/rules/storage-provider.mdc` 与 `label_studio/io_storages/README.md` 执行。
- Cypress 集成测试放 `web/libs/editor/tests/integration/e2e/`，用 `@humansignal/frontend-test/helpers/LSF`（`.cursor/rules/cypress_tests.mdc`）。
- Python 格式化/静态检查：ruff（line-length 119、单引号），pytest 配置在 `pyproject.toml` 的 `[tool.pytest.ini_options]`。

## 5. OpenSpec 工作流

- 配置：`openspec/config.yaml`（`schema: review-gated`，`skillsScope: project`），规格位于 `openspec/specs/`，变更位于 `openspec/changes/`。
- 技能：`.agents/skills/openspec` 与 `.agents/skills/openspec-*`（7 个：路由 + explore / propose / apply / update / sync-specs / archive-change），CodeBuddy 侧在 `.codebuddy/skills/openspec*` 保留副本；由 `openspec init --tools codebuddy --scope project` 首次生成、`openspec update` 同步，不生成 slash 命令。
- 触发方式：通过技能名调用（`openspec-explore`、`openspec-propose`、`openspec-apply-change`、`openspec-archive-change` 等），其他 OpenSpec 问题走 `openspec` 路由技能。
- CLI 调用：默认直接执行 `openspec <子命令>`；命令不存在时改用 `npx -y @fission-ai/openspec@latest <子命令>`。
- 变更脚手架必须由 `openspec new change` 生成，不手写 `openspec/changes/<name>/` 目录。
- propose 阶段只产出 proposal / specs / design / tasks，不改业务代码；实现需显式进入 apply 工作流。
