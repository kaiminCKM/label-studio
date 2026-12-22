> 中文翻译，原文：[label_studio/core/async_migrations.md](async_migrations.md)。两者不一致时以原文为准。

# Label Studio 中的异步迁移

## 概述

异步迁移是一种在后台执行重数据库操作（例如创建索引、批量更新数据）的机制，不会阻塞 Django 的主迁移流程。

## 关键组件

### AsyncMigrationStatus

用于跟踪异步迁移状态的模型（`label_studio/core/models.py:12`）。

**状态：**
- `SCHEDULED` - 迁移已排期但尚未开始
- `STARTED` - 迁移已开始或已入队
- `IN PROGRESS` - 迁移进行中（查看 meta 了解 job_id 或状态）
- `FINISHED` - 迁移成功完成
- `ERROR` - 迁移完成但存在错误（查看 meta 了解详情）

### make_sql_migration 辅助工具

创建新异步迁移的主要工具位于 `label_studio/core/migration_helpers.py:55`。

### 部署安全的任务启动

迁移任务会通过 `start_migration_job`（`MIGRATION_JOB_START_DELAY_SECONDS`）延迟约 15 分钟启动，使其在滚动部署**完成之后**运行——由新的 worker 执行，而不是部署期间仍存活的旧 worker。`make_sql_migration` 会自动使用它；**手写迁移在安排异步任务时必须调用 `start_migration_job`，而不是 `start_job_async_or_sync`**。

#### 调度定义在迁移模块内部的函数

如果任务函数就定义在**迁移模块本身**（手写回填的常见情况），请传入**带点号的路径字符串**，而不是直接引用函数：

```python
def forwards(apps, schema_editor):
    start_migration_job(
        f'{__name__}.run_backfill',
        migration_name=migration_name,
        queue_name=settings.SERVICE_QUEUE_NAME,
    )
```

`start_migration_job` 会把字符串目标交给 `run_migration_job`，由它在 worker 上通过 `import_string` 导入。这是必需的，因为 Python 不会把名称以数字开头的子模块（例如 `0005_...`）绑定为父包的属性，RQ 无法从这类模块反序列化直接的函数引用——在 worker 上会抛出 `AttributeError`/`ValueError`。如果因为滚动部署期间 worker 尚未升级导致导入失败，`run_migration_job` 还会自动重排自身（延迟 `MIGRATION_JOB_RESCHEDULE_DELAY_SECONDS`，默认 30 秒）。

## 如何创建新的异步迁移

### 使用 make_sql_migration 辅助工具

```python
from django.db import migrations
from core.migration_helpers import make_sql_migration

# SQL for forward migration
sql_forwards = (
    'CREATE INDEX CONCURRENTLY IF NOT EXISTS my_index_name '
    'ON my_table (column1, column2);'
)

# SQL for rollback
sql_backwards = (
    'DROP INDEX CONCURRENTLY IF EXISTS my_index_name;'
)

class Migration(migrations.Migration):
    atomic = False  # Important for CONCURRENTLY operations in PostgreSQL

    dependencies = [
        ("tasks", "0054_previous_migration"),
    ]

    operations = [
        migrations.RunPython(
            *make_sql_migration(
                sql_forwards,
                sql_backwards,
                migration_name=__name__,  # Automatically uses module name
                apply_on_sqlite=False,  # Optional: whether to apply on SQLite (default False)
                execute_immediately=False,  # Optional: execute immediately or allow scheduling
            )
        ),
    ]
```

### make_sql_migration 参数

- **sql_forwards**（必填）：正向迁移的 SQL
- **sql_backwards**（必填）：回滚的 SQL
- **migration_name**（必填）：迁移名称。传入 `__name__` 可自动使用模块名（例如 `tasks.migrations.0055_task_proj_octlen_idx_async`）
- **apply_on_sqlite**（可选，默认 `False`）：是否在 SQLite 上执行该 SQL
- **execute_immediately**（可选，默认 `False`）：立即执行还是允许排期

## 迁移排期

### 自动排期

默认情况下，运行 `manage.py migrate` 时迁移会立即执行。但你可以启用排期模式。

**启用排期模式：**

设置环境变量：
```bash
export ALLOW_SCHEDULED_MIGRATIONS=true
```

### 排期行为

当 `ALLOW_SCHEDULED_MIGRATIONS=true` 且 `execute_immediately=False` 时：

1. 迁移运行时，会创建一条状态为 `SCHEDULED` 的 `AsyncMigrationStatus` 记录
2. 迁移不会自动执行
3. 管理员可以通过 Django Admin 手动触发已排期的迁移

### 强制立即执行

如果希望无论 `ALLOW_SCHEDULED_MIGRATIONS` 如何设置都立即执行某个迁移：

```python
operations = [
    migrations.RunPython(
        *make_sql_migration(
            sql_forwards,
            sql_backwards,
            migration_name=__name__,
            execute_immediately=True,  # Force immediate execution
        )
    ),
]
```
