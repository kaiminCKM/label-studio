from django.apps import apps
from django.db.models.signals import post_save
from django.dispatch import receiver
from organizations.models import Organization


@receiver(post_save, sender=Organization, dispatch_uid='rbac.ensure_builtin_roles_on_org_create')
def ensure_builtin_roles_on_org_create(sender, instance, created, **kwargs):
    if not created or not apps.is_installed('rbac'):
        return
    from rbac.services import ensure_builtin_roles

    ensure_builtin_roles(instance)
