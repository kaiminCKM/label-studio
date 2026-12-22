"""Pure task state machine, allowed actions and progress calculations."""

from jobs.constants import (
    ACTION_CANCEL,
    ACTION_DELETE,
    ACTION_PAUSE,
    ACTION_RESUME,
    ACTION_RETRY,
    ACTION_VIEW_RESULT,
    ExecutionMode,
    Status,
)

ALLOWED_TRANSITIONS = {
    Status.PENDING.value: frozenset({Status.RUNNING.value, Status.PAUSED.value, Status.CANCELLED.value}),
    Status.RUNNING.value: frozenset(
        {Status.PAUSED.value, Status.CANCELLED.value, Status.COMPLETED.value, Status.FAILED.value}
    ),
    Status.PAUSED.value: frozenset({Status.PENDING.value, Status.CANCELLED.value}),
    Status.FAILED.value: frozenset({Status.PENDING.value}),
    Status.CANCELLED.value: frozenset({Status.PENDING.value}),
    Status.COMPLETED.value: frozenset({Status.PENDING.value}),
}


def can_transition(from_status, to_status, *, failed_count=0):
    if to_status not in ALLOWED_TRANSITIONS.get(from_status, frozenset()):
        return False
    if from_status == Status.COMPLETED.value and to_status == Status.PENDING.value:
        return failed_count > 0
    return True


def allowed_actions(status, execution_mode, *, has_result_url=False, failed_count=0):
    async_mode = execution_mode == ExecutionMode.ASYNC.value
    actions = []
    if status in (Status.PENDING.value, Status.RUNNING.value):
        if async_mode:
            actions = [ACTION_PAUSE, ACTION_CANCEL]
    elif status == Status.PAUSED.value:
        if async_mode:
            actions = [ACTION_RESUME, ACTION_CANCEL]
    elif status == Status.COMPLETED.value:
        if has_result_url:
            actions.append(ACTION_VIEW_RESULT)
        if async_mode and failed_count > 0:
            actions.append(ACTION_RETRY)
        actions.append(ACTION_DELETE)
    elif status in (Status.FAILED.value, Status.CANCELLED.value):
        if async_mode:
            actions.append(ACTION_RETRY)
        actions.append(ACTION_DELETE)
    return actions


def progress_percent(total_count, processed_count, status):
    if total_count <= 0:
        return 100 if status == Status.COMPLETED.value else 0
    if processed_count <= 0:
        return 0
    return min(100, (processed_count * 100) // total_count)
