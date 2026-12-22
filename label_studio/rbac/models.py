from django.conf import settings
from django.db import models
from rbac.constants import MenuType, RoleStatus


class Role(models.Model):
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='rbac_roles'
    )
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=100)
    description = models.TextField(blank=True, default='')
    is_builtin = models.BooleanField(default=False)
    is_super = models.BooleanField(default=False)
    status = models.CharField(max_length=16, choices=RoleStatus.choices, default=RoleStatus.ENABLED)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(fields=['organization', 'code'], name='rbac_role_unique_org_code'),
        ]

    def __str__(self):
        return f'{self.organization_id}:{self.code}'


class Menu(models.Model):
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='children')
    name = models.CharField(max_length=255)
    menu_type = models.CharField(max_length=16, choices=MenuType.choices)
    icon = models.CharField(max_length=100, blank=True, default='')
    route = models.CharField(max_length=255, blank=True, default='')
    permission_code = models.CharField(max_length=255, null=True, blank=True, unique=True)
    sort_order = models.IntegerField(default=0)
    status = models.CharField(max_length=16, choices=RoleStatus.choices, default=RoleStatus.ENABLED)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name


class RoleMenu(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name='role_menus')
    menu = models.ForeignKey(Menu, on_delete=models.CASCADE, related_name='role_menus')

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['role', 'menu'], name='rbac_role_menu_unique'),
        ]


class UserRole(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='rbac_user_roles')
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='rbac_user_roles'
    )
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name='rbac_user_roles')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'organization'], name='rbac_user_role_unique_user_org'),
        ]
