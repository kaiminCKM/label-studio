from rbac.constants import MenuType
from rbac.models import Menu, Role
from rest_framework import serializers


class RoleSerializer(serializers.ModelSerializer):
    user_count = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = [
            'id',
            'name',
            'code',
            'description',
            'is_builtin',
            'is_super',
            'status',
            'user_count',
            'created_at',
        ]
        read_only_fields = ['id', 'is_builtin', 'is_super', 'user_count', 'created_at']

    def get_user_count(self, obj):
        if hasattr(obj, 'annotated_user_count'):
            return obj.annotated_user_count
        return obj.rbac_user_roles.count()

    def validate(self, attrs):
        attrs = super().validate(attrs)
        instance = self.instance
        organization = self.context.get('organization')
        if instance is not None and instance.is_builtin and 'code' in attrs and attrs['code'] != instance.code:
            raise serializers.ValidationError({'code': '内置角色的权限标识不可修改'})
        code = attrs.get('code', instance.code if instance is not None else None)
        if code and organization is not None:
            queryset = Role.objects.filter(organization=organization, code=code)
            if instance is not None:
                queryset = queryset.exclude(pk=instance.pk)
            if queryset.exists():
                raise serializers.ValidationError({'code': '当前组织已存在该角色标识'})
        return attrs


class MenuSerializer(serializers.ModelSerializer):
    parent_id = serializers.PrimaryKeyRelatedField(
        source='parent', queryset=Menu.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = Menu
        fields = [
            'id',
            'parent_id',
            'name',
            'menu_type',
            'icon',
            'route',
            'permission_code',
            'sort_order',
            'status',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, attrs):
        attrs = super().validate(attrs)
        instance = self.instance
        effective = {}
        for field in ('menu_type', 'route', 'permission_code'):
            if field in attrs:
                value = attrs[field]
            elif instance is not None:
                value = getattr(instance, field)
            else:
                value = None
            if field == 'route':
                value = (value or '').strip()
            elif field == 'permission_code' and isinstance(value, str):
                value = value.strip() or None
            effective[field] = value
        if 'route' in attrs:
            attrs['route'] = effective['route']
        if 'permission_code' in attrs:
            attrs['permission_code'] = effective['permission_code']

        menu_type = effective['menu_type']
        route = effective['route']
        permission_code = effective['permission_code']
        if menu_type == MenuType.DIRECTORY:
            if route:
                raise serializers.ValidationError({'route': '目录类型的路由地址必须为空'})
            if permission_code:
                raise serializers.ValidationError({'permission_code': '目录类型不能设置权限标识'})
        elif menu_type == MenuType.MENU:
            if not route:
                raise serializers.ValidationError({'route': '菜单类型必须填写路由地址'})
            if not permission_code:
                raise serializers.ValidationError({'permission_code': '菜单类型必须填写权限标识'})
        elif menu_type == MenuType.BUTTON:
            if not permission_code:
                raise serializers.ValidationError({'permission_code': '按钮类型必须填写权限标识'})
            if route:
                raise serializers.ValidationError({'route': '按钮类型的路由地址必须为空'})

        if permission_code:
            queryset = Menu.objects.filter(permission_code=permission_code)
            if instance is not None:
                queryset = queryset.exclude(pk=instance.pk)
            if queryset.exists():
                raise serializers.ValidationError({'permission_code': '权限标识已存在'})

        if 'parent' in attrs:
            parent = attrs['parent']
        elif instance is not None:
            parent = instance.parent
        else:
            parent = None
        if instance is not None and parent is not None:
            seen = set()
            node = parent
            while node is not None and node.pk not in seen:
                if node.pk == instance.pk:
                    raise serializers.ValidationError({'parent_id': '父级不能是自身或自身的后代'})
                seen.add(node.pk)
                node = node.parent
        return attrs


class RoleMenuUpdateSerializer(serializers.Serializer):
    menu_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=True)


class UserRoleUpdateSerializer(serializers.Serializer):
    role_id = serializers.IntegerField(min_value=1, allow_null=True)
