import re

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models

PHONE_PATTERN = r"(0|\+84)[235789]\d{8,9}"


def normalize_phone(value: str) -> str:
    """Bỏ khoảng trắng, dấu chấm, gạch nối trước khi kiểm tra mẫu SĐT."""
    return re.sub(r"[\s.-]", "", value or "")


class KhoiKhuVuc(models.Model):
    """Cấp 1: Khối / Khu vực / Khoa."""

    ten = models.CharField(max_length=255, verbose_name="Tên khối / khu vực")
    thu_tu_hien_thi = models.IntegerField(
        default=0,
        db_default=0,
        validators=[MinValueValidator(0)],
        verbose_name="Thứ tự hiển thị",
    )

    class Meta:
        db_table = "organizations_khoi"
        app_label = "organizations"
        verbose_name = "Khối / Khu vực"
        verbose_name_plural = "Khối / Khu vực"
        ordering = ["thu_tu_hien_thi", "ten", "id"]
        default_permissions = ()

    def clean(self):
        super().clean()
        self.ten = self.ten.strip()
        if not self.ten:
            raise ValidationError({"ten": "organizations.messages.nameRequired"})

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return self.ten


class DonVi(models.Model):
    """Cấp 2: Đơn vị / Phòng ban / Bộ môn."""

    khoi = models.ForeignKey(
        KhoiKhuVuc,
        on_delete=models.PROTECT,
        related_name="don_vi_list",
        verbose_name="Khối / Khu vực",
    )
    stt_uu_tien = models.IntegerField(
        unique=True,
        validators=[MinValueValidator(1)],
        verbose_name="STT ưu tiên",
    )
    ten = models.CharField(max_length=255, verbose_name="Tên đơn vị / phòng ban")
    dia_chi = models.CharField(max_length=255, null=True, blank=True, default="", verbose_name="Địa chỉ")
    dien_thoai = models.CharField(max_length=20, null=True, blank=True, default="", verbose_name="Điện thoại")
    email = models.EmailField(null=True, blank=True, default="", verbose_name="Email")
    is_public = models.BooleanField(default=True, db_default=True, verbose_name="Hiển thị công khai")
    ghi_chu = models.TextField(null=True, blank=True, default="", verbose_name="Ghi chú")

    class Meta:
        db_table = "organizations_donvi"
        app_label = "organizations"
        verbose_name = "Đơn vị / Phòng ban"
        verbose_name_plural = "Đơn vị / Phòng ban"
        ordering = ["stt_uu_tien", "ten", "id"]
        indexes = [models.Index(fields=["khoi"], name="idx_donvi_khoi")]
        default_permissions = ()

    def clean(self):
        super().clean()
        errors = {}
        self.ten = self.ten.strip()
        if not self.ten:
            errors["ten"] = "organizations.messages.nameRequired"
        if self.stt_uu_tien is not None and self.stt_uu_tien <= 0:
            errors["stt_uu_tien"] = "organizations.messages.priorityPositive"
        if self.dien_thoai and not re.fullmatch(PHONE_PATTERN, normalize_phone(self.dien_thoai)):
            errors["dien_thoai"] = "organizations.messages.phoneInvalid"
        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.ten} ({self.khoi.ten})"
