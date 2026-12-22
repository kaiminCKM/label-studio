"""Health checks for stale async jobs."""

import logging

import django_rq
import rq
from core.redis import redis_connected
from django.utils import timezone
from jobs.constants import (
    ERROR_MAX_LENGTH,
    HEARTBEAT_TIMEOUT_SECONDS,
    NOT_FOUND_GRACE_SECONDS,
    RQ_QUEUE_NAME,
    ExecutionMode,
    Status,
)
from jobs.models import AsyncJob
from rq.job import Job

logger = logging.getLogger(__name__)

LIVE_RQ_STATUSES = frozenset({'queued', 'started', 'deferred', 'scheduled'})
DEAD_RQ_STATUSES = frozenset({'failed', 'not found', 'stopped', 'canceled', 'cancelled'})
FINISHED_RQ_STATUSES = frozenset({'finished'})
ACTIVE_JOB_STATUSES = (Status.PENDING, Status.RUNNING)


def ensure_jobs_fresh(jobs):
    for job in jobs:
        try:
            health_check_job(job)
        except Exception:
            logger.warning('Health check failed for async job %s', getattr(job, 'pk', job), exc_info=True)


def health_check_job(job):
    if job.deleted_at is not None:
        return False
    if job.execution_mode != ExecutionMode.ASYNC.value:
        return False
    if job.status not in (Status.PENDING.value, Status.RUNNING.value):
        return False
    if not job.rq_job_id:
        return False
    now = timezone.now()
    if redis_connected():
        rq_status = fetch_rq_job_status(job.rq_job_id)
        if rq_status in DEAD_RQ_STATUSES:
            if rq_status == 'not found' and job.status == Status.PENDING.value:
                created_at = job.created_at or job.updated_at
                if created_at and (now - created_at).total_seconds() < NOT_FOUND_GRACE_SECONDS:
                    return False
            return _mark_failed(job, f'RQ 队列任务状态异常: {rq_status}')
        if rq_status in LIVE_RQ_STATUSES:
            return False
        if rq_status not in FINISHED_RQ_STATUSES:
            logger.warning(
                'Async job %s has unrecognized RQ status %r; falling back to heartbeat check',
                job.pk,
                rq_status,
            )
    last_progress = job.updated_at or job.created_at
    if last_progress and (now - last_progress).total_seconds() > HEARTBEAT_TIMEOUT_SECONDS:
        return _mark_failed(job, '任务心跳超时')
    return False


def fetch_rq_job_status(rq_job_id):
    queue = django_rq.get_queue(RQ_QUEUE_NAME)
    try:
        rq_job = Job.fetch(rq_job_id, connection=queue.connection)
        return rq_job.get_status()
    except (rq.exceptions.NoSuchJobError, TypeError):
        return 'not found'
    except Exception:
        logger.warning('Failed to fetch RQ job status for %s', rq_job_id, exc_info=True)
        return 'unknown'


def _mark_failed(job, error):
    now = timezone.now()
    fields = {
        'status': Status.FAILED,
        'error': error[:ERROR_MAX_LENGTH],
        'finished_at': now,
        'updated_at': now,
    }
    updated = AsyncJob.objects.filter(
        pk=job.pk,
        execution_mode=ExecutionMode.ASYNC,
        status__in=ACTIVE_JOB_STATUSES,
        deleted_at__isnull=True,
    ).update(**fields)
    if updated:
        for key, value in fields.items():
            setattr(job, key, value)
    return bool(updated)
