from types import SimpleNamespace

import pytest
from core.permissions import ViewClassPermission
from django.contrib.auth.models import AnonymousUser
from rbac.constants import DEFAULT_ROLE_PERMISSION_CODES
from rbac.models import Menu
from rbac.permissions import RBACPermission
from rbac.services import resolve_user_menu_tree, resolve_user_permissions
from rbac.tests.helpers import (
    assign_role,
    get_role,
    make_member,
    make_member_with_role,
    make_org,
    make_superuser,
)

pytestmark = pytest.mark.django_db


def _flatten(tree):
    nodes = []
    for node in tree:
        nodes.append(node)
        nodes.extend(_flatten(node['children']))
    return nodes


def test_permission_resolution_by_role_and_unassigned():
    org = make_org()
    manager_user = make_member_with_role(org, 'manager')
    annotator_user = make_member_with_role(org, 'annotator')
    unassigned_user = make_member(org)

    assert resolve_user_permissions(manager_user, org) == set(DEFAULT_ROLE_PERMISSION_CODES['manager'])
    assert resolve_user_permissions(annotator_user, org) == set(DEFAULT_ROLE_PERMISSION_CODES['annotator'])
    assert resolve_user_permissions(unassigned_user, org) == set()
    assert resolve_user_menu_tree(unassigned_user, org) == []

    tree = resolve_user_menu_tree(manager_user, org)
    assert [node['name'] for node in tree] == ['首页', '数据接入']
    data_node = next(node for node in tree if node['name'] == '数据接入')
    assert [child['name'] for child in data_node['children']] == ['项目']
    project_node = data_node['children'][0]
    assert project_node['children'] == []


def test_disabled_role_returns_empty():
    org = make_org()
    user = make_member_with_role(org, 'manager')
    role = get_role(org, 'manager')
    role.status = 'disabled'
    role.save(update_fields=['status'])

    assert resolve_user_permissions(user, org) == set()
    assert resolve_user_menu_tree(user, org) == []

    role.status = 'enabled'
    role.save(update_fields=['status'])
    assert 'projects.view' in resolve_user_permissions(user, org)
    assert resolve_user_menu_tree(user, org)


def test_disabled_menu_hides_self_and_descendants():
    org = make_org()
    user = make_member_with_role(org, 'manager')
    project = Menu.objects.get(permission_code='projects.view')
    project.status = 'disabled'
    project.save(update_fields=['status'])

    permissions = resolve_user_permissions(user, org)
    assert permissions == {'dashboard.view'}
    tree = resolve_user_menu_tree(user, org)
    assert '项目' not in {node['name'] for node in _flatten(tree)}

    project.status = 'enabled'
    project.save(update_fields=['status'])
    assert 'projects.view' in resolve_user_permissions(user, org)

    data_dir = Menu.objects.get(name='数据接入', menu_type='directory')
    data_dir.status = 'disabled'
    data_dir.save(update_fields=['status'])
    assert resolve_user_permissions(user, org) == {'dashboard.view'}
    assert [node['name'] for node in resolve_user_menu_tree(user, org)] == ['首页']

    data_dir.status = 'enabled'
    data_dir.save(update_fields=['status'])
    assert 'projects.view' in resolve_user_permissions(user, org)


def test_super_role_and_superuser_get_all_enabled_permissions():
    org = make_org()
    admin_user = make_member_with_role(org, 'admin')
    superuser = make_superuser(org)
    all_codes = set(Menu.objects.exclude(permission_code__isnull=True).values_list('permission_code', flat=True))
    assert len(all_codes) == 34

    for user in (admin_user, superuser):
        assert resolve_user_permissions(user, org) == all_codes
        tree = resolve_user_menu_tree(user, org)
        assert [node['name'] for node in tree] == ['首页', '数据接入', '模型管理', '数据集交付', '系统管理']
        nodes = _flatten(tree)
        assert len(nodes) == 11
        assert all(node['menu_type'] != 'button' for node in nodes)


def test_rbac_permission_requires_declared_code_and_handles_super():
    org = make_org()
    manager_user = make_member_with_role(org, 'manager')
    admin_user = make_member_with_role(org, 'admin')
    admin_role = get_role(org, 'admin')
    request = SimpleNamespace(user=manager_user, method='GET')

    assert RBACPermission().has_permission(request, SimpleNamespace()) is False
    assert (
        RBACPermission().has_permission(
            request, SimpleNamespace(permission_required=ViewClassPermission(GET=None))
        )
        is False
    )
    assert (
        RBACPermission().has_permission(
            request, SimpleNamespace(permission_required=ViewClassPermission(GET='roles.view'))
        )
        is False
    )
    assert (
        RBACPermission().has_permission(
            request, SimpleNamespace(permission_required=ViewClassPermission(GET='dashboard.view'))
        )
        is True
    )

    admin_request = SimpleNamespace(user=admin_user, method='GET')
    assert (
        RBACPermission().has_permission(
            admin_request, SimpleNamespace(permission_required=ViewClassPermission(GET='roles.view'))
        )
        is True
    )
    assert admin_role.is_super is True

    superuser = make_superuser(org)
    super_request = SimpleNamespace(user=superuser, method='GET')
    assert RBACPermission().has_permission(super_request, SimpleNamespace()) is True
    assert RBACPermission().has_permission(SimpleNamespace(user=AnonymousUser()), SimpleNamespace()) is False


def test_scoped_role_does_not_apply_to_other_organization():
    org = make_org()
    other_org = make_org()
    user = make_member_with_role(org, 'manager')
    assign_role(user, org, 'manager')
    assert resolve_user_permissions(user, other_org) == set()
