from django.contrib import admin
from .models import Employee, EmployeeAssignment, Position


@admin.register(Position)
class PositionAdmin(admin.ModelAdmin):
    list_display = ("id", "display_order", "name", "is_public")
    ordering = ("display_order", "name")


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ("id", "username", "ho_ten", "don_vi", "chuc_vu", "trang_thai", "is_active")
    list_filter = ("trang_thai", "don_vi", "chuc_vu")
    search_fields = ("username", "ho_ten", "email")


@admin.register(EmployeeAssignment)
class EmployeeAssignmentAdmin(admin.ModelAdmin):
    list_display = ("id", "employee", "don_vi", "chuc_vu", "chuc_danh")
