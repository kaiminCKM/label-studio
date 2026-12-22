import pytest
from jobs.registry import ItemResult, JobTypeSpec, _reset_registry, get_job_type, register_job_type


@pytest.fixture(autouse=True)
def clean_registry():
    _reset_registry()
    yield
    _reset_registry()


def _spec(code='demo', permission='demo.run'):
    return JobTypeSpec(code=code, control_permission=permission, process_batch=lambda job, items: [])


def test_register_and_lookup():
    spec = register_job_type(_spec())
    assert get_job_type('demo') is spec
    assert get_job_type('missing') is None


def test_duplicate_registration_fails_and_keeps_original():
    original = register_job_type(_spec())
    with pytest.raises(ValueError):
        register_job_type(_spec(permission='other.run'))
    assert get_job_type('demo') is original
    assert get_job_type('demo').control_permission == 'demo.run'


def test_invalid_specs_rejected():
    with pytest.raises(ValueError):
        register_job_type(_spec(code=''))
    with pytest.raises(ValueError):
        register_job_type(_spec(code='x', permission=''))
    with pytest.raises(ValueError):
        register_job_type(
            JobTypeSpec(code='x', control_permission='x.run', process_batch=lambda j, i: [], batch_size=0)
        )
    assert get_job_type('x') is None


def test_item_result_defaults():
    result = ItemResult(item_key='a', succeeded=True)
    assert result.error == ''
