> 中文翻译，原文：[CONTRIBUTING.md](CONTRIBUTING.md)。两者不一致时以原文为准。

# Label Studio 贡献者指南

想参与贡献 Label Studio？本指南帮助你了解如何为项目做贡献，包括可贡献的类型、每种贡献的标准、Label Studio 项目的整体组织方式以及贡献流程。

## 贡献类型

虽然代码贡献是开源软件最常见的参与方式，但参与 Label Studio 社区开发和维护的途径还有很多。除了代码 Pull Request，你还可以通过缺陷报告、文档修订、功能请求、标注模板、存储后端和机器学习示例来贡献。你也可以加入 Label Studio 社区 Slack，与社区成员互动并解答问题。贡献不分大小！

### 文档更新

参与 Label Studio 最简单的方式之一是更新文档。文档是新用户接触 Label Studio 的第一入口，应当引导用户完成整个使用过程。帮助编写清晰准确的文档，会对整个用户社区的体验产生持久影响。

除改动本身外，文档更新还应在 Pull Request 中描述所解决的文档问题，以及该 PR 如何解决它。

请使用 Docs Update 模板提交 Pull Request，并在标题前加 `docs:` 前缀。

### 缺陷报告

缺陷报告有助于发现开发团队在测试中可能遗漏的问题，或影响用户体验的边界情况。一份好的缺陷报告不仅提醒开发团队存在问题，还会提供复现、验证和修复该问题的条件。

填写缺陷报告时，请尽可能包含以下信息。如果开发团队无法复现你的问题，就无法采取必要的修复措施。

缺陷报告可能处于以下几种状态：

- **verified（已验证）**：缺陷报告已核实，进入开发修复流程
- **not a bug（非缺陷）**：报告描述的不是缺陷，可能是预期行为或平台配置错误所致
- **needs information（需要补充信息）**：开发团队无法核实该问题，需要更多信息才能处理
- **fixed（已修复）**：该缺陷已在最新版 Label Studio 中修复

当缺陷报告进入 “fixed” 或 “not a bug” 状态时，issue 会被关闭。

请使用 Bug Report 模板提交 issue。

### 缺陷修复

缺陷修复建立在缺陷报告之上，提供解决该问题的代码。提交修复前，请先提交缺陷报告，为开发团队提供必要的背景信息。缺陷修复应遵循 Label Studio 的编码规范，并包含测试。单元测试既用于证明缺陷已修复，也用于防止日后回归。除单元测试外，还应提供验收标准，供 QA 团队验证应用行为。缺陷修复必须引用原始缺陷报告。

请使用 Bug Fix 模板提交 Pull Request，并在标题前加 `fix:` 前缀。

### 标注模板

Label Studio 最强大的特性之一是其灵活可配置的标注界面。Label Studio 随附多个示例标注界面，覆盖多种场景。如果你有默认模板未覆盖的工作流，可以提交新的界面模板。

请使用 Annotation Interface 模板提交 Pull Request，并在标题前加 `feat:` 前缀。

### 机器学习后端示例

