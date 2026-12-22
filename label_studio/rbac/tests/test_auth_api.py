import pytest
from rbac.models import Menu, Role, RoleMenu, UserRole
from rbac.tests.helpers import (
    get_role,
    make_client,
    make_member,
    make_member_with_role,
    make_org,
    make_superuser,
    menu_by_code,
)

pytestmark = pytest.mark.django_db


def _flatten(nodes):
    result = []
    for node in nodes:
        result.append(node)
        result.extend(_flatten(node['children']))
    return result


def _assert_no_buttons(nodes):
    assert all(node['menu_type'] != 'button' for node in _flatten(nodes))


def test_initial_role_menu_assignments():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    manager = get_role(org, 'manager')
    annotator = get_role(org, 'annotator')
    home = menu_by_code('dashboard.view')
    data_dir = Menu.objects.get(name='数据接入', menu_type='directory')
    project = menu_by_code('projects.view')
    project_buttons = set(
        Menu.objects.filter(parent=project, menu_type='button').values_list('id', flat=True)
    )
    assert len(project_buttons) == 13

    manager_response = client.get(f'/api/rbac/roles/{manager.id}/menus/')
    assert manager_response.status_code == 200
    manager_data = manager_response.json()
    assert manager_data['role_id'] == manager.id
    assert manager_data['menu_ids'] == sorted(manager_data['menu_ids'])
    expected_manager = {home.id, data_dir.id, project.id} | project_buttons
    assert set(manager_data['menu_ids']) == expected_manager
    excluded_ids = {
        menu_by_code(code).id
        for code in ('models.view', 'deliveries.view', 'users.view', 'roles.view', 'menus.view')
    }
    assert excluded_ids.isdisjoint(manager_data['menu_ids'])

    annotator_response = client.get(f'/api/rbac/roles/{annotator.id}/menus/')
    assert annotator_response.status_code == 200
    annotator_ids = set(annotator_response.json()['menu_ids'])
    expected_annotator = {home.id, data_dir.id, project.id} | {
        menu_by_code(code).id
        for code in (
            'tasks.view',
            'annotations.view',
            'annotations.create',
            'annotations.change',
            'annotations.delete',
        )
    }
    assert annotator_ids == expected_annotator
    assert menu_by_code('projects.create').id not in annotator_ids


def test_replace_role_menus_validates_menu_ids_and_rolls_back():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    annotator = get_role(org, 'annotator')
    home = menu_by_code('dashboard.view')
    project = menu_by_code('projects.view')
    url = f'/api/rbac/roles/{annotator.id}/menus/'

    response = client.put(url, {'menu_ids': [home.id, project.id]}, format='json')
    assert response.status_code == 200
    expected = sorted([home.id, project.id])
    assert response.json() == {'role_id': annotator.id, 'menu_ids': expected}
    assert client.get(url).json()['menu_ids'] == expected

    invalid_response = client.put(url, {'menu_ids': [home.id, 999999]}, format='json')
    assert invalid_response.status_code == 400
    assert client.get(url).json()['menu_ids'] == expected


def test_role_menu_change_takes_effect_on_next_request():
    org = make_org()
    admin_client = make_client(make_member_with_role(org, 'admin'))
    member = make_member_with_role(org, 'annotator')
    member_client = make_client(member)
    annotator = get_role(org, 'annotator')

    initial = member_client.get('/api/rbac/my/permissions/')
    assert initial.status_code == 200
    initial_permissions = set(initial.json()['permissions'])
    assert 'tasks.view' in initial_permissions
    assert 'roles.view' not in initial_permissions

    home = menu_by_code('dashboard.view')
    role_management = menu_by_code('roles.view')
    response = admin_client.put(
        f'/api/rbac/roles/{annotator.id}/menus/',
        {'menu_ids': [home.id, role_management.id]},
        format='json',
    )
    assert response.status_code == 200

    updated = member_client.get('/api/rbac/my/permissions/')
    assert updated.status_code == 200
    assert set(updated.json()['permissions']) == {'dashboard.view', 'roles.view'}


def test_super_role_menu_assignment_is_read_only():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    admin_role = get_role(org, 'admin')
    url = f'/api/rbac/roles/{admin_role.id}/menus/'
    all_menu_ids = sorted(Menu.objects.values_list('id', flat=True))

    response = client.get(url)
    assert response.status_code == 200
    assert response.json()['menu_ids'] == all_menu_ids

    response = client.put(url, {'menu_ids': [menu_by_code('dashboard.view').id]}, format='json')
    assert response.status_code == 400
    assert client.get(url).json()['menu_ids'] == all_menu_ids


def test_assign_and_clear_user_role():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    member = make_member(org)
    role = Role.objects.create(organization=org, name='项目查看', code='viewer')
    RoleMenu.objects.create(role=role, menu=menu_by_code('projects.view'))
    url = f'/api/rbac/users/{member.id}/role/'

    response = client.put(url, {'role_id': role.id}, format='json')
    assert response.status_code == 200
    assert response.json() == {'user_id': member.id, 'role_id': role.id}
    get_response = client.get(url)
    assert get_response.status_code == 200
    assert get_response.json()['role_id'] == role.id

    member_response = make_client(member).get('/api/rbac/my/permissions/')
    assert 'projects.view' in member_response.json()['permissions']

    clear_response = client.put(url, {'role_id': None}, format='json')
    assert clear_response.status_code == 200
    assert clear_response.json()['role_id'] is None
    assert client.get(url).json()['role_id'] is None
    assert make_client(member).get('/api/rbac/my/permissions/').json() == {
        'permissions': [],
        'menus': [],
    }


