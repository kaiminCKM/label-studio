"""RBAC 枚举、权限标识与内置默认授权。"""

from django.db import models


class RoleStatus(models.TextChoices):
    ENABLED = 'enabled', '启用'
    DISABLED = 'disabled', '停用'


class MenuType(models.TextChoices):
    DIRECTORY = 'directory', '目录'
    MENU = 'menu', '菜单'
    BUTTON = 'button', '按钮'


BUILTIN_ROLE_CODES = ('admin', 'manager', 'annotator')
SUPER_ROLE_CODE = 'admin'

BUILTIN_ROLE_SPECS = {
    'admin': ('管理员', '系统内置管理员，拥有全部菜单与操作权限', True),
    'manager': ('任务管理员', '负责项目创建、任务管理与存储配置', False),
    'annotator': ('数据标注员', '负责查看项目与执行数据标注任务', False),
}

PERM_ROLES_VIEW = 'roles.view'
PERM_ROLES_CREATE = 'roles.create'
PERM_ROLES_CHANGE = 'roles.change'
PERM_ROLES_DELETE = 'roles.delete'
PERM_ROLES_ASSIGN_PERMISSIONS = 'roles.assign_permissions'

PERM_MENUS_VIEW = 'menus.view'
PERM_MENUS_CREATE = 'menus.create'
PERM_MENUS_CHANGE = 'menus.change'
PERM_MENUS_DELETE = 'menus.delete'

PERM_USERS_VIEW = 'users.view'
PERM_USERS_ASSIGN_ROLE = 'users.assign_role'

DEFAULT_ROLE_PERMISSION_CODES = {
    'manager': (
        'dashboard.view',
        'projects.view',
        'projects.create',
        'projects.change',
        'projects.delete',
        'tasks.view',
        'tasks.create',
        'tasks.change',
        'tasks.delete',
        'annotations.view',
        'annotations.create',
        'annotations.change',
        'annotations.delete',
        'prelabel.run',
        'storages.manage',
    ),
    'annotator': (
        'dashboard.view',
        'projects.view',
        'tasks.view',
        'annotations.view',
        'annotations.create',
        'annotations.change',
        'annotations.delete',
    ),
}

DEFAULT_ROLE_DIRECTORY_NAMES = {
    'manager': ('数据接入',),
    'annotator': ('数据接入',),
}
