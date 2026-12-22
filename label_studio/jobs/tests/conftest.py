import pytest
from jobs.registry import _reset_registry


@pytest.fixture(autouse=True)
def isolate_job_registry():
    _reset_registry()
    yield
    _reset_registry()
