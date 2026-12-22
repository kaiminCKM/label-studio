"""Service layer for async job creation, queries and controls."""

import logging
from datetime import datetime, time

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from django.utils.timezone import get_current_timezone, is_naive, make_aware
from jobs import dispatch, engine
from jobs.constants import (
    ERROR_CONTROL_FORBIDDEN,
    ERROR_DELETE_NON_TERMINAL,
    ERROR_JOB_NOT_FOUND,
    ERROR_MAX_LENGTH,
    ERROR_NO_ORGANIZATION,
    ERROR_RETRY_FAILED_ONLY_PENDING,
    ERROR_SYNC_CONTROL_UNSUPPORTED,
    ERROR_UNREGISTERED_JOB_TYPE,
    TERMINAL_STATUSES,
    ExecutionMode,
    ItemStatus,
    Status,
)
from jobs.models import AsyncJob
from jobs.permissions import user_has_control_permission
from jobs.registry import get_job_type
from projects.models import Project

logger = logging.getLogger(__name__)

VALID_STATUSES = frozenset(Status.values)


class JobOperationError(Exception):
    def __init__(self, detail, status_code=400):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def _get_organization(user):
    return getattr(user, 'active_organization', None)


def _resolve_project(organization, project_id):
    if project_id is None:
        return None
    project = Project.objects.filter(pk=project_id, organization=organization).first()
    if project is None:
        raise JobOperationError('项目不存在或不属于当前组织')
    return project


def create_job(user, data):
    organization = _get_organization(user)
    if organization is None:
        raise JobOperationError(ERROR_NO_ORGANIZATION)
    job_type = data.get('job_type', '')
    spec = get_job_type(job_type)
    if spec is None:
        raise JobOperationError(f'{ERROR_UNREGISTERED_JOB_TYPE}: {job_type}')
    project = _resolve_project(organization, data.get('project'))
    payload = data.get('payload') or {}
    if not isinstance(payload, dict):
        raise JobOperationError('payload 必须是对象')
    name = (data.get('name') or '').strip()
    if spec.validate_payload is not None:
        context = {'user': user, 'organization': organization, 'project': project, 'name': name}
        try:
            spec.validate_payload(payload, context)
        except JobOperationError:
            raise
        except Exception as exc:
            raise JobOperationError(str(exc) or 'payload 校验失败') from exc
    job = AsyncJob.objects.create(
        organization=organization,
        project=project,
        job_type=spec.code,
        name=name or spec.label or spec.code,
        payload=payload,
        status=Status.PENDING,
        execution_mode=dispatch.get_execution_mode(),
        created_by=user,
    )
    try:
        total = engine.prepare_job(job)
    except Exception as exc:
        logger.warning('Async job %s prepare failed', job.pk, exc_info=True)
        engine.fail_job(job, f'{type(exc).__name__}: {exc}'[:ERROR_MAX_LENGTH])
        return job
    if total == 0:
        engine.complete_empty_job(job)
        return job
    dispatch.dispatch_job(job)
    job.refresh_from_db()
    return job


def _job_queryset(user):
    organization = _get_organization(user)
    if organization is None:
        return AsyncJob.objects.none()
    queryset = AsyncJob.objects.filter(organization=organization, deleted_at__isnull=True).filter(
        Q(project__isnull=True) | Q(project__organization=organization)
    )
    if organization.has_deleted(user):
        queryset = queryset.filter(project__isnull=True)
    return queryset


def get_job(user, pk):
    organization = _get_organization(user)
    if organization is None:
        raise JobOperationError(ERROR_JOB_NOT_FOUND, 404)
    job = (
        AsyncJob.objects.select_related('project', 'organization')
        .filter(pk=pk, organization=organization, deleted_at__isnull=True)
        .first()
    )
    if job is None:
        raise JobOperationError(ERROR_JOB_NOT_FOUND, 404)
    if job.project is not None and not job.project.has_permission(user):
        raise JobOperationError(ERROR_JOB_NOT_FOUND, 404)
    return job


def list_jobs(user, query_params):
    queryset = _job_queryset(user)
    job_type = query_params.get('job_type')
    if job_type:
        queryset = queryset.filter(job_type=job_type)
    status_param = query_params.get('status')
    if status_param:
        statuses = [item.strip() for item in status_param.split(',') if item.strip()]
        invalid = [item for item in statuses if item not in VALID_STATUSES]
        if not statuses or invalid:
            raise JobOperationError(f"无效的任务状态: {', '.join(invalid) or status_param}")
        queryset = queryset.filter(status__in=statuses)
    project_param = query_params.get('project')
    if project_param not in (None, ''):
        try:
            project_id = int(project_param)
        except (TypeError, ValueError) as exc:
            raise JobOperationError('无效的项目筛选条件') from exc
        queryset = queryset.filter(project_id=project_id)
    created_from = query_params.get('created_from')
    if created_from:
        queryset = queryset.filter(created_at__gte=_parse_datetime_param(created_from))
    created_to = query_params.get('created_to')
    if created_to:
        queryset = queryset.filter(created_at__lte=_parse_datetime_param(created_to, end_of_day=True))
    return queryset.order_by('-created_at', '-id')


def _parse_datetime_param(value, *, end_of_day=False):
    parsed = parse_datetime(value)
    if parsed is None:
        date_value = parse_date(value)
        if date_value is None:
            raise JobOperationError('无效的时间格式，需为 ISO 8601 日期或时间')
        parsed = datetime.combine(date_value, time.max if end_of_day else time.min)
    if is_naive(parsed):
        parsed = make_aware(parsed, get_current_timezone())
    return parsed


