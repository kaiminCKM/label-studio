from importlib import import_module

import pytest
from django.apps import apps
from organizations.models import Organization
from rbac.constants import DEFAULT_ROLE_PERMISSION_CODES
from rbac.models import Menu, Role, RoleMenu
from rbac.services import ensure_builtin_roles
from rbac.tests.helpers import get_role, make_org
from users.tests.factories import UserFactory

pytestmark = pytest.mark.django_db

EXPECTED_MENU_COUNT = 38
EXPECTED_PERMISSION_CODE_COUNT = 34
INITIAL_CODES = {
    'dashboard.view',
    'projects.create',
    'prelabel.run',
    'storages.manage',
    'models.view',
    'models.manage',
    'deliveries.view',
    'deliveries.create',
    'deliveries.download',
    'users.view',
    'users.assign_role',
    'roles.assign_permissions',
    'menus.view',
}


def _seed_migration():
    return import_module('rbac.migrations.0002_seed_initial_data')


def test_seed_creates_menus_builtin_roles_and_default_grants():
    org = make_org()
    seed = _seed_migration()
    seed.seed_initial_data(apps, None)

    menus = list(Menu.objects.all())
    assert len(menus) == EXPECTED_MENU_COUNT
    assert all(menu.status == 'enabled' for menu in menus)
    codes = [menu.permission_code for menu in menus if menu.permission_code]
    assert len(codes) == EXPECTED_PERMISSION_CODE_COUNT
    assert len(codes) == len(set(codes))
    assert INITIAL_CODES <= set(codes)

    roles = Role.objects.filter(organization=org)
    assert roles.count() == 3
    assert set(roles.values_list('code', flat=True)) == {'admin', 'manager', 'annotator'}
    assert all(roles.values_list('is_builtin', flat=True))
    assert list(roles.filter(is_super=True).values_list('code', flat=True)) == ['admin']

    manager = get_role(org, 'manager')
    annotator = get_role(org, 'annotator')
    admin = get_role(org, 'admin')
    manager_codes = set(
        RoleMenu.objects.filter(role=manager).exclude(menu__permission_code__isnull=True).values_list(
            'menu__permission_code', flat=True
        )
    )
    annotator_codes = set(
        RoleMenu.objects.filter(role=annotator).exclude(menu__permission_code__isnull=True).values_list(
            'menu__permission_code', flat=True
        )
    )
    assert manager_codes == set(DEFAULT_ROLE_PERMISSION_CODES['manager'])
    assert annotator_codes == set(DEFAULT_ROLE_PERMISSION_CODES['annotator'])
    assert RoleMenu.objects.filter(role=manager).count() == 16
    assert RoleMenu.objects.filter(role=annotator).count() == 8
    assert RoleMenu.objects.filter(role=admin).count() == 0

    seed.seed_initial_data(apps, None)
    assert Menu.objects.count() == EXPECTED_MENU_COUNT
    assert Role.objects.filter(organization=org).count() == 3
    assert RoleMenu.objects.filter(role=manager).count() == 16
    assert RoleMenu.objects.filter(role=annotator).count() == 8


def test_new_organization_gets_builtin_roles_and_ensure_is_idempotent():
    creator = UserFactory()
    org = Organization.objects.create(title='新组织', created_by=creator)

    roles = Role.objects.filter(organization=org)
    assert set(roles.values_list('code', flat=True)) == {'admin', 'manager', 'annotator'}
    ensure_builtin_roles(org)
    assert Role.objects.filter(organization=org).count() == 3
    manager = get_role(org, 'manager')
    annotator = get_role(org, 'annotator')
    assert RoleMenu.objects.filter(role=manager).count() == 16
    assert RoleMenu.objects.filter(role=annotator).count() == 8


def test_reverse_seed_preserves_custom_records_and_reseed_restores():
    org = make_org()
    seed = _seed_migration()
    seed.seed_initial_data(apps, None)
    project = Menu.objects.get(permission_code='projects.view')
    custom_menu = Menu.objects.create(
        name='自定义菜单',
        menu_type='menu',
        parent=project,
        route='/custom',
        permission_code='custom.view',
    )
    custom_role = Role.objects.create(organization=org, name='自定义角色', code='custom_role')
    RoleMenu.objects.create(role=custom_role, menu=project)

    seed.unseed_initial_data(apps, None)
    assert not Menu.objects.filter(permission_code='dashboard.view').exists()
    assert not Role.objects.filter(code__in=['admin', 'manager', 'annotator']).exists()
    custom_menu.refresh_from_db()
    assert custom_menu.parent_id is None
    assert Role.objects.filter(pk=custom_role.pk).exists()

    seed.seed_initial_data(apps, None)
    assert Menu.objects.filter(permission_code='dashboard.view').count() == 1
    assert set(Role.objects.filter(organization=org).values_list('code', flat=True)) == {
        'admin',
        'manager',
        'annotator',
        'custom_role',
    }
    assert Menu.objects.filter(pk=custom_menu.pk).exists()
    assert Menu.objects.count() == EXPECTED_MENU_COUNT + 1
