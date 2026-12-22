from core.permissions import ViewClassPermission
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from organizations.models import OrganizationMember
from rbac.constants import (
    PERM_MENUS_CHANGE,
    PERM_MENUS_CREATE,
    PERM_MENUS_DELETE,
    PERM_MENUS_VIEW,
    PERM_ROLES_ASSIGN_PERMISSIONS,
    PERM_ROLES_CHANGE,
    PERM_ROLES_CREATE,
    PERM_ROLES_DELETE,
    PERM_ROLES_VIEW,
    PERM_USERS_ASSIGN_ROLE,
    PERM_USERS_VIEW,
    MenuType,
)
from rbac.models import Menu, Role, RoleMenu, UserRole
from rbac.permissions import RBACPermission
from rbac.serializers import (
    MenuSerializer,
    RoleMenuUpdateSerializer,
    RoleSerializer,
    UserRoleUpdateSerializer,
)
from rbac.services import resolve_user_menu_tree, resolve_user_permissions
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


def _get_organization(request):
    return getattr(request.user, 'active_organization', None)


def _role_queryset():
    return Role.objects.annotate(annotated_user_count=Count('rbac_user_roles'))


def _get_role_or_404(request, pk):
    return get_object_or_404(_role_queryset(), pk=pk, organization=_get_organization(request))


class RBACAPIView(APIView):
    permission_classes = [RBACPermission, IsAuthenticated]

    def serializer_context(self):
        return {'request': self.request, 'organization': _get_organization(self.request)}


