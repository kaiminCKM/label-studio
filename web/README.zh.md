> 中文翻译，原文：[web/README.md](README.md)。两者不一致时以原文为准。

# Label Studio

Label Studio 是一个复杂的、由 NX 管理的项目，分为三个主要组件：

## [主应用（`apps/labelstudio`）][lso]
这是整合所有前端框架元素的主应用，也是集成与管理不同库和功能的枢纽。

## [库 - Label Studio Frontend（`libs/editor`）][lsf]
Label Studio Frontend 基于 React 和 mobx-state-tree 开发，是一个健壮的前端库，旨在无缝集成到你的应用中，提供丰富的数据处理与可视化能力，并支持定制和扩展，以打造贴合需求的标注体验。

## [库 - Datamanager（`libs/datamanager`）][dm]
Datamanager 是一个专门用于在 Label Studio 内探索数据的高级工具。核心功能包括：

<img align="right" height="180" src="https://github.com/HumanSignal/label-studio/blob/develop/images/heartex_icon_opossum_green@2x.png?raw=true" />

## 安装说明

1 - **安装依赖：**
- 执行 `bun install --frozen-lockfile` 安装所有必要的依赖。

2 - **环境配置（HMR 可选）：**
- 如需启用热模块替换（HMR），请在 Label Studio 根目录创建 `.env` 文件。
- 添加以下配置：
  - `FRONTEND_HMR=true`：在 Django 中启用热模块替换。

可选配置（默认值适用于大多数环境）：
  - `FRONTEND_HOSTNAME`：HMR 服务器地址（默认：`http://localhost:8010`）。
  - `DJANGO_HOSTNAME`：Django 服务器地址（默认：`http://localhost:8080`）。

如果使用 Docker Compose 并启用 HMR：
- 在 `docker-compose.override.yml` 的 app 服务中更新 `env_file: .env` 配置项。
- 重新运行应用或从项目根目录重新执行 docker compose 服务使配置生效。

启动带 HMR 的开发服务器：
- 在 `web` 目录中执行 `bun run dev`
- 或在项目根目录执行 `make frontend-dev`

#### DataManager 的自定义配置：
- 如需专门定制 DataManager 的配置，请按以下步骤操作：
  - 复制 DataManager 目录下的 `.env.example` 文件，并将副本重命名为 `.env`。
  - 在新的 `.env` 文件中按需修改。需要重点关注的配置项：
    - `NX_API_GATEWAY`：设为你的 API 根地址，例如 `http://localhost:8080/api/dm`。
    - `LS_ACCESS_TOKEN`：Label Studio 的访问令牌，可在 Label Studio 账号页面获取。
- 这样可为 DataManager 提供独立于 `.env.local` 默认设置的自定义配置。

## 使用说明
### 主要开发与构建命令
- **Label Studio 应用：**
    - `bun run ls:dev`：以热模块替换方式开发构建主应用。
    - `bun run ls:watch`：持续构建主应用用于开发。
    - `bun run ls:e2e`：运行主应用的端到端测试。
    - `bun run ls:unit`：运行主应用的单元测试。
- **Label Studio Frontend（编辑器）：**
    - `bun run lsf:watch`：持续构建前端编辑器。
    - `bun run lsf:serve`：独立运行前端编辑器。
    - `bun run lsf:integration`：运行前端编辑器的集成测试。
    - `bun run lsf:unit`：运行前端编辑器的单元测试。
- **Datamanager**
    - `bun run dm:watch`：持续构建 Datamanager。
    - `bun run dm:unit`：运行 Datamanager 的单元测试。
- **通用**
    - `bun run build`：构建项目中的全部应用和库。
    - `bun run ui:serve`：启动共享 UI 库的 Storybook 实例。
    - `bun run test:e2e`：运行所有应用和库的端到端测试。
    - `bun run test:integration`：运行所有集成测试。
    - `bun run test:unit`：运行所有单元测试。
    - `bun run lint`：对所有文件运行 biome linter 并自动修复。
    - `bun run lint-css`：对所有 CSS 文件运行 Biome CSS linter 并自动修复。

### 保持单元测试快速且相互独立

为每个依赖使用限定作用域的 spy 或 provider。替换模块会让 Bun 为该文件加载独立的执行环境。让 UI 和 core 包的入口点远离浏览器初始化代码。只导入 preload 所需的特定 provider 或辅助函数。

