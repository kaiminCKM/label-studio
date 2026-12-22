from jobs.constants import Status
from jobs.state_machine import allowed_actions, can_transition, progress_percent

ALL_STATUSES = [
    Status.PENDING.value,
    Status.RUNNING.value,
    Status.PAUSED.value,
    Status.COMPLETED.value,
    Status.FAILED.value,
    Status.CANCELLED.value,
]
LEGAL = {
    ('pending', 'running'),
    ('pending', 'paused'),
    ('pending', 'cancelled'),
    ('running', 'paused'),
    ('running', 'cancelled'),
    ('running', 'completed'),
    ('running', 'failed'),
    ('paused', 'pending'),
    ('paused', 'cancelled'),
    ('failed', 'pending'),
    ('cancelled', 'pending'),
    ('completed', 'pending'),
}


def test_transition_table_legal_and_illegal():
    for source in ALL_STATUSES:
        for target in ALL_STATUSES:
            expected = (source, target) in LEGAL
            assert can_transition(source, target, failed_count=1) is expected
    assert can_transition('unknown', 'running') is False
    assert can_transition('pending', 'unknown') is False


def test_completed_retry_requires_failed_items():
    assert can_transition('completed', 'pending', failed_count=0) is False
    assert can_transition('completed', 'pending', failed_count=2) is True


def test_allowed_actions_for_active_states():
    assert allowed_actions('pending', 'async') == ['pause', 'cancel']
    assert allowed_actions('running', 'async') == ['pause', 'cancel']
    assert allowed_actions('paused', 'async') == ['resume', 'cancel']
    assert allowed_actions('pending', 'sync') == []
    assert allowed_actions('running', 'sync') == []
    assert allowed_actions('paused', 'sync') == []


def test_allowed_actions_for_terminal_states():
    assert allowed_actions('completed', 'async', has_result_url=False, failed_count=0) == ['delete']
    assert allowed_actions('completed', 'async', has_result_url=True, failed_count=0) == [
        'view_result',
        'delete',
    ]
    assert allowed_actions('completed', 'async', has_result_url=True, failed_count=2) == [
        'view_result',
        'retry',
        'delete',
    ]
    assert allowed_actions('completed', 'sync', has_result_url=True, failed_count=2) == [
        'view_result',
        'delete',
    ]
    assert allowed_actions('failed', 'async') == ['retry', 'delete']
    assert allowed_actions('failed', 'sync') == ['delete']
    assert allowed_actions('cancelled', 'async') == ['retry', 'delete']
    assert allowed_actions('cancelled', 'sync') == ['delete']


def test_progress_percent():
    assert progress_percent(0, 0, 'pending') == 0
    assert progress_percent(0, 0, 'completed') == 100
    assert progress_percent(5, 0, 'running') == 0
    assert progress_percent(5, 2, 'running') == 40
    assert progress_percent(3, 2, 'paused') == 66
    assert progress_percent(3, 3, 'running') == 100
    assert progress_percent(3, 4, 'running') == 100