[Label Studio ML Backend 仓库](https://github.com/HumanSignal/label-studio-ml-backend)包含多种机器学习示例，用户可基于它们构建自己的机器学习系统。请确保示例遵循该仓库约定，并在 `[README.md](http://README.md)` 中提供完整文档，包括硬件要求、安装说明和使用示例。Pull Request 标题请加 `feat:` 前缀。

### 导出格式新增或改进

[Label Studio Converter 仓库](https://github.com/HumanSignal/label-studio-converter)帮助你将标注编码为你常用机器学习库的格式。它可以在命令行中运行，也可以直接在 Label Studio 内运行。提交新的编解码器时，Pull Request 标题请加 `feat:` 前缀。

### 功能请求

你可能会发现 Label Studio 缺少某个能减少标注流程摩擦的功能。开发团队希望听到你的反馈，功能请求有助于确定 Label Studio 平台后续工作的优先级。

提供具体的用户故事示例（功能如何工作）会帮助开发团队和产品团队理解需求。用户故事遵循标准格式：作为 *[用户]*，我希望 *[达成结果]*，以便 *[获得收益/价值]*。

### 功能实现

功能实现是一项大得多的工作，需要与开发团队协作。它包含两大部分：产品需求文档（PRD）和功能 Pull Request。

PRD 应以 `prd:` 前缀提交为 issue，包含以下部分：

- *Problem（问题）*：描述你希望通过该功能解决的问题。
- *Proof of Concept (PoC) Notes（概念验证说明）*：如有可运行代码，附上分支链接并说明 PoC 如何工作。
- *User Stories（用户故事）*：功能如何工作的具体示例，格式类似：作为 *[用户]*，我希望 *[执行动作]*，以便 *[获得收益/价值]*。

核心研发与产品团队会评审该功能请求并给出反馈。若功能被接受，随后应提交 Pull Request。功能 PR 应包含：

- 实现该功能所需的代码。
- 证明功能可用的单元测试和集成测试。
- 描述如何使用该功能的文档。
- commit message 中的验收标准，说明 QA 应如何测试以确保功能符合预期。
- commit message 中指向 PRD issue 的链接。

Pull Request 标题请加 `feat:` 前缀。

### 评审预期

我们可能会要求将某些改动（尤其是较大改动，或涉及后端基础设施性能敏感部分的改动）置于功能开关之后，以确保安全上线。这种情况下，我们会提供功能开关名称（在代码中用 `flag_set` 检查），或直接将功能开关添加到你的 PR 中。

我们也可能在 PR 中添加 JIRA 工单引用，用于跟踪哪些改动进入了不同版本。

## 代码组织

### [Label Studio](https://github.com/humansignal/label-studio)

Label Studio 的主仓库，包含标注管理的大部分逻辑。你可能参与贡献的三个区域：

* `label_studio`——主应用，包含大部分后端代码。
* `web/apps/labelstudio`——所有前端元素的中心集成点。
* `web/libs/editor`——前端库，使用 React 构建 UI，使用 mobx-state-tree 管理状态。
* `web/libs/datamanager`——Label Studio Data Manager（数据探索工具）的前端界面。


### [Label Studio SDK](https://github.com/HumanSignal/label-studio-sdk)

用于基于 Label Studio API 构建高级自动化和集成的 Python SDK。

### [Label Studio Converter](https://github.com/HumanSignal/label-studio-converter)

在 Label Studio 格式与各种机器学习格式之间互转的库，可独立运行，也可作为 Label Studio 的扩展运行。

### [Label Studio ML Backend](https://github.com/HumanSignal/label-studio-ml-backend)

用于构建 Label Studio 机器学习集成的机器学习后端接口与服务端代码，包含若干示例后端。

## 编码规范

提交代码改动 PR 时，请遵循以下规范。

- 保持 PR 精简，只针对单个功能或单个缺陷。
- 字符串使用单引号。
- 用注释说明代码块。
- 使用语义清晰的变量命名。
- 优先使用职责单一的短函数。
- 优先松耦合。
- 遵循 QA 强制执行的所有 lint 规范。我们使用 `[ruff](https://beta.ruff.rs/docs/)` 做 lint 和代码风格检查，并正在引入 `[mypy](https://github.com/python/mypy)` 做静态类型检查，这些最终都会在 CI 中强制执行。请为所有新代码添加类型注解！
- 优先提交较小的补丁。粗略标准是改动控制在 400 行左右，更大的改动请拆分为多个 PR。

### 测试

- 提交缺陷修复和新功能时请包含单元测试。单元测试既证明代码正确，也能防止未来的破坏性变更。
- 测试 API 端点时尽可能使用 `tavern`。
- 缺陷修复和新功能请描述验收标准，为 QA 团队提供明确的行为预期。验收标准的形式为：“当用户执行 <动作> 时，则 <预期行为>。”
- 提交 PR 后，确认代码覆盖率检查和 PR 自动测试通过。
- 文档类 PR 请确认改动在自动生成的预览中渲染正确。
- Label Studio 后端代码应同时兼容 sqlite 和 postgresql 数据库。自动测试会分别针对 sqlite 和 postgresql 环境运行，但请谨慎使用特定数据库后端的特性。

### 其他问题

如果本指南未解答你的疑问，请在 [Label Studio Slack 社区](https://slack.labelstud.io/?source=github-contrib)的 #contributor 频道联系我们。
