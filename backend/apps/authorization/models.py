from django.db import models


class PermissionInfo(models.Model):
    """Ánh xạ mở rộng cột module_ten trên bảng auth_permission."""

    name = models.CharField(max_length=255)
    codename = models.CharField(max_length=100, unique=True)
    module_ten = models.CharField(max_length=150)
    content_type_id = models.BigIntegerField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "auth_permission"
        ordering = ["id"]


class GroupInfo(models.Model):
    """Ánh xạ mở rộng cột ma_nhom_quyen trên bảng auth_group."""

    name = models.CharField(max_length=150, unique=True)
    ma_nhom_quyen = models.CharField(max_length=50, unique=True, null=True, blank=True)

    class Meta:
        managed = False
        db_table = "auth_group"
        ordering = ["id"]
