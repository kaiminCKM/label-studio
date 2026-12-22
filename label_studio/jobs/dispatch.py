"""Execution mode detection and RQ dispatch glue."""

import logging

from core.redis import redis_connected, start_job_async_or_sync
from django.conf import settings
from django.utils import timezone
from jobs.constants import ERROR_MAX_LENGTH, RQ_QUEUE_NAME, ExecutionMode
from jobs.engine import fail_job, run_job
from jobs.models import AsyncJob

logger = logging.getLogger(__name__)


def get_execution_mode():
    return ExecutionMode.ASYNC.value if redis_connected() else ExecutionMode.SYNC.value


def dispatch_job(job):
    try:
        result = start_job_async_or_sync(
            run_job,
            job.pk,
            queue_name=RQ_QUEUE_NAME,
            job_timeout=settings.RQ_LONG_JOB_TIMEOUT,
        )
    except Exception as exc:
        logger.exception('Failed to dispatch async job %s', job.pk)
        fail_job(job, f'{type(exc).__name__}: {exc}'[:ERROR_MAX_LENGTH])
        return job
    rq_job_id = getattr(result, 'id', None)
    if rq_job_id:
        rq_job_id = str(rq_job_id)
        AsyncJob.objects.filter(pk=job.pk).update(rq_job_id=rq_job_id, updated_at=timezone.now())
        job.rq_job_id = rq_job_id
    job.refresh_from_db()
    return job
