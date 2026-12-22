> 中文翻译，原文：[web/libs/editor/README.md](README.md)。两者不一致时以原文为准。

# Label Studio Frontend

Label Studio Frontend（LSF）是 Label Studio 生态中的关键模块，驱动整个标注流程。它是纯前端模块，将用于创建标注的界面与统一标注格式的数据层结合在一起。Label Studio 中的每一次人工标注都是通过 LSF 完成的，因此它是系统的核心。

### 使用说明

LSF 提供了用于运行和测试的脚本：

_重要提示：这些脚本必须在 web 目录或其子目录中执行。脚本依赖 web 目录结构和依赖项组织方式，必须在正确的目录下才能正常工作。_

- **`bun run lsf:watch`：持续构建 LSF**
  - 对开发至关重要，该脚本持续构建 Label Studio Frontend（LSF），让你在 Label Studio 环境中实时看到改动效果。
- **`bun run lsf:serve`：独立运行 LSF**
  - 以独立模式运行 Label Studio Frontend，访问 http://localhost:3000 即可使用。
- **`bun run lsf:integration`：运行集成测试**
  - 使用 Cypress 运行集成测试，验证 LSF 各部分能否正确协同工作。需要先以独立模式运行 LSF（`bun run lsf:serve`）。
- **`bun run lsf:integration:ui`：以 UI 模式运行集成测试**
  - 以 UI 模式运行集成测试，便于调试时直观查看测试过程。需要先以独立模式运行 LSF（`bun run lsf:serve`）。
- **`bun run lsf:unit`：运行 LSF 单元测试**
  - 对维护代码质量和可靠性至关重要，在协作开发环境中尤其重要。

<img src="https://github.com/HumanSignal/label-studio/blob/develop/images/opossum_looking.png?raw=true" title="Hey everyone!" height="140" width="140" />
