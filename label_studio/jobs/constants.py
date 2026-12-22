"""Async job constants."""

from django.db import models


class Status(models.TextChoices):
    PENDING = 'pending', 'Pending'
    RUNNING = 'running', 'Running'
    PAUSED = 'paused', 'Paused'
    COMPLETED = 'completed', 'Completed'
    FAILED = 'failed', 'Failed'
    CANCELLED = 'cancelled', 'Cancelled'


class ItemStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    SUCCEEDED = 'succeeded', 'Succeeded'
    FAILED = 'failed', 'Failed'


class ExecutionMode(models.TextChoices):
    ASYNC = 'async', 'Async'
    SYNC = 'sync', 'Sync'


ACTION_PAUSE = 'pause'
ACTION_RESUME = 'resume'
ACTION_CANCEL = 'cancel'
ACTION_RETRY = 'retry'
ACTION_DELETE = 'delete'
ACTION_VIEW_RESULT = 'view_result'

TERMINAL_STATUSES = frozenset({'completed', 'failed', 'cancelled'})
RETRYABLE_STATUSES = frozenset({'failed', 'cancelled'})
ACTIVE_STATUSES = frozenset({'pending', 'running'})

DEFAULT_BATCH_SIZE = 100
HEARTBEAT_TIMEOUT_SECONDS = 3600.0
NOT_FOUND_GRACE_SECONDS = 60.0
RQ_QUEUE_NAME = 'default'
ERROR_MAX_LENGTH = 2000

ERROR_SYNC_CONTROL_UNSUPPORTED = '同步执行模式不支持任务控制操作'
ERROR_NO_ORGANIZATION = '当前用户没有可用的组织'
ERROR_UNREGISTERED_JOB_TYPE = '未注册的任务类型'
ERROR_JOB_NOT_FOUND = '任务不存在'
ERROR_CONTROL_FORBIDDEN = '没有该任务的控制权限'
ERROR_DELETE_NON_TERMINAL = '只能删除已结束的任务，请先取消任务'
ERROR_RETRY_FAILED_ONLY_PENDING = '任务存在未处理明细，请使用 incomplete 重试'