class RoleListCreateAPI(RBACAPIView):
    permission_required = ViewClassPermission(GET=PERM_ROLES_VIEW, POST=PERM_ROLES_CREATE)

    def get(self, request):
        organization = _get_organization(request)
        queryset = _role_queryset()
        if organization is None:
            queryset = queryset.none()
        else:
            queryset = queryset.filter(organization=organization)
        search = request.query_params.get('search')
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(code__icontains=search))
        status_filter = request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        serializer = RoleSerializer(queryset, many=True, context=self.serializer_context())
        return Response(serializer.data)

    def post(self, request):
        organization = _get_organization(request)
        if organization is None:
            return Response({'detail': '当前用户没有可用的组织'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = RoleSerializer(data=request.data, context=self.serializer_context())
        serializer.is_valid(raise_exception=True)
        role = serializer.save(organization=organization)
        return Response(
            RoleSerializer(role, context=self.serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )


class RoleDetailAPI(RBACAPIView):
    permission_required = ViewClassPermission(
        GET=PERM_ROLES_VIEW,
        PATCH=PERM_ROLES_CHANGE,
        PUT=PERM_ROLES_CHANGE,
        DELETE=PERM_ROLES_DELETE,
    )

    def get(self, request, pk):
        role = _get_role_or_404(request, pk)
        return Response(RoleSerializer(role, context=self.serializer_context()).data)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def _update(self, request, pk, partial):
        role = _get_role_or_404(request, pk)
        serializer = RoleSerializer(
            role, data=request.data, partial=partial, context=self.serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        role = _get_role_or_404(request, pk)
        if role.is_builtin or role.is_super:
            return Response({'detail': '内置角色不可删除'}, status=status.HTTP_400_BAD_REQUEST)
        if role.rbac_user_roles.exists():
            return Response({'detail': '角色已分配给用户，不能删除'}, status=status.HTTP_400_BAD_REQUEST)
        role.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RoleMenusAPI(RBACAPIView):
    permission_required = ViewClassPermission(
        GET=PERM_ROLES_ASSIGN_PERMISSIONS,
        PUT=PERM_ROLES_ASSIGN_PERMISSIONS,
    )

    def get(self, request, pk):
        role = _get_role_or_404(request, pk)
        if role.is_super:
            menu_ids = sorted(Menu.objects.values_list('pk', flat=True))
        else:
            menu_ids = sorted(set(RoleMenu.objects.filter(role=role).values_list('menu_id', flat=True)))
        return Response({'role_id': role.pk, 'menu_ids': menu_ids})

    def put(self, request, pk):
        role = _get_role_or_404(request, pk)
        if role.is_super:
            return Response({'detail': '超级角色的菜单授权不可修改'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = RoleMenuUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        menu_ids = sorted(set(serializer.validated_data['menu_ids']))
        existing_ids = set(Menu.objects.filter(pk__in=menu_ids).values_list('pk', flat=True))
        if existing_ids != set(menu_ids):
            return Response({'menu_ids': ['包含不存在的菜单']}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            RoleMenu.objects.filter(role=role).delete()
            RoleMenu.objects.bulk_create([RoleMenu(role=role, menu_id=menu_id) for menu_id in menu_ids])
        return Response({'role_id': role.pk, 'menu_ids': menu_ids})


class MenuListCreateAPI(RBACAPIView):
    permission_required = ViewClassPermission(GET=PERM_MENUS_VIEW, POST=PERM_MENUS_CREATE)

    def get(self, request):
        queryset = Menu.objects.all()
        search = request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(permission_code__icontains=search)
                | Q(route__icontains=search)
            )
        menu_type = request.query_params.get('menu_type')
        if menu_type:
            queryset = queryset.filter(menu_type=menu_type)
        status_filter = request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return Response(MenuSerializer(queryset, many=True).data)

    def post(self, request):
        serializer = MenuSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MenuDetailAPI(RBACAPIView):
    permission_required = ViewClassPermission(
        GET=PERM_MENUS_VIEW,
        PATCH=PERM_MENUS_CHANGE,
        PUT=PERM_MENUS_CHANGE,
        DELETE=PERM_MENUS_DELETE,
    )

    def get(self, request, pk):
        menu = get_object_or_404(Menu, pk=pk)
        return Response(MenuSerializer(menu).data)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def _update(self, request, pk, partial):
        menu = get_object_or_404(Menu, pk=pk)
        serializer = MenuSerializer(menu, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        menu = get_object_or_404(Menu, pk=pk)
        if menu.children.filter(menu_type__in=[MenuType.DIRECTORY, MenuType.MENU]).exists():
            return Response({'detail': '存在子目录或子菜单，不能删除'}, status=status.HTTP_400_BAD_REQUEST)
        menu.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class UserRoleAPI(RBACAPIView):
    permission_required = ViewClassPermission(GET=PERM_USERS_VIEW, PUT=PERM_USERS_ASSIGN_ROLE)

    def _get_member_user(self, request, pk):
        organization = _get_organization(request)
        membership = get_object_or_404(
            OrganizationMember.objects.select_related('user'),
            user_id=pk,
            organization=organization,
            deleted_at__isnull=True,
        )
        return membership.user

    def get(self, request, pk):
        user = self._get_member_user(request, pk)
        organization = _get_organization(request)
        user_role = UserRole.objects.filter(user=user, organization=organization).first()
        return Response({'user_id': user.pk, 'role_id': user_role.role_id if user_role else None})

    def put(self, request, pk):
        user = self._get_member_user(request, pk)
        organization = _get_organization(request)
        serializer = UserRoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        role_id = serializer.validated_data['role_id']
        if role_id is None:
            UserRole.objects.filter(user=user, organization=organization).delete()
            return Response({'user_id': user.pk, 'role_id': None})
        role = Role.objects.filter(pk=role_id, organization=organization).first()
        if role is None:
            return Response({'role_id': ['角色不存在或不属于当前组织']}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            UserRole.objects.update_or_create(user=user, organization=organization, defaults={'role': role})
        return Response({'user_id': user.pk, 'role_id': role.pk})


class MyPermissionsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        organization = _get_organization(request)
        return Response(
            {
                'permissions': sorted(resolve_user_permissions(request.user, organization)),
                'menus': resolve_user_menu_tree(request.user, organization),
            }
        )
