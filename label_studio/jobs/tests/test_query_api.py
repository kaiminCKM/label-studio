from datetime import timedelta

import pytest
from django.utils import timezone
from jobs.models import AsyncJob
from jobs.registry import JobTypeSpec, register_job_type
from jobs.tests.helpers import make_client, make_org, make_user
from organizations.models import OrganizationMember
from projects.tests.factories import ProjectFactory

pytestmark = pytest.mark.django_db


def register_spec(code='demo', result_url=None):
    register_job_type(
        JobTypeSpec(
            code=code,
            control_permission='prelabel.run',
            process_batch=lambda job, items: [],
            result_url=result_url,
        )
    )


def make_job(org, *, status='pending', job_type='demo', project=None, execution_mode='async', **overrides):
    defaults = {
        'organization': org,
        'project': project,
        'job_type': job_type,
        'name': f'{job_type}-job',
        'status': status,
        'execution_mode': execution_mode,
    }
    defaults.update(overrides)
    return AsyncJob.objects.create(**defaults)


def test_list_and_detail_are_scoped_to_organization_and_not_deleted():
    org = make_org()
    other_org = make_org()
    user = make_user(org, 'manager')
    client = make_client(user)
    visible = make_job(org, name='visible')
    make_job(other_org, name='other-org')
    deleted = make_job(org, name='deleted')
    AsyncJob.objects.filter(pk=deleted.pk).update(deleted_at=timezone.now())
    other_project = ProjectFactory(organization=other_org)
    make_job(org, name='foreign-project', project=other_project)

    list_response = client.get('/api/jobs/')
    assert list_response.status_code == 200
    data = list_response.json()
    assert set(data.keys()) == {'count', 'next', 'previous', 'results'}
    assert [row['id'] for row in data['results']] == [visible.id]
    assert data['count'] == 1

    detail = client.get(f'/api/jobs/{visible.id}/')
    assert detail.status_code == 200
    assert detail.json()['id'] == visible.id

    assert client.get('/api/jobs/999999/').status_code == 404
    assert client.get(f'/api/jobs/{deleted.id}/').status_code == 404
    assert client.get(f'/api/jobs/{make_job(other_org).id}/').status_code == 404


def test_project_access_is_enforced_on_list_and_detail():
    org = make_org()
    project = ProjectFactory(organization=org)
    user = make_user(org, 'manager')
    project_job = make_job(org, project=project)
    plain_job = make_job(org)
    OrganizationMember.objects.filter(user=user, organization=org).update(deleted_at=timezone.now())
    client = make_client(user)

    assert client.get(f'/api/jobs/{project_job.id}/').status_code == 404

    response = client.get('/api/jobs/')
    assert response.status_code == 200
    expected_ids = sorted([plain_job.id])
    assert sorted(row['id'] for row in response.json()['results']) == expected_ids


def test_list_filters_by_type_status_project_and_time():
    org = make_org()
    user = make_user(org, 'manager')
    client = make_client(user)
    project_a = ProjectFactory(organization=org)
    project_b = ProjectFactory(organization=org)
    now = timezone.now()
    job_pending = make_job(org, status='pending', job_type='demo', project=project_a)
    job_running = make_job(org, status='running', job_type='demo', project=project_a)
    job_completed = make_job(org, status='completed', job_type='other', project=project_b)
    AsyncJob.objects.filter(pk=job_pending.pk).update(created_at=now - timedelta(days=3))
    AsyncJob.objects.filter(pk=job_running.pk).update(created_at=now - timedelta(days=2))
    AsyncJob.objects.filter(pk=job_completed.pk).update(created_at=now - timedelta(days=1))

    by_type = client.get('/api/jobs/', {'job_type': 'demo'}).json()
    assert {row['id'] for row in by_type['results']} == {job_pending.id, job_running.id}

    by_status = client.get('/api/jobs/', {'status': 'pending,running'}).json()
    assert {row['id'] for row in by_status['results']} == {job_pending.id, job_running.id}

    by_project = client.get('/api/jobs/', {'project': project_b.id}).json()
    assert {row['id'] for row in by_project['results']} == {job_completed.id}

    from_value = (now - timedelta(days=2)).date().isoformat()
    to_value = now.date().isoformat()
    by_time = client.get('/api/jobs/', {'created_from': from_value, 'created_to': to_value}).json()
    assert {row['id'] for row in by_time['results']} == {job_running.id, job_completed.id}

    invalid_status = client.get('/api/jobs/', {'status': 'pending,unknown'})
    assert invalid_status.status_code == 400
    invalid_project = client.get('/api/jobs/', {'project': 'abc'})
    assert invalid_project.status_code == 400
    invalid_time = client.get('/api/jobs/', {'created_from': 'not-a-date'})
    assert invalid_time.status_code == 400


