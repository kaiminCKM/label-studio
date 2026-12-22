from django.apps import AppConfig


class RbacConfig(AppConfig):
    name = 'rbac'
    default = True

    def ready(self):
        from rbac import signals  # noqa: F401
