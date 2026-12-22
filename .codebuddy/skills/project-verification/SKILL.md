---
name: project-verification
description: 当需要为改动选择验证档位与命令、执行后端或前端检查、或处理检查失败时使用。
---

# 项目验证手册

本文件是 label-studio 仓库验证命令的唯一口径；规则与 OpenSpec schema 只引用这里，不重复命令正文。

## 1. 档位与原则

| 档位 | `review-gated`（默认） | `spec-driven` / 以测试为主 |
| --- | --- | --- |
| L1 任务组 | 改动范围静态检查 | 相关测试文件 |
| L2 提交前 | 改动范围静态检查 + 直接受影响测试 | 本次涉及测试全部通过 |
| L3 合并 / 发布 | 按用户要求或 CI 运行完整套件 | 完整套件 |

- 单任务不跑全量 `make test` 或全量前端单测；全量只用于用户明确要求或合并/发布前回归。
- 不在验证时顺手修改构建/测试配置来提速。
- 静态检查先用只读命令确认结果；自动修复只在任务需要时另行执行并检查 diff。

## 2. 后端（Python / Django）

在仓库根目录执行。

- 改动范围静态检查：

  ```bash
  uv run ruff check <改动路径>
  ```

- 指定测试路径（改动范围或直接受影响的测试）：

  ```bash
  DJANGO_DB=sqlite uv run pytest <测试路径> -q
  ```

  需要沿用项目默认过滤时追加 `-m "not integration_tests"`；运行集成测试前确认所需服务与依赖已就绪。

- 涉及 settings / URL / 应用注册时，可在环境齐备后运行 Django 系统检查：

  ```bash
  DJANGO_DB=sqlite DJANGO_SETTINGS_MODULE=core.settings.label_studio uv run python label_studio/manage.py check
  ```

- 全量后端测试（仅显式要求或发布前）：

  ```bash
  make test
  ```

## 3. 前端（React / TypeScript / bun）

- 改动范围静态检查：

  ```bash
  cd web && bunx biome check <改动路径>
  ```

- 指定测试路径（文件或目录）：

  ```bash
  cd web && bun run test:unit <测试路径>
  ```

- 全量前端单测（仅显式要求或发布前）：

  ```bash
  cd web && bun run test:unit
  ```

- 涉及构建入口或打包配置时，按需执行 `cd web && bun run build` 或 `cd web && bun run lsf:build`。

## 4. 失败处置

1. 先读错误输出，确认失败文件与原因；编译/导入/语法错误优先于测试失败。
2. 首次失败先原样重跑一次，排除环境抖动或并行写入干扰；同一错误连续两次失败再判定为源码问题。
3. 修复自己引入的问题；同一问题最多修 3 次，仍失败则停止，说明原因、影响面与下一步建议。
4. 禁止删除、跳过、放宽断言或 mock 掉真实契约来制造通过。
5. 并发、事务、幂等、外部回调、浏览器视觉等无法静态核对的行为，给出可操作的手工验证点，不伪造测试通过。

## 5. 环境提示

- 项目通过 `uv` 管理 Python 依赖；若报 `Required uv version ... does not match`，先检查 `uv --version` 并按 `pyproject.toml` 要求更新本地 `uv` 或切换到匹配环境，再判断代码是否失败。
- 前端依赖与脚本在 `web/` 下由 `bun` 管理；不要混用 npm/yarn 安装依赖或修改锁文件。
- 只报告本次实际执行的命令、结果与未执行项；不要把未跑通的检查写成通过。
