from core.permissions import ViewClassPermission
from rbac.services import resolve_user_permissions, user_has_super_role
from rest_framework.permissions import BasePermission


class RBACPermission(BasePermission):
    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if user is None or not getattr(user, 'is_authenticated', False):
            return False
        if getattr(user, 'is_superuser', False):
            return True
        required = getattr(view, 'permission_required', None)
        code = self._resolve_required_code(required, request.method)
        if not code:
            return False
        organization = getattr(user, 'active_organization', None)
        if user_has_super_role(user, organization):
            return True
        return code in resolve_user_permissions(user, organization)

    @staticmethod
    def _resolve_required_code(required, method):
        if isinstance(required, str):
            return required
        if isinstance(required, ViewClassPermission):
            lookup = 'GET' if method == 'HEAD' else method.upper()
            return getattr(required, lookup, None) if hasattr(required, lookup) else None
        if isinstance(required, dict):
            lookup = 'GET' if method == 'HEAD' else method.upper()
            return required.get(lookup)
        return None
