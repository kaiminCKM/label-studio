"""Batch execution engine decoupled from RQ."""

import logging

from django.db import transaction
from django.db.models import F, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from jobs.constants import (
    ERROR_MAX_LENGTH,
    ERROR_UNREGISTERED_JOB_TYPE,
    ItemStatus,
    Status,
)
from jobs.models import AsyncJob, AsyncJobItem
from jobs.registry import get_job_type

logger = logging.getLogger(__name__)


def prepare_job(job):
    spec = get_job_type(job.job_type)
    if spec is None:
        raise ValueError(f'{ERROR_UNREGISTERED_JOB_TYPE}: {job.job_type}')
    if spec.prepare is not None:
        spec.prepare(job)
    total = AsyncJobItem.objects.filter(job=job).count()
    now = timezone.now()
    AsyncJob.objects.filter(pk=job.pk).update(total_count=total, updated_at=now)
    job.total_count = total
    return total


def claim_job(job_id):
    now = timezone.now()
    paused = AsyncJob.objects.filter(
        pk=job_id, status=Status.PENDING, pause_requested=True, deleted_at__isnull=True
    ).update(status=Status.PAUSED, updated_at=now)
    if paused:
        return False
    claimed = AsyncJob.objects.filter(
        pk=job_id, status=Status.PENDING, pause_requested=False, deleted_at__isnull=True
    ).update(
        status=Status.RUNNING,
        started_at=Coalesce('started_at', Value(now)),
        updated_at=now,
    )
    return bool(claimed)


def run_job(job_id):
    if not claim_job(job_id):
        return
    job = AsyncJob.objects.filter(pk=job_id).first()
    if job is None:
        return
    spec = get_job_type(job.job_type)
    if spec is None:
        _fail_running_job(job, f'{ERROR_UNREGISTERED_JOB_TYPE}: {job.job_type}')
        return
    while True:
        job.refresh_from_db(
            fields=['status', 'pause_requested', 'cancel_requested', 'succeeded_count', 'failed_count']
        )
        if job.status != Status.RUNNING:
            return
        if job.cancel_requested:
            _transition_running(job, Status.CANCELLED, finish=True)
            return
        if job.pause_requested:
            _transition_running(job, Status.PAUSED, finish=False)
            return
        batch = list(job.items.filter(status=ItemStatus.PENDING).order_by('id')[: spec.batch_size])
        if not batch:
            _finalize_completion(job)
            return
        try:
            results = list(spec.process_batch(job, batch))
            _apply_results(job, batch, results)
        except Exception as exc:
            logger.exception('Async job %s failed during batch processing', job.pk)
            _fail_running_job(job, _error_text(exc))
            return


def fail_job(job, error):
    fields = {
        'status': Status.FAILED,
        'error': _error_text(error),
        'finished_at': timezone.now(),
        'updated_at': timezone.now(),
    }
    updated = AsyncJob.objects.filter(
        pk=job.pk, status__in=[Status.PENDING, Status.RUNNING, Status.PAUSED]
    ).update(**fields)
    if updated:
        for key, value in fields.items():
            setattr(job, key, value)
    return bool(updated)


def complete_empty_job(job):
    now = timezone.now()
    fields = {
        'status': Status.COMPLETED,
        'total_count': 0,
        'processed_count': 0,
        'succeeded_count': 0,
        'failed_count': 0,
        'finished_at': now,
        'updated_at': now,
    }
    updated = AsyncJob.objects.filter(pk=job.pk, status=Status.PENDING).update(**fields)
    if updated:
        for key, value in fields.items():
            setattr(job, key, value)
    return bool(updated)


def _apply_results(job, batch, results):
    batch_by_key = {item.item_key: item for item in batch}
    result_by_key = {}
    for result in results:
        key = result.item_key
        if key in result_by_key:
            raise ValueError(f'duplicate result for item {key}')
        result_by_key[key] = result
    missing = set(batch_by_key) - set(result_by_key)
    unknown = set(result_by_key) - set(batch_by_key)
    if missing or unknown:
        raise ValueError(f'missing results={sorted(missing)} unknown results={sorted(unknown)}')

    now = timezone.now()
    succeeded = failed = 0
    with transaction.atomic():
        for item in batch:
            result = result_by_key[item.item_key]
            if result.succeeded:
                item.status = ItemStatus.SUCCEEDED
                item.last_error = ''
                succeeded += 1
            else:
                item.status = ItemStatus.FAILED
                item.last_error = _error_text(result.error or '执行失败')
                failed += 1
            item.attempts += 1
            item.updated_at = now
        AsyncJobItem.objects.bulk_update(batch, ['status', 'attempts', 'last_error', 'updated_at'])
        AsyncJob.objects.filter(pk=job.pk).update(
            succeeded_count=F('succeeded_count') + succeeded,
            failed_count=F('failed_count') + failed,
            processed_count=F('processed_count') + succeeded + failed,
            updated_at=now,
        )
        job.succeeded_count += succeeded
        job.failed_count += failed
        job.processed_count = job.succeeded_count + job.failed_count


def _finalize_completion(job):
    job.refresh_from_db(fields=['succeeded_count', 'failed_count', 'processed_count'])
    if job.succeeded_count == 0 and job.failed_count > 0:
        last_error = (
            job.items.filter(status=ItemStatus.FAILED)
            .exclude(last_error='')
            .order_by('-updated_at')
            .values_list('last_error', flat=True)
            .first()
        )
        summary = f'全部 {job.failed_count} 条明细失败'
        if last_error:
            summary = f'{summary}: {last_error[:200]}'
        _transition_running(job, Status.FAILED, error=summary)
        return
    _transition_running(job, Status.COMPLETED)


def _transition_running(job, status, *, error=None, finish=True):
    now = timezone.now()
    fields = {'status': status, 'updated_at': now}
    if finish:
        fields['finished_at'] = now
    if error is not None:
        fields['error'] = _error_text(error)
    updated = AsyncJob.objects.filter(pk=job.pk, status=Status.RUNNING).update(**fields)
    if updated:
        for key, value in fields.items():
            setattr(job, key, value)
    return bool(updated)


def _fail_running_job(job, error):
    now = timezone.now()
    fields = {
        'status': Status.FAILED,
        'error': _error_text(error),
        'finished_at': now,
        'updated_at': now,
    }
    updated = AsyncJob.objects.filter(pk=job.pk, status=Status.RUNNING).update(**fields)
    if updated:
        for key, value in fields.items():
            setattr(job, key, value)
    return bool(updated)


def _error_text(error):
    return str(error)[:ERROR_MAX_LENGTH]
