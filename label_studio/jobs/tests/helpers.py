from organizations.tests.factories import OrganizationFactory
from rbac.models import Role, UserRole
from rest_framework.test import APIClient
from users.tests.factories import UserFactory


def make_org():
    return OrganizationFactory()


def make_user(org, role_code=None):
    user = UserFactory(active_organization=org)
    if role_code:
        role = Role.objects.get(organization=org, code=role_code)
        UserRole.objects.update_or_create(user=user, organization=org, defaults={'role': role})
    return user


def make_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client
