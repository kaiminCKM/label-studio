from django.urls import include, path
from rbac import api

app_name = 'rbac'

_api_urlpatterns = [
    path('roles/', api.RoleListCreateAPI.as_view(), name='role-list'),
    path('roles/<int:pk>/', api.RoleDetailAPI.as_view(), name='role-detail'),
    path('roles/<int:pk>/menus/', api.RoleMenusAPI.as_view(), name='role-menus'),
    path('menus/', api.MenuListCreateAPI.as_view(), name='menu-list'),
    path('menus/<int:pk>/', api.MenuDetailAPI.as_view(), name='menu-detail'),
    path('users/<int:pk>/role/', api.UserRoleAPI.as_view(), name='user-role'),
    path('my/permissions/', api.MyPermissionsAPI.as_view(), name='my-permissions'),
]

urlpatterns = [
    path('api/rbac/', include((_api_urlpatterns, app_name), namespace='api')),
]
