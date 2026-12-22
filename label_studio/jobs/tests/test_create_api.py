from types import SimpleNamespace
from unittest.mock import patch

import pytest
from jobs import engine
from jobs.models import AsyncJob, AsyncJobItem
from jobs.registry import ItemResult, JobTypeSpec, register_job_type
from jobs.tests.helpers import make_client, make_org, make_user
from projects.tests.factories import ProjectFactory

pytestmark = pytest.mark.django_db


def make_spec(code='demo', permission='prelabel.run', batch_size=2, *, validate=None, prepare=None, process=None):
    def default_prepare(job):
        AsyncJobItem.objects.bulk_create(
            [AsyncJobItem(job=job, item_key='a'), AsyncJobItem(job=job, item_key='b')],
            ignore_conflicts=True,
        )

    def default_process(job, items):
        return [ItemResult(item_key=item.item_key, succeeded=True) for item in items]

    spec = JobTypeSpec(
        code=code,
        label='演示任务',
        control_permission=permission,
        batch_size=batch_size,
        validate_payload=validate,
        prepare=prepare if prepare is not None else default_prepare,
        process_batch=process or default_process,
    )
    register_job_type(spec)
    return spec


def test_create_unknown_job_type_returns_400_without_records():
    org = make_org()
    client = make_client(make_user(org, 'manager'))

    response = client.post('/api/jobs/', {'job_type': 'missing', 'payload': {}}, format='json')

    assert response.status_code == 400
    assert '未注册' in response.json()['detail']
    assert AsyncJob.objects.count() == 0
    assert AsyncJobItem.objects.count() == 0


def test_create_invalid_payload_returns_400_without_records():
    org = make_org()
    client = make_client(make_user(org, 'manager'))

    def validate(payload, context):
        if 'task_ids' not in payload:
            raise ValueError('缺少 task_ids')

    make_spec(validate=validate)

    response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')

    assert response.status_code == 400
    assert 'task_ids' in response.json()['detail']
    assert AsyncJob.objects.count() == 0
    assert AsyncJobItem.objects.count() == 0


def test_create_project_must_belong_to_current_organization():
    org = make_org()
    other_org = make_org()
    other_project = ProjectFactory(organization=other_org)
    client = make_client(make_user(org, 'manager'))
    make_spec()

    response = client.post(
        '/api/jobs/', {'job_type': 'demo', 'payload': {}, 'project': other_project.id}, format='json'
    )
    assert response.status_code == 400
    assert AsyncJob.objects.count() == 0

    own_project = ProjectFactory(organization=org)
    response = client.post(
        '/api/jobs/', {'job_type': 'demo', 'payload': {}, 'project': own_project.id}, format='json'
    )
    assert response.status_code == 201
    assert response.json()['project'] == own_project.id

    response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')
    assert response.status_code == 201
    assert response.json()['project'] is None


def test_create_async_mode_enqueues_and_returns_pending():
    org = make_org()
    user = make_user(org, 'manager')
    client = make_client(user)
    make_spec()

    fake_rq_job = SimpleNamespace(id='rq-123')
    with (
        patch('jobs.dispatch.redis_connected', return_value=True),
        patch('jobs.dispatch.start_job_async_or_sync', return_value=fake_rq_job) as dispatch_mock,
    ):
        response = client.post('/api/jobs/', {'job_type': 'demo', 'name': '我的任务', 'payload': {}}, format='json')

    assert response.status_code == 201
    data = response.json()
    assert data['status'] == 'pending'
    assert data['execution_mode'] == 'async'
    assert data['job_type'] == 'demo'
    assert data['name'] == '我的任务'
    assert data['organization_id'] == org.id
    assert data['created_by'] == user.id
    assert data['total_count'] == 2
    assert data['processed_count'] == 0
    assert data['allowed_actions'] == ['pause', 'cancel']
    dispatch_mock.assert_called_once()
    _, kwargs = dispatch_mock.call_args
    assert kwargs['queue_name'] == 'default'

    job = AsyncJob.objects.get(pk=data['id'])
    assert job.rq_job_id == 'rq-123'
    assert job.items.count() == 2


def test_create_sync_mode_runs_inline_and_returns_completed():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    make_spec()

    response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')

    assert response.status_code == 201
    data = response.json()
    assert data['execution_mode'] == 'sync'
    assert data['status'] == 'completed'
    assert data['name'] == '演示任务'
    assert data['total_count'] == 2
    assert data['processed_count'] == 2
    assert data['succeeded_count'] == 2
    assert data['failed_count'] == 0
    assert data['progress_percent'] == 100
    assert data['finished_at'] is not None
    assert data['allowed_actions'] == ['delete']


def test_create_sync_mode_failure_returns_201_failed_job():
    org = make_org()
    client = make_client(make_user(org, 'manager'))

    def explode(job, items):
        raise RuntimeError('model backend down')

    make_spec(process=explode)

    response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')

    assert response.status_code == 201
    data = response.json()
    assert data['status'] == 'failed'
    assert 'model backend down' in data['error']
    assert data['finished_at'] is not None
    assert data['allowed_actions'] == ['delete']


def test_prepare_is_idempotent_and_total_matches_items():
    org = make_org()
    user = make_user(org, 'manager')
    make_spec()

    with (
        patch('jobs.dispatch.redis_connected', return_value=True),
        patch('jobs.dispatch.start_job_async_or_sync', return_value=SimpleNamespace(id='rq-1')),
    ):
        client = make_client(user)
        response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')

    job = AsyncJob.objects.get(pk=response.json()['id'])
    assert job.total_count == 2
    assert job.items.count() == 2

    total = engine.prepare_job(job)

    job.refresh_from_db()
    assert total == 2
    assert job.total_count == 2
    assert job.items.count() == 2


def test_zero_items_job_completes_directly():
    org = make_org()
    client = make_client(make_user(org, 'manager'))

    def empty_prepare(job):
        return None

    make_spec(prepare=empty_prepare)

    response = client.post('/api/jobs/', {'job_type': 'demo', 'payload': {}}, format='json')

    assert response.status_code == 201
    data = response.json()
    assert data['status'] == 'completed'
    assert data['total_count'] == 0
    assert data['processed_count'] == 0
    assert data['progress_percent'] == 100
    assert data['finished_at'] is not None


def test_create_requires_authentication():
    from rest_framework.test import APIClient

    response = APIClient().post('/api/jobs/', {'job_type': 'demo'}, format='json')
    assert response.status_code in (401, 403)