等待可观察的结果。对于 debounce 或轮询，使用 fake timers 和 `beforeEach`；在 `finally` 中或 `afterEach` 里恢复真实定时器。在 `beforeAll` 中安装的时钟会在第一个用例结束后消失。Biome 会标记这些模式；CI 会拒绝在改动行上新增模块替换和固定正等待。检查已提交的分支可以使用：

```bash
bun ./tools/biome/check-unit-changes.ts "$(git rev-parse origin/main)"
```

### 复现单元测试失败

在 web 工作区中使用锁定的 Bun 版本运行命令。用 `bun run test:unit:coverage` 运行完整套件。CI 任务会在单台机器上运行。测试运行器会在同一包内、具有相同 preload 的测试文件间复用浏览器和模块缓存。替换模块的文件使用 Bun 的 `--isolate` 在每个文件之间重置注册表和全局变量。运行器每处理八个文件就回收进程，以限制内存占用。覆盖率运行会在 `test-output/` 和 `coverage/` 下为每个进程各写一份报告。

对于 Pull Request，运行器会将已提交的改动与 merge base 对比。它沿着 import、re-export、字面量惰性 import 和模块 mock 追踪到使用它们的测试，同时追踪通过文件系统读取、子进程和计算型 import 加载额外输入的测试。PR 覆盖率报告描述的就是这一选择结果。在干净分支上复现该选择：

```bash
bun run test:unit:coverage --affected-base=$(git rev-parse origin/main)
```

运行器还会追踪 CSS import 和 `Bun.file(import.meta.dir + "/Widget.module.css")` 这类字面量模式。它会沿着 import 追进 Bun preload mock 工厂（包括 `requireActual`）。只注册 stub 不会加载它替换的模块。删除前端文件、修改共享 preload、修改输入以及分析失败都会触发全量运行。后端 Python 改动与前端改动一起出现、并带有生成的 SDK 预览时，文件系统检查仍保持开启。推送、手动运行和每周检查始终运行完整套件。

PR 按默认顺序运行。每周检查会在 1783–1787 之间轮换 seed，每次检查一个。使用打印出的命令重放指定分组和 seed，然后传入单个文件来缩小失败范围：

```bash
bun run test:unit tools/unit-runner.test.ts
bun run test:unit --randomize --seed=1783 tools/unit-runner.test.ts
```

仅在特定 seed 下失败的用例通常意味着多个用例之间共享了状态。在 `beforeEach` 中重建可变的测试夹具，在 `afterEach` 中释放。为依赖时钟的断言使用 fake timers。为每个依赖使用限定作用域的 spy 或 provider fixture。

看门狗超时表示父进程在整个不活动窗口内没有看到任何测试开始或结束。如果失败，检查 import；如果测试运行器一直没有进展，检查最后一个完成的用例及其 setup 和 teardown。控制台输出本身不能重置看门狗。运行器会对失败分组报告失败，即使其余文件成功也会以失败退出。

### Git Hooks
本项目使用 Python `pre-commit` 钩子来保证代码质量。安装钩子请在项目根目录执行 `make configure-hooks`。
这会在每次 pre-push 时安装钩子并运行，确保 Python 与 JavaScript/TypeScript 代码都符合 lint 规范。

如果需要直接使用相同的 `pre-commit` 钩子格式化或检查，请在项目根目录运行 `make fmt` 或 `make fmt-check`。

## 生态

| 项目 | 说明 |
|------|------|
| [label-studio][lso] | 服务端部分，以 pip 包形式发布 |
| [label-studio-frontend][lsf] | 前端部分，使用 JavaScript 和 React 编写，可嵌入到你的应用中 |
| [label-studio-converter][lsc] | 将标注编码为你常用机器学习库的格式 |
| [label-studio-transformers][lst] | 已接入并配置好、可与 Label Studio 配合使用的 Transformers 库 |
| [datamanager][dm] | 数据探索工具 |

## 许可证

本软件基于 [Apache 2.0 LICENSE](../LICENSE) 授权 © [HumanSignal](https://www.humansignal.com/). 2020-2026

<img src="https://github.com/HumanSignal/label-studio/blob/develop/images/opossum_looking.png?raw=true" title="Hey everyone!" height="140" width="140" />

[lsc]: https://github.com/HumanSignal/label-studio-converter
[lst]: https://github.com/HumanSignal/label-studio-transformers

[lsf]: ../../web/libs/editor/README.md
[dm]: ../../web/libs/datamanager/README.md
[lso]: ../../web/apps/labelstudio/README.md
