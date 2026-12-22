# Django 工程约定

> 以下为从 `.cursor/rules/` 提取的常驻硬约束；完整细则与示例以 `.cursor/rules/async_migrations.mdc` 与相关上游文件为准。

## 1. 大 QuerySet 遍历

- 遍历大数据量 QuerySet 使用 `core.utils.iterators.iterate_queryset()`，不要直接使用 `.iterator()`。

```python
from core.utils.iterators import iterate_queryset

for obj in iterate_queryset(queryset):
    process(obj)
```

- `iterate_queryset()` 不保证顺序；需要顺序时不要使用它。
- 注意实现边界：显式 `GROUP BY` 的聚合 QuerySet 会退回 `queryset.iterator()` 流式读取；需要稳定分页或特定排序时先确认语义。

## 2. 异步迁移

- 触发场景：大表加索引、预计超过 CI/CD 迁移超时的 DDL、阻塞写入的 schema 变更、长时间数据回填。
- 长耗时迁移使用异步执行：
  - 迁移设置 `atomic = False`；
  - DDL 通过 `start_job_async_or_sync`（`core.redis`）入队，在 RQ worker 中执行；
  - 使用 `AsyncMigrationStatus`（`core.models`）记录开始/完成状态，便于观测与重试；
  - PostgreSQL 使用 `CREATE INDEX CONCURRENTLY` / `DROP INDEX CONCURRENTLY` 等非阻塞语句，其他数据库保留可用回退；
  - 迁移文件由 `python label_studio/manage.py makemigrations` 生成，不手写迁移文件。
- 完整模板与细节见 `.cursor/rules/async_migrations.mdc`。

## 3. 迁移与模型改动

- 修改 `models.py` 时同步生成迁移，并按「修改边界」要求检查数据兼容性、回滚方案与所有调用方。
- 迁移与模型属于谨慎区，改动后执行改动范围静态检查与受影响测试。
- 不在迁移中写入环境特定的硬编码路径、凭据或外部服务地址。
