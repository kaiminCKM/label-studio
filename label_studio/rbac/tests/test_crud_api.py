import pytest
from rbac.models import Menu, Role, RoleMenu
from rbac.tests.helpers import (
    get_role,
    make_client,
    make_member,
    make_member_with_role,
    make_org,
    menu_by_code,
)

pytestmark = pytest.mark.django_db


def test_role_list_is_org_scoped_and_exposes_user_count_and_filters():
    org = make_org()
    other_org = make_org()
    admin_user = make_member_with_role(org, 'admin')
    Role.objects.create(organization=org, name='停用角色', code='disabled_role', status='disabled')
    client = make_client(admin_user)

    response = client.get('/api/rbac/roles/')
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) == 4
    assert {row['code'] for row in rows} == {'admin', 'manager', 'annotator', 'disabled_role'}
    required_fields = {
        'id',
        'name',
        'code',
        'description',
        'is_builtin',
        'is_super',
        'status',
        'user_count',
    }
    assert all(required_fields <= set(row) for row in rows)
    admin_row = next(row for row in rows if row['code'] == 'admin')
    assert admin_row['is_builtin'] is True
    assert admin_row['is_super'] is True
    assert admin_row['user_count'] == 1
    other_role = Role.objects.get(organization=other_org, code='manager')
    assert other_role.id not in {row['id'] for row in rows}

    search_response = client.get('/api/rbac/roles/', {'search': 'manager'})
    assert search_response.status_code == 200
    assert {row['code'] for row in search_response.json()} == {'manager'}

    disabled_response = client.get('/api/rbac/roles/', {'status': 'disabled'})
    assert disabled_response.status_code == 200
    assert {row['code'] for row in disabled_response.json()} == {'disabled_role'}


def test_cross_org_role_returns_404_for_read_patch_delete():
    org = make_org()
    other_org = make_org()
    admin_user = make_member_with_role(org, 'admin')
    client = make_client(admin_user)
    foreign_role = Role.objects.get(organization=other_org, code='manager')
    url = f'/api/rbac/roles/{foreign_role.id}/'

    assert client.get(url).status_code == 404
    assert client.patch(url, {'name': '被篡改'}, format='json').status_code == 404
    assert client.delete(url).status_code == 404

    foreign_role.refresh_from_db()
    assert foreign_role.name != '被篡改'
    assert Role.objects.filter(pk=foreign_role.id).exists()


def test_create_custom_role_enforces_unique_code_per_organization():
    org = make_org()
    other_org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    payload = {'name': '质检员', 'code': 'qa', 'description': '负责质检', 'status': 'enabled'}

    response = client.post('/api/rbac/roles/', payload, format='json')
    assert response.status_code == 201
    created = response.json()
    assert created['code'] == 'qa'
    assert created['name'] == '质检员'
    assert created['is_builtin'] is False
    assert created['is_super'] is False
    assert any(row['code'] == 'qa' for row in client.get('/api/rbac/roles/').json())

    duplicate_response = client.post('/api/rbac/roles/', payload, format='json')
    assert duplicate_response.status_code == 400
    assert Role.objects.filter(organization=org, code='qa').count() == 1

    other_client = make_client(make_member_with_role(other_org, 'admin'))
    assert other_client.post('/api/rbac/roles/', payload, format='json').status_code == 201


def test_builtin_role_cannot_be_deleted_or_change_code():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    manager = get_role(org, 'manager')
    url = f'/api/rbac/roles/{manager.id}/'

    response = client.patch(url, {'code': 'changed_manager'}, format='json')
    assert response.status_code == 400
    manager.refresh_from_db()
    assert manager.code == 'manager'

    response = client.patch(url, {'description': '新的描述'}, format='json')
    assert response.status_code == 200
    assert response.json()['description'] == '新的描述'

    assert client.delete(url).status_code == 400
    assert any(row['id'] == manager.id for row in client.get('/api/rbac/roles/').json())


def test_role_assigned_to_user_cannot_be_deleted_until_unassigned():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    member = make_member(org)
    created = client.post(
        '/api/rbac/roles/', {'name': '临时角色', 'code': 'temp_role'}, format='json'
    ).json()
    role_id = created['id']

    assert client.put(
        f'/api/rbac/users/{member.id}/role/', {'role_id': role_id}, format='json'
    ).status_code == 200
    assert client.delete(f'/api/rbac/roles/{role_id}/').status_code == 400
    assert client.get(f'/api/rbac/roles/{role_id}/').status_code == 200

    assert client.put(
        f'/api/rbac/users/{member.id}/role/', {'role_id': None}, format='json'
    ).status_code == 200
    assert client.delete(f'/api/rbac/roles/{role_id}/').status_code == 204
    assert client.get(f'/api/rbac/roles/{role_id}/').status_code == 404


