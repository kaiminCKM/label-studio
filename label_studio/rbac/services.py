"""RBAC 权限解析与内置角色服务。"""

from collections import defaultdict

from rbac.constants import (
    BUILTIN_ROLE_CODES,
    BUILTIN_ROLE_SPECS,
    DEFAULT_ROLE_DIRECTORY_NAMES,
    DEFAULT_ROLE_PERMISSION_CODES,
    MenuType,
    RoleStatus,
)
from rbac.models import Menu, Role, RoleMenu, UserRole


def _get_enabled_role(user, organization):
    if organization is None:
        return None
    user_role = (
        UserRole.objects.select_related('role')
        .filter(user=user, organization=organization, role__status=RoleStatus.ENABLED)
        .first()
    )
    return user_role.role if user_role else None


def user_has_super_role(user, organization):
    role = _get_enabled_role(user, organization)
    return bool(role and role.is_super)


def _resolve_effective_menu_ids(menus, requested_ids):
    menus_by_id = {menu.id: menu for menu in menus}
    enabled_cache = {}

    def path_enabled(menu_id):
        if menu_id in enabled_cache:
            return enabled_cache[menu_id]
        path = []
        seen = set()
        current_id = menu_id
        ok = True
        while current_id is not None:
            if current_id in enabled_cache:
                ok = enabled_cache[current_id]
                break
            if current_id in seen:
                ok = False
                break
            seen.add(current_id)
            path.append(current_id)
            menu = menus_by_id.get(current_id)
            if menu is None or menu.status != RoleStatus.ENABLED:
                ok = False
                break
            current_id = menu.parent_id
        for node_id in path:
            enabled_cache[node_id] = ok
        return ok

    effective = set()
    for menu_id in requested_ids:
        if not path_enabled(menu_id):
            continue
        node_id = menu_id
        while node_id is not None:
            menu = menus_by_id.get(node_id)
            if menu is None:
                break
            effective.add(node_id)
            node_id = menu.parent_id
    return effective


def _all_enabled_menu_ids(menus):
    return _resolve_effective_menu_ids(menus, {menu.id for menu in menus})


def _permission_codes(menus, effective_ids):
    return {
        menu.permission_code
        for menu in menus
        if menu.id in effective_ids and menu.permission_code
    }


def _user_effective_menu_ids(user, organization, menus):
    if getattr(user, 'is_superuser', False):
        return _all_enabled_menu_ids(menus)
    role = _get_enabled_role(user, organization)
    if role is None:
        return set()
    if role.is_super:
        return _all_enabled_menu_ids(menus)
    granted_ids = set(RoleMenu.objects.filter(role=role).values_list('menu_id', flat=True))
    return _resolve_effective_menu_ids(menus, granted_ids)


def resolve_user_permissions(user, organization):
    if not getattr(user, 'is_authenticated', False):
        return set()
    menus = list(Menu.objects.all())
    effective_ids = _user_effective_menu_ids(user, organization, menus)
    return _permission_codes(menus, effective_ids)


def resolve_user_menu_tree(user, organization):
    if not getattr(user, 'is_authenticated', False):
        return []
    menus = list(Menu.objects.all())
    effective_ids = _user_effective_menu_ids(user, organization, menus)
    return _build_menu_tree(menus, effective_ids)


def _build_menu_tree(menus, effective_ids):
    nav_nodes = [
        menu
        for menu in menus
        if menu.id in effective_ids and menu.menu_type in (MenuType.DIRECTORY, MenuType.MENU)
    ]
    nav_by_id = {menu.id: menu for menu in nav_nodes}
    children = defaultdict(list)
    roots = []
    for menu in sorted(nav_nodes, key=lambda item: (item.sort_order, item.id)):
        parent = nav_by_id.get(menu.parent_id)
        if parent is None:
            roots.append(menu)
        else:
            children[parent.id].append(menu)

    def serialize(menu):
        return {
            'id': menu.id,
            'name': menu.name,
            'menu_type': menu.menu_type,
            'icon': menu.icon,
            'route': menu.route,
            'permission_code': menu.permission_code,
            'sort_order': menu.sort_order,
            'children': [serialize(child) for child in children[menu.id]],
        }

    return [serialize(menu) for menu in roots]


def _default_menus_for_role(role_code):
    codes = DEFAULT_ROLE_PERMISSION_CODES.get(role_code, ())
    directory_names = DEFAULT_ROLE_DIRECTORY_NAMES.get(role_code, ())
    menus = list(Menu.objects.filter(permission_code__in=codes))
    if directory_names:
        menus.extend(Menu.objects.filter(menu_type=MenuType.DIRECTORY, name__in=directory_names))
    return menus


def ensure_builtin_roles(organization):
    roles = {}
    for code in BUILTIN_ROLE_CODES:
        name, description, is_super = BUILTIN_ROLE_SPECS[code]
        role, _ = Role.objects.get_or_create(
            organization=organization,
            code=code,
            defaults={
                'name': name,
                'description': description,
                'is_builtin': True,
                'is_super': is_super,
                'status': RoleStatus.ENABLED,
            },
        )
        roles[code] = role
    for code in DEFAULT_ROLE_PERMISSION_CODES:
        role = roles.get(code)
        if role is None:
            continue
        for menu in _default_menus_for_role(code):
            RoleMenu.objects.get_or_create(role=role, menu=menu)
    return roles
