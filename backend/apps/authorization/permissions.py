"""Helper kiểm quyền dùng chung theo codename trần."""
from rest_framework.permissions import BasePermission

DEFAULT_DENIED_MESSAGE = "roles.messages.permissionDenied"
ADMIN_GROUP_CODE = "ADMIN"


def is_system_admin(user) -> bool:
    """Kiểm tra tài khoản đang hoạt động là superuser hoặc thành viên nhóm ADMIN."""
    if not user or not user.is_authenticated or not user.is_active:
        return False
    if user.is_superuser:
        return True
    cached = getattr(user, "_is_system_admin", None)
    if cached is None:
        from .models import GroupInfo

        cached = GroupInfo.objects.filter(
            ma_nhom_quyen=ADMIN_GROUP_CODE, pk__in=user.groups.values("pk")
        ).exists()
        user._is_system_admin = cached
    return cached


def require_permission(codename, message: str = DEFAULT_DENIED_MESSAGE):
    """Tạo permission DRF kiểm theo chuỗi codename hoặc dict {HTTP_METHOD: codename}."""
    if isinstance(codename, dict):
        mapping = {method.upper(): code for method, code in codename.items()}
        for method in ("HEAD", "OPTIONS"):
            if method not in mapping and "GET" in mapping:
                mapping[method] = mapping["GET"]
        label = "_".join(sorted(set(mapping.values())))

        def required_for(request):
            return mapping.get(request.method)
    else:
        label = codename

        def required_for(request):
            return codename

    class RequirePermission(BasePermission):
        def has_permission(self, request, view):
            user = request.user
            needed = required_for(request)
            return bool(user and user.is_authenticated and needed and user.has_perm(needed))

    RequirePermission.message = message
    RequirePermission.__name__ = f"Require_{label}"
    RequirePermission.__qualname__ = RequirePermission.__name__
    return RequirePermission