def test_list_pagination_and_ordering():
    org = make_org()
    user = make_user(org, 'manager')
    client = make_client(user)
    base = timezone.now()
    jobs = []
    for i in range(5):
        job = make_job(org, name=f'job-{i}')
        AsyncJob.objects.filter(pk=job.pk).update(created_at=base - timedelta(minutes=i))
        jobs.append(job)
    expected = [job.id for job in jobs]

    first_page = client.get('/api/jobs/', {'page': 1, 'page_size': 2}).json()
    assert first_page['count'] == 5
    assert first_page['results'][0]['id'] == expected[0]
    assert first_page['next'] is not None
    assert [row['id'] for row in first_page['results']] == expected[:2]

    second_page = client.get('/api/jobs/', {'page': 2, 'page_size': 2}).json()
    assert [row['id'] for row in second_page['results']] == expected[2:4]

    capped_group = make_org()
    capped_user = make_user(capped_group, 'manager')
    bulk = [
        AsyncJob(organization=capped_group, job_type='demo', name=f'bulk-{i}', status='pending', execution_mode='async')
        for i in range(105)
    ]
    AsyncJob.objects.bulk_create(bulk)
    capped = make_client(capped_user).get('/api/jobs/', {'page_size': 500}).json()
    assert capped['count'] == 105
    assert len(capped['results']) == 100


def test_detail_fields_and_progress_consistency():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec('demo', result_url=lambda job: f'/projects/{job.id}/results')
    job = make_job(
        org,
        status='completed',
        execution_mode='sync',
        total_count=4,
        processed_count=4,
        succeeded_count=3,
        failed_count=1,
        finished_at=timezone.now(),
    )

    response = client.get(f'/api/jobs/{job.id}/')

    assert response.status_code == 200
    data = response.json()
    expected_fields = {
        'id',
        'organization_id',
        'project',
        'job_type',
        'name',
        'status',
        'execution_mode',
        'pause_requested',
        'cancel_requested',
        'total_count',
        'processed_count',
        'succeeded_count',
        'failed_count',
        'progress_percent',
        'error',
        'result_url',
        'allowed_actions',
        'created_by',
        'created_at',
        'started_at',
        'updated_at',
        'finished_at',
    }
    assert expected_fields <= set(data.keys())
    assert data['processed_count'] == data['succeeded_count'] + data['failed_count']
    assert data['progress_percent'] == 100
    assert data['result_url'] == f'/projects/{job.id}/results'
    assert data['allowed_actions'] == ['view_result', 'delete']


def test_result_url_rules_and_allowed_actions():
    org = make_org()
    client = make_client(make_user(org, 'manager'))
    register_spec('with_url', result_url=lambda job: f'/results/{job.id}')
    register_spec('without_url')

    completed = make_job(org, job_type='with_url', status='completed', execution_mode='async')
    failed = make_job(org, job_type='with_url', status='failed', execution_mode='async')
    running = make_job(org, job_type='with_url', status='running', execution_mode='async')
    no_rule = make_job(org, job_type='without_url', status='completed', execution_mode='async')

    completed_data = client.get(f'/api/jobs/{completed.id}/').json()
    assert completed_data['result_url'] == f'/results/{completed.id}'
    assert completed_data['allowed_actions'] == ['view_result', 'delete']

    failed_data = client.get(f'/api/jobs/{failed.id}/').json()
    assert failed_data['result_url'] is None
    assert failed_data['allowed_actions'] == ['retry', 'delete']

    running_data = client.get(f'/api/jobs/{running.id}/').json()
    assert running_data['result_url'] is None
    assert 'view_result' not in running_data['allowed_actions']

    no_rule_data = client.get(f'/api/jobs/{no_rule.id}/').json()
    assert no_rule_data['result_url'] is None
    assert no_rule_data['allowed_actions'] == ['delete']


def test_reading_jobs_triggers_health_check():
    from unittest.mock import patch

    org = make_org()
    client = make_client(make_user(org, 'manager'))
    job = make_job(org, status='running', rq_job_id='rq-dead')

    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='failed'),
    ):
        detail = client.get(f'/api/jobs/{job.id}/')

    assert detail.status_code == 200
    assert detail.json()['status'] == 'failed'

    other = make_job(org, status='starting', rq_job_id='rq-dead2')
    AsyncJob.objects.filter(pk=other.pk).update(status='pending')
    with (
        patch('jobs.health.redis_connected', return_value=True),
        patch('jobs.health.fetch_rq_job_status', return_value='failed'),
    ):
        listed = client.get('/api/jobs/')
    assert listed.status_code == 200
    status_by_id = {row['id']: row['status'] for row in listed.json()['results']}
    assert status_by_id[other.id] == 'failed'
