"""Permissions cho phân hệ Quản lý Cán bộ Nhân viên."""
from rest_framework.permissions import BasePermission
from authorization.permissions import DEFAULT_DENIED_MESSAGE, is_system_admin


class CanChangeEmployeePermission(BasePermission):
    message = DEFAULT_DENIED_MESSAGE

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if is_system_admin(user):
            return True
        return bool(user.has_perm("change_full_cbnv") or user.has_perm("change_self_cbnv"))

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if is_system_admin(user):
            return True
        if obj.id != user.id or not user.has_perm("change_self_cbnv"):
            return False
        if hasattr(request, "data") and isinstance(request.data, dict):
            allowed_self_fields = {"sdt", "email", "ngay_sinh"}
            disallowed = set(request.data.keys()) - allowed_self_fields
            if disallowed:
                return False
        return True


class IsEmployeeAdminOnly(BasePermission):
    message = DEFAULT_DENIED_MESSAGE

    def has_permission(self, request, view):
        return is_system_admin(request.user)


class CanViewGroupPermission(BasePermission):
    message = DEFAULT_DENIED_MESSAGE

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        return bool(
            user.has_perm("view_nhomquyen")
            or user.has_perm("change_full_cbnv")
            or user.has_perm("add_cbnv")
        )
