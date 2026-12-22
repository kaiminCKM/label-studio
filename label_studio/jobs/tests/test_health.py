from datetime import timedelta
from unittest.mock import patch

import pytest
from django.utils import timezone
from jobs import health
from jobs.constants import HEARTBEAT_TIMEOUT_SECONDS, NOT_FOUND_GRACE_SECONDS, ExecutionMode, Status
from jobs.models import AsyncJob
from jobs.tests.helpers import make_org

pytestmark = pytest.mark.django_db


def make_job(*, status=Status.PENDING, execution_mode=ExecutionMode.ASYNC, rq_job_id='rq-1', **overrides):
    defaults = {
        'organization': make_org(),
        'job_type': 'demo',
        'name': 'demo',
        'status': status,
        'execution_mode': execution_mode,
        'rq_job_id': rq_job_id,
    }
    defaults.update(overrides)
    return AsyncJob.objects.create(**defaults)


@pytest.mark.parametrize('rq_status', ['failed', 'stopped', 'canceled', 'cancelled'])
def test_dead_rq_status_marks_job_failed(rq_status):
    job = make_job(status=Status.RUNNING)
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value=rq_status),
    ):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert job.finished_at is not None
    assert rq_status in job.error


def test_not_found_respects_grace_period_for_pending():
    job = make_job(status=Status.PENDING)
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='not found'),
    ):
        health.ensure_jobs_fresh([job])
        job.refresh_from_db()
        assert job.status == Status.PENDING

        old_created = timezone.now() - timedelta(seconds=NOT_FOUND_GRACE_SECONDS + 60)
        AsyncJob.objects.filter(pk=job.pk).update(created_at=old_created)
        job.refresh_from_db()
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert job.finished_at is not None
    assert 'not found' in job.error


def test_running_job_not_found_fails_immediately():
    job = make_job(status=Status.RUNNING)
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='not found'),
    ):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED


@pytest.mark.parametrize('rq_status', ['queued', 'started', 'deferred', 'scheduled'])
def test_live_rq_status_is_not_failed_by_heartbeat(rq_status):
    job = make_job(status=Status.RUNNING)
    AsyncJob.objects.filter(pk=job.pk).update(
        updated_at=timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS + 100)
    )
    job.refresh_from_db()
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value=rq_status),
    ):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.RUNNING
    assert job.finished_at is None


def test_heartbeat_timeout_marks_job_failed_without_redis():
    job = make_job(status=Status.RUNNING)
    AsyncJob.objects.filter(pk=job.pk).update(
        updated_at=timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS + 100)
    )
    job.refresh_from_db()
    with patch('jobs.health.redis_connected', return_value=False):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert job.finished_at is not None
    assert job.error


def test_heartbeat_timeout_marks_pending_job_failed():
    job = make_job(status=Status.PENDING)
    old = timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS + 100)
    AsyncJob.objects.filter(pk=job.pk).update(created_at=old, updated_at=old)
    job.refresh_from_db()
    with patch('jobs.health.redis_connected', return_value=False):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED


def test_fresh_heartbeat_is_not_failed():
    job = make_job(status=Status.RUNNING)
    with patch('jobs.health.redis_connected', return_value=False):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.RUNNING


def test_transport_error_is_treated_as_unknown_and_not_failed():
    job = make_job(status=Status.PENDING)
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='unknown'),
    ):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.PENDING


def test_transport_error_falls_back_to_heartbeat_check():
    job = make_job(status=Status.RUNNING)
    AsyncJob.objects.filter(pk=job.pk).update(
        updated_at=timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS + 100)
    )
    job.refresh_from_db()
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='unknown'),
    ):
        health.ensure_jobs_fresh([job])

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert job.finished_at is not None
    assert job.error


def test_sync_terminal_and_missing_rq_id_jobs_are_not_touched():
    old = timezone.now() - timedelta(seconds=HEARTBEAT_TIMEOUT_SECONDS + 500)
    sync_job = make_job(status=Status.PENDING, execution_mode=ExecutionMode.SYNC, rq_job_id=None)
    completed_job = make_job(status=Status.COMPLETED, rq_job_id='rq-done')
    no_rq_job = make_job(status=Status.RUNNING, rq_job_id=None)
    for job in (sync_job, completed_job, no_rq_job):
        AsyncJob.objects.filter(pk=job.pk).update(updated_at=old)
        job.refresh_from_db()
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='failed'),
    ):
        health.ensure_jobs_fresh([sync_job, completed_job, no_rq_job])

    sync_job.refresh_from_db()
    completed_job.refresh_from_db()
    no_rq_job.refresh_from_db()
    assert sync_job.status == Status.PENDING
    assert completed_job.status == Status.COMPLETED
    assert completed_job.error == ''
    assert no_rq_job.status == Status.RUNNING
