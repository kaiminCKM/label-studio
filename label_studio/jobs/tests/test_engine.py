import pytest
from jobs import engine
from jobs.constants import ItemStatus, Status
from jobs.models import AsyncJob, AsyncJobItem
from jobs.registry import ItemResult, JobTypeSpec, register_job_type
from jobs.state_machine import progress_percent
from organizations.tests.factories import OrganizationFactory

pytestmark = pytest.mark.django_db


def make_job(key_count, *, batch_size=2, status=Status.PENDING, **overrides):
    org = OrganizationFactory()
    defaults = {
        'organization': org,
        'job_type': 'fake',
        'name': 'fake-job',
        'status': status,
        'execution_mode': 'async',
    }
    defaults.update(overrides)
    job = AsyncJob.objects.create(**defaults)
    AsyncJobItem.objects.bulk_create(
        [AsyncJobItem(job=job, item_key=f'item-{i}') for i in range(key_count)]
    )
    job.total_count = key_count
    job.save(update_fields=['total_count'])
    return job


def register_fake(batch_size=2, handler=None):
    calls = []

    def process_batch(job, items):
        keys = [item.item_key for item in items]
        calls.append(keys)
        if handler is not None:
            return handler(job, items)
        return [ItemResult(item_key=item.item_key, succeeded=True) for item in items]

    register_job_type(
        JobTypeSpec(
            code='fake',
            control_permission='fake.run',
            batch_size=batch_size,
            process_batch=process_batch,
        )
    )
    return calls


def test_batches_respect_batch_size_and_progress_counts():
    calls = register_fake(batch_size=2)
    job = make_job(5)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert [len(call) for call in calls] == [2, 2, 1]
    assert calls == [['item-0', 'item-1'], ['item-2', 'item-3'], ['item-4']]
    assert job.status == Status.COMPLETED
    assert job.total_count == 5
    assert job.succeeded_count == 5
    assert job.failed_count == 0
    assert job.processed_count == 5
    assert job.finished_at is not None
    assert progress_percent(job.total_count, job.processed_count, job.status) == 100
    assert all(item.status == ItemStatus.SUCCEEDED for item in job.items.all())
    assert all(item.attempts == 1 for item in job.items.all())


def test_pause_takes_effect_at_batch_boundary_and_resume_skips_completed():
    state = {'paused': False}

    def pause_on_first_batch(job, items):
        if not state['paused']:
            AsyncJob.objects.filter(pk=job.pk).update(pause_requested=True)
            state['paused'] = True
        return [ItemResult(item_key=item.item_key, succeeded=True) for item in items]

    calls = register_fake(batch_size=2, handler=pause_on_first_batch)
    job = make_job(5)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.PAUSED
    assert job.pause_requested is True
    assert len(calls) == 1
    assert job.processed_count == 2
    assert job.succeeded_count == 2
    assert list(job.items.filter(status=ItemStatus.SUCCEEDED).values_list('item_key', flat=True)) == [
        'item-0',
        'item-1',
    ]

    AsyncJob.objects.filter(pk=job.pk).update(status=Status.PENDING, pause_requested=False)
    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.COMPLETED
    assert len(calls) == 3
    assert calls[1] == ['item-2', 'item-3']
    assert calls[2] == ['item-4']
    assert all('item-0' not in call and 'item-1' not in call for call in calls[1:])
    item0 = job.items.get(item_key='item-0')
    assert item0.attempts == 1
    assert all(item.status == ItemStatus.SUCCEEDED for item in job.items.all())


def test_pending_job_with_pause_flag_goes_straight_to_paused():
    calls = register_fake(batch_size=2)
    job = make_job(3, pause_requested=True)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.PAUSED
    assert calls == []
    assert job.processed_count == 0
    assert all(item.status == ItemStatus.PENDING for item in job.items.all())


def test_cancel_takes_effect_at_batch_boundary_and_keeps_partial_results():
    def cancel_on_first_batch(job, items):
        AsyncJob.objects.filter(pk=job.pk).update(cancel_requested=True)
        return [ItemResult(item_key=item.item_key, succeeded=True) for item in items]

    calls = register_fake(batch_size=2, handler=cancel_on_first_batch)
    job = make_job(5)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.CANCELLED
    assert job.cancel_requested is True
    assert len(calls) == 1
    assert job.processed_count == 2
    assert job.succeeded_count == 2
    assert job.finished_at is not None
    assert job.items.filter(status=ItemStatus.SUCCEEDED).count() == 2
    assert job.items.filter(status=ItemStatus.PENDING).count() == 3


def test_partial_failure_completes_with_failed_count_and_records_error():
    def fail_one(job, items):
        return [
            ItemResult(item_key=item.item_key, succeeded=item.item_key != 'item-1', error='boom')
            for item in items
        ]

    calls = register_fake(batch_size=2, handler=fail_one)
    job = make_job(5)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.COMPLETED
    assert len(calls) == 3
    assert job.succeeded_count == 4
    assert job.failed_count == 1
    assert job.processed_count == 5
    failed_item = job.items.get(item_key='item-1')
    assert failed_item.status == ItemStatus.FAILED
    assert failed_item.attempts == 1
    assert failed_item.last_error == 'boom'


def test_all_items_failed_marks_job_failed():
    def fail_all(job, items):
        return [ItemResult(item_key=item.item_key, succeeded=False, error='nope') for item in items]

    register_fake(batch_size=2, handler=fail_all)
    job = make_job(3)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert job.succeeded_count == 0
    assert job.failed_count == 3
    assert job.processed_count == 3
    assert job.error
    assert job.finished_at is not None


def test_exception_aborts_job_and_keeps_completed_items():
    state = {'calls': 0}

    def raise_on_second_batch(job, items):
        state['calls'] += 1
        if state['calls'] == 2:
            raise RuntimeError('model service down')
        return [ItemResult(item_key=item.item_key, succeeded=True) for item in items]

    register_fake(batch_size=2, handler=raise_on_second_batch)
    job = make_job(4)

    engine.run_job(job.id)

    job.refresh_from_db()
    assert job.status == Status.FAILED
    assert 'model service down' in job.error
    assert job.finished_at is not None
    assert job.succeeded_count == 2
    assert job.failed_count == 0
    assert job.processed_count == 2
    assert job.items.filter(status=ItemStatus.SUCCEEDED).count() == 2
    assert job.items.filter(status=ItemStatus.PENDING).count() == 2
    assert job.items.filter(status=ItemStatus.PENDING, attempts=0).count() == 2


def test_concurrent_claim_only_one_succeeds():
    register_fake(batch_size=2)
    job = make_job(2)

    assert engine.claim_job(job.id) is True
    assert engine.claim_job(job.id) is False

    job.refresh_from_db()
    assert job.status == Status.RUNNING
    assert job.started_at is not None
