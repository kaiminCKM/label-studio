"""Job type registry and protocol definitions."""

from dataclasses import dataclass
from typing import Any, Callable, Mapping, Sequence

from jobs.constants import DEFAULT_BATCH_SIZE


@dataclass(frozen=True)
class ItemResult:
    item_key: str
    succeeded: bool
    error: str = ''


@dataclass(frozen=True)
class JobTypeSpec:
    code: str
    control_permission: str
    process_batch: Callable[[Any, Sequence[Any]], Sequence[ItemResult]]
    label: str = ''
    batch_size: int = DEFAULT_BATCH_SIZE
    validate_payload: Callable[[Mapping[str, Any], Mapping[str, Any]], None] | None = None
    prepare: Callable[[Any], None] | None = None
    result_url: Callable[[Any], str | None] | None = None
    on_delete: Callable[[Any], None] | None = None


_REGISTRY: dict[str, JobTypeSpec] = {}


def register_job_type(spec: JobTypeSpec) -> JobTypeSpec:
    if not spec.code:
        raise ValueError('job type code must not be empty')
    if not spec.control_permission:
        raise ValueError(f'job type {spec.code} must declare control_permission')
    if not isinstance(spec.batch_size, int) or spec.batch_size < 1:
        raise ValueError(f'job type {spec.code} batch_size must be a positive integer')
    if not callable(spec.process_batch):
        raise ValueError(f'job type {spec.code} must provide process_batch')
    if spec.code in _REGISTRY:
        raise ValueError(f'job type {spec.code} is already registered')
    _REGISTRY[spec.code] = spec
    return spec


def get_job_type(code: str) -> JobTypeSpec | None:
    return _REGISTRY.get(code)


def _reset_registry() -> None:
    _REGISTRY.clear()
