from types import SimpleNamespace
from unittest.mock import patch

import pytest
from django.utils import timezone
from jobs.models import AsyncJob, AsyncJobItem
from jobs.registry import JobTypeSpec, register_job_type
from jobs.tests.helpers import make_client, make_org, make_user

pytestmark = pytest.mark.django_db


def register_spec(code='demo', permission='prelabel.run', on_delete=None):
    register_job_type(
        JobTypeSpec(
            code=code,
            control_permission=permission,
            process_batch=lambda job, items: [],
            on_delete=on_delete,
        )
    )


def make_job(org, *, status='failed', execution_mode='async', **overrides):
    defaults = {
        'organization': org,
        'job_type': 'demo',
        'name': 'demo',
        'status': status,
        'execution_mode': execution_mode,
    }
    defaults.update(overrides)
    return AsyncJob.objects.create(**defaults)


def add_items(job, specs):
    items = []
    for index, (item_status, attempts) in enumerate(specs):
        items.append(
            AsyncJobItem(
                job=job,
                item_key=f'item-{index}',
                status=item_status,
                attempts=attempts,
                last_error='old error' if item_status == 'failed' else '',
            )
        )
    AsyncJobItem.objects.bulk_create(items)
    return {item.item_key: item for item in job.items.all()}


def test_retry_incomplete_resets_failed_and_pending_only():
    org = make_org()
    user = make_user(org, 'manager')
    client = make_client(user)
    register_spec()
    job = make_job(
        org,
        status='failed',
        total_count=3,
        succeeded_count=1,
        failed_count=1,
        processed_count=2,
        error='boom',
        finished_at=timezone.now(),
    )
    items = add_items(job, [('succeeded', 1), ('failed', 2), ('pending', 0)])

    with patch('jobs.dispatch.start_job_async_or_sync', return_value=SimpleNamespace(id='rq-next')) as mock:
        response = client.post(f'/api/jobs/{job.id}/retry/', {}, format='json')

    assert response.status_code == 200
    data = response.json()
    assert data['status'] == 'pending'
    assert data['error'] == ''
    assert data['finished_at'] is None
    assert data['total_count'] == 3
    assert data['succeeded_count'] == 1
    assert data['failed_count'] == 0
    assert data['processed_count'] == 1
    mock.assert_called_once()

    items_after = {item.item_key: item for item in job.items.all()}
    assert items_after['item-0'].status == 'succeeded'
    assert items_after['item-0'].attempts == 1
    assert items_after['item-1'].status == 'pending'
    assert items_after['item-1'].attempts == 2
    assert items_after['item-2'].status == 'pending'
    assert items_after['item-2'].attempts == 0
    assert items['item-1'].pk == items_after['item-1'].pk


def test_retry_failed_only_resets_only_failed_and_allows_partial_completed():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(
        org,
        status='completed',
        total_count=2,
        succeeded_count=1,
        failed_count=1,
        processed_count=2,
        finished_at=timezone.now(),
    )
    add_items(job, [('succeeded', 1), ('failed', 1)])

    with patch('jobs.dispatch.start_job_async_or_sync', return_value=SimpleNamespace(id='rq-2')):
        response = client.post(f'/api/jobs/{job.id}/retry/', {'scope': 'failed_only'}, format='json')

    assert response.status_code == 200
    data = response.json()
    assert data['status'] == 'pending'
    assert data['succeeded_count'] == 1
    assert data['failed_count'] == 0
    assert data['processed_count'] == 1
    jobs_items = {item.item_key: item for item in job.items.all()}
    assert jobs_items['item-0'].status == 'succeeded'
    assert jobs_items['item-1'].status == 'pending'


