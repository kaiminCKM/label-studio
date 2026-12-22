# Proposal

## Why

<!-- 1~2 句：要解决什么问题，为什么现在做 -->

## What Changes

<!-- 新增 / 修改 / 删除的行为，具体到可观察结果，不写实现细节 -->

## 修改边界

<!-- 本表是 /review 判定越界的唯一依据：路径必须可匹配，不接受「相关模块」这类表述 -->

| 类别 | 文件 / 目录 | 说明 |
| --- | --- | --- |
| 将改动 | `<path>` | <落点与理由> |
| 不改动 | `<path>` | <排除理由> |

## Capabilities

### New Capabilities

<!-- 新增能力，每项对应 specs/<capability-path>/spec.md，路径段用 kebab-case；无则写「无」 -->

- `<capability-path>`: <这项能力覆盖什么>

### Modified Capabilities

<!-- 需求发生变化的既有能力，用 openspec/specs/ 下既有路径，不移动不改名；无则写「无」 -->

- `<existing-capability-path>`: <哪条需求变了>

## 影响范围与兼容性

| 项 | 结论 |
| --- | --- |
| 启动 / 配置 | <是否受影响> |
| 接口契约 | <请求/响应字段是否变化，前端是否需同步> |
| 数据结构 | <模型、迁移、数据兼容与回滚> |
| 下游模块 / 前端 | <谁需要同步改> |

## 行为概览

<!-- 一行一条 WHEN/THEN，供 specs 展开；详细判定写在 specs，不在本文件重复 -->

- WHEN <条件> THEN <结果>

## Acceptance Criteria

<!-- 可核对的完成标准：什么现象出现即可判定本次变更达成 -->
