import os
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone

MAX_DISPLAY_ORDER = 2147483647
MAX_COVER_SIZE_BYTES = 2 * 1024 * 1024  # 2MB
ALLOWED_COVER_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def course_cover_upload_to(instance, filename: str) -> str:
    _, ext = os.path.splitext(filename or "")
    ext = ext.lower()
    if ext not in ALLOWED_COVER_EXTENSIONS:
        ext = ".jpg"
    now = timezone.now()
    return f"courses/covers/{now:%Y/%m/%d}/{uuid.uuid4().hex}{ext}"


def validate_cover_image(file_obj) -> None:
    """Kiểm tra đuôi file, magic bytes ảnh và giới hạn <= 2MB (không cần Pillow)."""
    if not file_obj:
        return
    if getattr(file_obj, "size", 0) > MAX_COVER_SIZE_BYTES:
        raise ValidationError("courses.messages.coverTooLarge")

    _, ext = os.path.splitext(getattr(file_obj, "name", "") or "")
    if ext.lower() not in ALLOWED_COVER_EXTENSIONS:
        raise ValidationError("courses.messages.coverInvalidFormat")

    pos = file_obj.tell() if hasattr(file_obj, "tell") else None
    try:
        if hasattr(file_obj, "seek"):
            file_obj.seek(0)
        header = file_obj.read(12)
    finally:
        if hasattr(file_obj, "seek"):
            file_obj.seek(pos if pos is not None else 0)

    is_jpeg = header.startswith(b"\xff\xd8\xff")
    is_png = header.startswith(b"\x89PNG\r\n\x1a\n")
    is_webp = len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP"
    if not (is_jpeg or is_png or is_webp):
        raise ValidationError("courses.messages.coverInvalidFormat")


class CourseCategory(models.Model):
    """Danh mục / chủ đề khóa học E-Learning."""

    ten = models.CharField(max_length=150, verbose_name="Tên danh mục")
    mo_ta = models.TextField(blank=True, default="", verbose_name="Mô tả")
    thu_tu_hien_thi = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(MAX_DISPLAY_ORDER)],
        verbose_name="Thứ tự hiển thị",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "courses_category"
        verbose_name = "Danh mục khóa học"
        verbose_name_plural = "Danh mục khóa học"
        ordering = ["thu_tu_hien_thi", "ten", "id"]
        default_permissions = ()
        constraints = [
            models.UniqueConstraint(Lower("ten"), name="uniq_course_category_ten_ci"),
        ]

    def __str__(self) -> str:
        return self.ten

    @classmethod
    def get_next_display_order(cls) -> int:
        latest = cls.objects.order_by("-thu_tu_hien_thi").values_list("thu_tu_hien_thi", flat=True).first()
        if latest is None:
            return 1
        if latest < MAX_DISPLAY_ORDER:
            return latest + 1
        return 1


class Course(models.Model):
    """Khóa học trực tuyến — bảng khóa ngoại gốc cho lessons, enrollments, assessments."""

    class Status(models.TextChoices):
        NHAP = "NHAP", "Nháp"
        DANG_MO = "DANG_MO", "Đang mở"
        DA_DONG = "DA_DONG", "Đã đóng"

    ma_khoa_hoc = models.CharField(max_length=40, verbose_name="Mã khóa học")
    ten = models.CharField(max_length=255, verbose_name="Tên khóa học")
    mo_ta = models.TextField(blank=True, default="", verbose_name="Mô tả khóa học")
    danh_muc = models.ForeignKey(
        CourseCategory,
        on_delete=models.PROTECT,
        related_name="courses",
        verbose_name="Danh mục",
    )
    don_vi = models.ForeignKey(
        "organizations.DonVi",
        on_delete=models.PROTECT,
        related_name="courses",
        verbose_name="Đơn vị phụ trách",
    )
    giang_vien = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="teaching_courses",
        verbose_name="Giảng viên phụ trách",
    )
    nguoi_tao = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_courses",
        verbose_name="Người tạo",
    )
    trang_thai = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NHAP,
        verbose_name="Trạng thái",
    )
    anh_bia = models.FileField(
        upload_to=course_cover_upload_to,
        blank=True,
        null=True,
        verbose_name="Ảnh bìa",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "courses_course"
        verbose_name = "Khóa học"
        verbose_name_plural = "Danh sách Khóa học"
        ordering = ["-updated_at", "-id"]
        default_permissions = ()
        constraints = [
            models.UniqueConstraint(Lower("ma_khoa_hoc"), name="uniq_course_ma_khoa_hoc_ci"),
        ]
        indexes = [
            models.Index(fields=["trang_thai"], name="idx_course_trang_thai"),
            models.Index(fields=["giang_vien"], name="idx_course_giang_vien"),
            models.Index(fields=["danh_muc"], name="idx_course_danh_muc"),
            models.Index(fields=["don_vi"], name="idx_course_don_vi"),
        ]

    def __str__(self) -> str:
        return f"{self.ma_khoa_hoc} — {self.ten}"
