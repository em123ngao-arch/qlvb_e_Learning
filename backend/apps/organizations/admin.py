from django.contrib import admin
from .models import DonVi, KhoiKhuVuc


@admin.register(KhoiKhuVuc)
class KhoiKhuVucAdmin(admin.ModelAdmin):
    list_display = ("id", "thu_tu_hien_thi", "ten")
    ordering = ("thu_tu_hien_thi", "ten")


@admin.register(DonVi)
class DonViAdmin(admin.ModelAdmin):
    list_display = ("id", "stt_uu_tien", "ten", "khoi", "is_public")
    list_filter = ("khoi", "is_public")
    search_fields = ("ten", "dien_thoai", "email")
