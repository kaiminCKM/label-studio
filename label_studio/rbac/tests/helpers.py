from organizations.tests.factories import OrganizationFactory
from rbac.models import Menu, Role, UserRole
from rest_framework.test import APIClient
from users.tests.factories import UserFactory


def make_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def make_org():
    return OrganizationFactory()


def make_member(org):
    return UserFactory(active_organization=org)


def get_role(org, code):
    return Role.objects.get(organization=org, code=code)


def assign_role(user, org, role_or_code):
    role = get_role(org, role_or_code) if isinstance(role_or_code, str) else role_or_code
    UserRole.objects.update_or_create(user=user, organization=org, defaults={'role': role})
    return role


def make_member_with_role(org, code):
    user = make_member(org)
    assign_role(user, org, code)
    return user


def make_superuser(org):
    user = make_member(org)
    user.is_superuser = True
    user.save(update_fields=['is_superuser'])
    return user


def menu_by_code(code):
    return Menu.objects.get(permission_code=code)
