import pytest
from django.conf import settings
from rbac.models import Menu, Role, RoleMenu, UserRole
from rbac.tests.helpers import (
    get_role,
    make_client,
    make_member,
    make_member_with_role,
    make_org,
    make_superuser,
)
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


def test_annotator_without_permission_code_gets_403_and_state_unchanged():
    org = make_org()
    annotator_user = make_member_with_role(org, 'annotator')
    client = make_client(annotator_user)
    manager = get_role(org, 'manager')
    other_member = make_member(org)
    counts_before = {
        'roles': Role.objects.count(),
        'menus': Menu.objects.count(),
        'role_menus': RoleMenu.objects.count(),
        'user_roles': UserRole.objects.count(),
    }

    responses = [
        client.get('/api/rbac/roles/'),
        client.post('/api/rbac/roles/', {'name': '新角色', 'code': 'new_role'}, format='json'),
        client.get('/api/rbac/menus/'),
        client.put(f'/api/rbac/roles/{manager.id}/menus/', {'menu_ids': []}, format='json'),
        client.put(
            f'/api/rbac/users/{other_member.id}/role/', {'role_id': manager.id}, format='json'
        ),
    ]
    assert [response.status_code for response in responses] == [403, 403, 403, 403, 403]
    assert {
        'roles': Role.objects.count(),
        'menus': Menu.objects.count(),
        'role_menus': RoleMenu.objects.count(),
        'user_roles': UserRole.objects.count(),
    } == counts_before


def test_anonymous_access_returns_401():
    client = APIClient()
    assert client.get('/api/rbac/roles/').status_code == 401
    assert client.get('/api/rbac/menus/').status_code == 401
    assert client.get('/api/rbac/my/permissions/').status_code == 401


def test_super_role_and_superuser_bypass_permission_codes():
    org = make_org()
    admin_user = make_member_with_role(org, 'admin')
    superuser = make_superuser(org)
    member = make_member(org)
    manager = get_role(org, 'manager')

    for user in (admin_user, superuser):
        client = make_client(user)
        assert client.get('/api/rbac/roles/').status_code == 200
        assert client.get('/api/rbac/menus/').status_code == 200
        assert client.get(f'/api/rbac/users/{member.id}/role/').status_code == 200
        assert client.get(f'/api/rbac/roles/{manager.id}/menus/').status_code == 200


def test_existing_permission_chain_and_projects_endpoint_unchanged():
    assert settings.REST_FRAMEWORK['DEFAULT_PERMISSION_CLASSES'] == [
        'core.api_permissions.HasObjectPermission',
        'rest_framework.permissions.IsAuthenticated',
    ]
    org = make_org()
    member = make_member(org)
    response = make_client(member).get('/api/projects/')
    assert response.status_code == 200