def test_menu_list_is_sorted_and_filterable():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))

    response = client.get('/api/rbac/menus/')
    assert response.status_code == 200
    menus = response.json()
    assert len(menus) == 38
    ordering_keys = [(menu['sort_order'], menu['id']) for menu in menus]
    assert ordering_keys == sorted(ordering_keys)
    assert menus[0]['name'] == '首页'
    assert menus[0]['menu_type'] == 'menu'
    assert menus[0]['route'] == '/'
    assert menus[0]['permission_code'] == 'dashboard.view'

    buttons_response = client.get('/api/rbac/menus/', {'menu_type': 'button'})
    assert buttons_response.status_code == 200
    assert all(menu['menu_type'] == 'button' for menu in buttons_response.json())

    search_response = client.get('/api/rbac/menus/', {'search': 'projects'})
    assert search_response.status_code == 200
    search_results = search_response.json()
    assert search_results
    for menu in search_results:
        haystack = f"{menu['name']} {menu['permission_code'] or ''} {menu['route'] or ''}"
        assert 'projects' in haystack


def test_menu_create_update_constraints():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    delivery = menu_by_code('deliveries.view')

    payload = {
        'name': '导出记录',
        'menu_type': 'menu',
        'parent_id': delivery.id,
        'route': '/deliveries/exports',
        'permission_code': 'deliveries.exports.view',
        'sort_order': 43,
        'status': 'enabled',
    }
    response = client.post('/api/rbac/menus/', payload, format='json')
    assert response.status_code == 201
    created = response.json()
    assert created['name'] == '导出记录'
    assert created['parent_id'] == delivery.id
    assert created['route'] == '/deliveries/exports'
    assert created['permission_code'] == 'deliveries.exports.view'

    invalid_payloads = [
        {'name': '坏目录', 'menu_type': 'directory', 'route': '', 'permission_code': 'bad.dir'},
        {'name': '坏菜单', 'menu_type': 'menu', 'route': '', 'permission_code': 'bad.menu'},
        {'name': '坏菜单2', 'menu_type': 'menu', 'route': '/bad'},
        {'name': '重复标识', 'menu_type': 'button', 'permission_code': 'dashboard.view'},
        {
            'name': '孤儿按钮',
            'menu_type': 'button',
            'permission_code': 'orphan.btn',
            'parent_id': 999999,
        },
    ]
    for invalid_payload in invalid_payloads:
        assert client.post('/api/rbac/menus/', invalid_payload, format='json').status_code == 400

    self_parent_url = f"/api/rbac/menus/{created['id']}/"
    response = client.patch(self_parent_url, {'parent_id': created['id']}, format='json')
    assert response.status_code == 400
    assert client.get(self_parent_url).json()['parent_id'] == delivery.id

    child = client.post(
        '/api/rbac/menus/',
        {
            'name': '子菜单',
            'menu_type': 'menu',
            'parent_id': created['id'],
            'route': '/deliveries/exports/child',
            'permission_code': 'deliveries.exports.child',
        },
        format='json',
    )
    assert child.status_code == 201
    child_id = child.json()['id']
    response = client.patch(self_parent_url, {'parent_id': child_id}, format='json')
    assert response.status_code == 400
    assert client.get(self_parent_url).json()['parent_id'] == delivery.id


def test_menu_delete_tree_constraint_and_role_menu_cleanup():
    org = make_org()
    client = make_client(make_member_with_role(org, 'admin'))
    data_dir = Menu.objects.get(name='数据接入', menu_type='directory')
    project = menu_by_code('projects.view')
    manager = get_role(org, 'manager')
    assert RoleMenu.objects.filter(role=manager, menu=project).exists()

    assert client.delete(f'/api/rbac/menus/{data_dir.id}/').status_code == 400
    assert Menu.objects.filter(pk=data_dir.id).exists()
    assert Menu.objects.filter(pk=project.id).exists()

    assert client.delete(f'/api/rbac/menus/{project.id}/').status_code == 204
    menu_ids = {menu['id'] for menu in client.get('/api/rbac/menus/').json()}
    assert project.id not in menu_ids
    assert not Menu.objects.filter(parent_id=project.id).exists()
    role_menu_ids = client.get(f'/api/rbac/roles/{manager.id}/menus/').json()['menu_ids']
    assert project.id not in role_menu_ids
