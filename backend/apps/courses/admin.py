from django.contrib import admin

from .models import Course, CourseCategory


@admin.register(CourseCategory)
class CourseCategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "thu_tu_hien_thi", "ten", "updated_at")
    search_fields = ("ten", "mo_ta")
    ordering = ("thu_tu_hien_thi", "ten")


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("id", "ma_khoa_hoc", "ten", "danh_muc", "don_vi", "giang_vien", "trang_thai", "updated_at")
    list_filter = ("trang_thai", "danh_muc", "don_vi")
    search_fields = ("ma_khoa_hoc", "ten", "mo_ta")