def test_retry_failed_only_with_pending_items_rejected():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status='failed', total_count=2, succeeded_count=0, failed_count=1, processed_count=1)
    add_items(job, [('failed', 1), ('pending', 0)])

    response = client.post(f'/api/jobs/{job.id}/retry/', {'scope': 'failed_only'}, format='json')

    assert response.status_code == 400
    assert 'incomplete' in response.json()['detail']
    job.refresh_from_db()
    assert job.status == 'failed'
    assert job.items.get(item_key='item-0').status == 'failed'
    assert job.items.get(item_key='item-1').status == 'pending'


@pytest.mark.parametrize('status', ['pending', 'running', 'paused', 'completed'])
def test_retry_rejected_for_non_retryable_states(status):
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status=status, failed_count=0)

    response = client.post(f'/api/jobs/{job.id}/retry/', {}, format='json')

    assert response.status_code == 400
    job.refresh_from_db()
    assert job.status == status


def test_retry_sync_mode_rejected():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status='failed', execution_mode='sync')

    response = client.post(f'/api/jobs/{job.id}/retry/', {}, format='json')

    assert response.status_code == 400
    assert '同步' in response.json()['detail']
    job.refresh_from_db()
    assert job.status == 'failed'


@pytest.mark.parametrize('status', ['completed', 'failed', 'cancelled'])
def test_delete_terminal_jobs_soft_deletes_and_hides(status):
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status=status)

    response = client.delete(f'/api/jobs/{job.id}/')
    assert response.status_code == 204
    job.refresh_from_db()
    assert job.deleted_at is not None

    assert client.get(f'/api/jobs/{job.id}/').status_code == 404
    assert client.post(f'/api/jobs/{job.id}/pause/').status_code == 404
    assert client.post(f'/api/jobs/{job.id}/retry/', {}, format='json').status_code == 404
    assert client.delete(f'/api/jobs/{job.id}/').status_code == 404
    listing = client.get('/api/jobs/').json()
    assert job.id not in [row['id'] for row in listing['results']]


@pytest.mark.parametrize('status', ['pending', 'running', 'paused'])
def test_delete_non_terminal_job_rejected(status):
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status=status)

    response = client.delete(f'/api/jobs/{job.id}/')

    assert response.status_code == 400
    assert '取消' in response.json()['detail']
    job.refresh_from_db()
    assert job.status == status
    assert job.cancel_requested is False
    assert job.deleted_at is None


def test_delete_calls_hook_once_and_works_without_hook():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    calls = []
    register_spec(code='hooked', on_delete=lambda job: calls.append(job.pk))
    register_spec(code='plain')

    hooked_job = make_job(org, job_type='hooked', status='completed')
    plain_job = make_job(org, job_type='plain', status='completed')

    assert client.delete(f'/api/jobs/{hooked_job.id}/').status_code == 204
    assert calls == [hooked_job.id]

    assert client.delete(f'/api/jobs/{plain_job.id}/').status_code == 204
    plain_job.refresh_from_db()
    assert plain_job.deleted_at is not None


def test_delete_hook_failure_does_not_block_deletion():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec(code='broken', on_delete=lambda job: (_ for _ in ()).throw(RuntimeError('cleanup failed')))

    job = make_job(org, job_type='broken', status='completed')
    response = client.delete(f'/api/jobs/{job.id}/')

    assert response.status_code == 204
    job.refresh_from_db()
    assert job.deleted_at is not None


def test_delete_sync_mode_terminal_job_allowed():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec()
    job = make_job(org, status='completed', execution_mode='sync')

    assert client.delete(f'/api/jobs/{job.id}/').status_code == 204


def test_retry_and_delete_require_permission():
    org = make_org()
    register_spec()
    job = make_job(org, status='failed')
    annotator_client = make_client(make_user(org, 'annotator'))

    assert annotator_client.post(f'/api/jobs/{job.id}/retry/', {}, format='json').status_code == 403
    assert annotator_client.delete(f'/api/jobs/{job.id}/').status_code == 403
    job.refresh_from_db()
    assert job.status == 'failed'
    assert job.deleted_at is None
