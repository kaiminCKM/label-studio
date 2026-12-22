from unittest.mock import patch

import pytest
from jobs.models import AsyncJob
from jobs.registry import JobTypeSpec, register_job_type
from jobs.tests.helpers import make_client, make_org, make_user

pytestmark = pytest.mark.django_db


def register_spec(code='demo', permission='prelabel.run'):
    register_job_type(
        JobTypeSpec(code=code, control_permission=permission, process_batch=lambda job, items: [])
    )


def make_job(org, *, status='pending', execution_mode='async', **overrides):
    defaults = {
        'organization': org,
        'job_type': 'demo',
        'name': 'demo',
        'status': status,
        'execution_mode': execution_mode,
    }
    defaults.update(overrides)
    return AsyncJob.objects.create(**defaults)


def test_pause_pending_and_running_jobs_sets_flag_without_immediate_status_change():
    org = make_org()
    register_spec()
    client = make_client(make_user(org, 'manager'))
    pending = make_job(org, status='pending')
    running = make_job(org, status='running')

    pending_resp = client.post(f'/api/jobs/{pending.id}/pause/')
    assert pending_resp.status_code == 200
    assert pending_resp.json()['status'] == 'pending'
    assert pending_resp.json()['pause_requested'] is True

    running_resp = client.post(f'/api/jobs/{running.id}/pause/')
    assert running_resp.status_code == 200
    assert running_resp.json()['status'] == 'running'
    assert running_resp.json()['pause_requested'] is True

    pending.refresh_from_db()
    running.refresh_from_db()
    assert pending.pause_requested is True
    assert running.pause_requested is True


def test_pause_and_cancel_reject_invalid_states_without_changes():
    org = make_org()
    register_spec()
    client = make_client(make_user(org, 'manager'))
    completed = make_job(org, status='completed')
    paused = make_job(org, status='paused')

    for job, action in (
        (completed, 'pause'),
        (completed, 'cancel'),
        (paused, 'pause'),
    ):
        response = client.post(f'/api/jobs/{job.id}/{action}/')
        assert response.status_code == 400
        job.refresh_from_db()
        assert job.status == ('completed' if job.pk == completed.pk else 'paused')
        if job.pk == completed.pk:
            assert job.pause_requested is False
            assert job.cancel_requested is False
            assert job.finished_at is None


def test_resume_paused_job_clears_flag_and_redispatches():
    org = make_org()
    register_spec()
    user = make_user(org, 'manager')
    client = make_client(user)
    job = make_job(org, status='paused', pause_requested=True)

    with patch('jobs.dispatch.start_job_async_or_sync', return_value=None) as dispatch_mock:
        response = client.post(f'/api/jobs/{job.id}/resume/')

    assert response.status_code == 200
    data = response.json()
    assert data['status'] == 'pending'
    assert data['pause_requested'] is False
    dispatch_mock.assert_called_once()


def test_resume_rejects_non_paused_states():
    org = make_org()
    register_spec()
    client = make_client(make_user(org, 'manager'))
    for status in ('pending', 'running', 'completed', 'failed', 'cancelled'):
        job = make_job(org, status=status)
        response = client.post(f'/api/jobs/{job.id}/resume/')
        assert response.status_code == 400
        job.refresh_from_db()
        assert job.status == status


def test_cancel_pending_paused_and_running_jobs():
    org = make_org()
    register_spec()
    client = make_client(make_user(org, 'manager'))
    pending = make_job(org, status='pending')
    paused = make_job(org, status='paused')
    running = make_job(org, status='running')

    pending_resp = client.post(f'/api/jobs/{pending.id}/cancel/')
    assert pending_resp.status_code == 200
    assert pending_resp.json()['status'] == 'cancelled'
    assert pending_resp.json()['cancel_requested'] is True
    assert pending_resp.json()['finished_at'] is not None

    paused_resp = client.post(f'/api/jobs/{paused.id}/cancel/')
    assert paused_resp.status_code == 200
    assert paused_resp.json()['status'] == 'cancelled'
    assert paused_resp.json()['finished_at'] is not None

    running_resp = client.post(f'/api/jobs/{running.id}/cancel/')
    assert running_resp.status_code == 200
    assert running_resp.json()['status'] == 'running'
    assert running_resp.json()['cancel_requested'] is True
    running.refresh_from_db()
    assert running.finished_at is None


def test_sync_mode_controls_are_rejected_with_explicit_message():
    org = make_org()
    register_spec()
    client = make_client(make_user(org, 'manager'))
    jobs = {
        'pause': make_job(org, status='pending', execution_mode='sync'),
        'resume': make_job(org, status='paused', execution_mode='sync'),
        'cancel': make_job(org, status='running', execution_mode='sync'),
    }

    for action, job in jobs.items():
        response = client.post(f'/api/jobs/{job.id}/{action}/')
        assert response.status_code == 400
        assert '同步' in response.json()['detail']
        job.refresh_from_db()
        assert job.status == {'pause': 'pending', 'resume': 'paused', 'cancel': 'running'}[action]
        assert job.pause_requested is False
        assert job.cancel_requested is False
        assert job.finished_at is None

    completed = make_job(org, status='completed', execution_mode='sync')
    detail = client.get(f'/api/jobs/{completed.id}/').json()
    assert detail['allowed_actions'] == ['delete']


def test_control_requires_type_permission():
    org = make_org()
    register_spec()
    job = make_job(org, status='pending')

    annotator_client = make_client(make_user(org, 'annotator'))
    denied = annotator_client.post(f'/api/jobs/{job.id}/pause/')
    assert denied.status_code == 403
    job.refresh_from_db()
    assert job.pause_requested is False

    admin_client = make_client(make_user(org, 'admin'))
    assert admin_client.post(f'/api/jobs/{job.id}/pause/').status_code == 200

    superuser = make_user(org, 'annotator')
    superuser.is_superuser = True
    superuser.save(update_fields=['is_superuser'])
    other_job = make_job(org, status='pending')
    assert make_client(superuser).post(f'/api/jobs/{other_job.id}/pause/').status_code == 200


def test_control_cross_organization_returns_404():
    org = make_org()
    other_org = make_org()
    register_spec()
    job = make_job(other_org, status='pending')
    client = make_client(make_user(org, 'manager'))

    response = client.post(f'/api/jobs/{job.id}/pause/')
    assert response.status_code == 404
    resp_cancel = client.post(f'/api/jobs/{job.id}/cancel/')
    assert resp_cancel.status_code == 404
