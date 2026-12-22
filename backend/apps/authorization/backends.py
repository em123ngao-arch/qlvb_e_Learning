from django.contrib.auth.backends import ModelBackend
from django.contrib.auth.models import Permission


class RbacBackend(ModelBackend):
    """
    RBAC độc lập theo codename trần (vd: 'export_donvi'), không phụ thuộc app_label.
    has_perm chấp nhận cả 'export_donvi' lẫn 'organizations.export_donvi'.
    """

    def _get_permissions(self, user_obj, obj, from_name):
        if not user_obj.is_active or user_obj.is_anonymous or obj is not None:
            return set()

        cache_name = f"_rbac_{from_name}_perm_cache"
        if not hasattr(user_obj, cache_name):
            if user_obj.is_superuser:
                perms = Permission.objects.all()
            elif from_name == "user":
                perms = Permission.objects.filter(user=user_obj)
            else:
                perms = Permission.objects.filter(group__user=user_obj)
            setattr(user_obj, cache_name, set(perms.values_list("codename", flat=True)))
        return getattr(user_obj, cache_name)

    def has_perm(self, user_obj, perm, obj=None):
        if not user_obj.is_active:
            return False
        return perm.rsplit(".", 1)[-1] in self.get_all_permissions(user_obj, obj)

    def has_module_perms(self, user_obj, app_label):
        return bool(user_obj.is_active and user_obj.is_staff)
