"""Control permission checks for async jobs."""

from jobs.registry import get_job_type
from rbac.services import resolve_user_permissions, user_has_super_role


def user_has_control_permission(user, job):
    if getattr(user, 'is_superuser', False):
        return True
    organization = job.organization
    if user_has_super_role(user, organization):
        return True
    spec = get_job_type(job.job_type)
    if spec is None:
        return False
    return spec.control_permission in resolve_user_permissions(user, organization)