def _require_control_permission(user, job):
    if not user_has_control_permission(user, job):
        raise JobOperationError(ERROR_CONTROL_FORBIDDEN, 403)


def _require_async_mode(job):
    if job.execution_mode != ExecutionMode.ASYNC.value:
        raise JobOperationError(ERROR_SYNC_CONTROL_UNSUPPORTED)


def pause_job(user, pk):
    job = get_job(user, pk)
    _require_control_permission(user, job)
    _require_async_mode(job)
    if job.status not in (Status.PENDING.value, Status.RUNNING.value):
        raise JobOperationError('当前任务状态不能暂停')
    now = timezone.now()
    updated = AsyncJob.objects.filter(
        pk=job.pk,
        deleted_at__isnull=True,
        status__in=[Status.PENDING.value, Status.RUNNING.value],
    ).update(pause_requested=True, updated_at=now)
    if not updated:
        raise JobOperationError('当前任务状态不能暂停')
    job.refresh_from_db()
    return job


def resume_job(user, pk):
    job = get_job(user, pk)
    _require_control_permission(user, job)
    _require_async_mode(job)
    if job.status != Status.PAUSED.value:
        raise JobOperationError('当前任务状态不能恢复')
    now = timezone.now()
    updated = AsyncJob.objects.filter(
        pk=job.pk, deleted_at__isnull=True, status=Status.PAUSED
    ).update(status=Status.PENDING, pause_requested=False, updated_at=now)
    if not updated:
        raise JobOperationError('当前任务状态不能恢复')
    job.refresh_from_db()
    dispatch.dispatch_job(job)
    job.refresh_from_db()
    return job


def cancel_job(user, pk):
    job = get_job(user, pk)
    _require_control_permission(user, job)
    _require_async_mode(job)
    now = timezone.now()
    if job.status == Status.PENDING.value:
        updated = AsyncJob.objects.filter(
            pk=job.pk, deleted_at__isnull=True, status=Status.PENDING
        ).update(
            status=Status.CANCELLED,
            cancel_requested=True,
            finished_at=now,
            updated_at=now,
        )
    elif job.status == Status.PAUSED.value:
        updated = AsyncJob.objects.filter(
            pk=job.pk, deleted_at__isnull=True, status=Status.PAUSED
        ).update(
            status=Status.CANCELLED,
            cancel_requested=True,
            finished_at=now,
            updated_at=now,
        )
    elif job.status == Status.RUNNING.value:
        updated = AsyncJob.objects.filter(
            pk=job.pk, deleted_at__isnull=True, status=Status.RUNNING
        ).update(cancel_requested=True, updated_at=now)
    else:
        raise JobOperationError('当前任务状态不能取消')
    if not updated:
        raise JobOperationError('当前任务状态不能取消')
    job.refresh_from_db()
    return job


def retry_job(user, pk, scope='incomplete'):
    job = get_job(user, pk)
    _require_control_permission(user, job)
    _require_async_mode(job)
    if scope not in ('incomplete', 'failed_only'):
        raise JobOperationError('无效的重试范围')
    can_retry = job.status in (Status.FAILED.value, Status.CANCELLED.value) or (
        job.status == Status.COMPLETED.value and job.failed_count > 0
    )
    if not can_retry:
        raise JobOperationError('当前任务状态不能重试')
    if scope == 'failed_only' and job.items.filter(status=ItemStatus.PENDING).exists():
        raise JobOperationError(ERROR_RETRY_FAILED_ONLY_PENDING)
    now = timezone.now()
    with transaction.atomic():
        job.items.filter(status=ItemStatus.FAILED).update(status=ItemStatus.PENDING, updated_at=now)
        succeeded_count = job.items.filter(status=ItemStatus.SUCCEEDED).count()
        filters = {'pk': job.pk, 'deleted_at__isnull': True, 'status': job.status}
        if job.status == Status.COMPLETED.value:
            filters['failed_count__gt'] = 0
        updated = AsyncJob.objects.filter(**filters).update(
            status=Status.PENDING,
            error='',
            finished_at=None,
            cancel_requested=False,
            pause_requested=False,
            succeeded_count=succeeded_count,
            failed_count=0,
            processed_count=succeeded_count,
            updated_at=now,
        )
        if not updated:
            raise JobOperationError('当前任务状态不能重试')
    job.refresh_from_db()
    dispatch.dispatch_job(job)
    job.refresh_from_db()
    return job


def delete_job(user, pk):
    job = get_job(user, pk)
    _require_control_permission(user, job)
    if job.status not in TERMINAL_STATUSES:
        raise JobOperationError(ERROR_DELETE_NON_TERMINAL)
    now = timezone.now()
    updated = AsyncJob.objects.filter(
        pk=job.pk,
        deleted_at__isnull=True,
        status__in=TERMINAL_STATUSES,
    ).update(deleted_at=now, updated_at=now)
    if not updated:
        raise JobOperationError(ERROR_JOB_NOT_FOUND, 404)
    job.deleted_at = now
    job.updated_at = now
    spec = get_job_type(job.job_type)
    if spec is not None and spec.on_delete is not None:
        try:
            spec.on_delete(job)
        except Exception:
            logger.warning('on_delete hook failed for async job %s', job.pk, exc_info=True)
    return True