def test_cannot_assign_role_to_non_member_or_use_foreign_role():
    org = make_org()
    other_org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    foreign_member = make_member(other_org)
    org_role = get_role(org, 'manager')
    foreign_role = get_role(other_org, 'manager')

    assert client.put(
        f'/api/rbac/users/{foreign_member.id}/role/', {'role_id': org_role.id}, format='json'
    ).status_code == 404
    assert client.get(f'/api/rbac/users/{foreign_member.id}/role/').status_code == 404

    member = make_member(org)
    response = client.put(
        f'/api/rbac/users/{member.id}/role/', {'role_id': foreign_role.id}, format='json'
    )
    assert response.status_code == 400
    assert not UserRole.objects.filter(user=member, organization=org).exists()


def test_reassigning_role_replaces_permissions():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    member = make_member(org)
    q1 = Role.objects.create(organization=org, name='模型角色', code='model_role')
    RoleMenu.objects.create(role=q1, menu=menu_by_code('models.view'))
    q2 = Role.objects.create(organization=org, name='项目角色', code='project_role')
    RoleMenu.objects.create(role=q2, menu=menu_by_code('projects.view'))
    url = f'/api/rbac/users/{member.id}/role/'

    assert client.put(url, {'role_id': q1.id}, format='json').status_code == 200
    assert client.put(url, {'role_id': q2.id}, format='json').json()['role_id'] == q2.id

    permissions = set(make_client(member).get('/api/rbac/my/permissions/').json()['permissions'])
    assert 'projects.view' in permissions
    assert 'models.view' not in permissions


def test_my_permissions_return_different_results_by_role():
    org = make_org()
    manager_user = make_member_with_role(org, 'manager')
    annotator_user = make_member_with_role(org, 'annotator')

    manager_response = make_client(manager_user).get('/api/rbac/my/permissions/')
    annotator_response = make_client(annotator_user).get('/api/rbac/my/permissions/')
    assert manager_response.status_code == 200
    assert annotator_response.status_code == 200
    manager_data = manager_response.json()
    annotator_data = annotator_response.json()
    manager_permissions = set(manager_data['permissions'])
    annotator_permissions = set(annotator_data['permissions'])
    assert manager_permissions != annotator_permissions
    assert {'projects.create', 'storages.manage'} <= manager_permissions
    assert 'annotations.create' in annotator_permissions
    assert 'projects.create' not in annotator_permissions

    _assert_no_buttons(manager_data['menus'])
    data_node = next(
        node
        for node in manager_data['menus']
        if node['menu_type'] == 'directory' and node['name'] == '数据接入'
    )
    assert any(child['name'] == '项目' for child in data_node['children'])


def test_unassigned_user_gets_empty_permissions():
    org = make_org()
    member = make_member(org)
    response = make_client(member).get('/api/rbac/my/permissions/')
    assert response.status_code == 200
    assert response.json() == {'permissions': [], 'menus': []}


def test_super_role_and_superuser_return_all_enabled_permissions():
    org = make_org()
    admin_user = make_member_with_role(org, 'admin')
    superuser = make_superuser(org)
    expected_codes = sorted(
        set(Menu.objects.exclude(permission_code__isnull=True).values_list('permission_code', flat=True))
    )
    assert len(expected_codes) == 34

    for user in (admin_user, superuser):
        response = make_client(user).get('/api/rbac/my/permissions/')
        assert response.status_code == 200
        data = response.json()
        assert data['permissions'] == expected_codes
        assert [node['name'] for node in data['menus']] == [
            '首页',
            '数据接入',
            '模型管理',
            '数据集交付',
            '系统管理',
        ]
        _assert_no_buttons(data['menus'])


def test_disabled_project_menu_removes_self_and_descendant_permissions():
    org = make_org()
    admin_client = make_client(make_member_with_role(org, 'admin'))
    manager_user = make_member_with_role(org, 'manager')
    manager_client = make_client(manager_user)
    project = menu_by_code('projects.view')
    url = f'/api/rbac/menus/{project.id}/'

    assert admin_client.patch(url, {'status': 'disabled'}, format='json').status_code == 200
    data = manager_client.get('/api/rbac/my/permissions/').json()
    permissions = set(data['permissions'])
    assert '项目' not in {node['name'] for node in _flatten(data['menus'])}
    for code in (
        'projects.view',
        'projects.create',
        'tasks.view',
        'annotations.view',
        'prelabel.run',
        'storages.manage',
    ):
        assert code not in permissions
    assert 'dashboard.view' in permissions

    assert admin_client.patch(url, {'status': 'enabled'}, format='json').status_code == 200
    data = manager_client.get('/api/rbac/my/permissions/').json()
    assert '项目' in {node['name'] for node in _flatten(data['menus'])}
    assert 'projects.view' in set(data['permissions'])
