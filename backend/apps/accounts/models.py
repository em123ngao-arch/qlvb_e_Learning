import datetime

from django.conf import settings
from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import MinValueValidator, RegexValidator, validate_email
from django.db import models
from django.db.models.functions import Now

vietnam_phone_regex = RegexValidator(
    regex=r"^0[35789][0-9]{8}$",
    message="employees.messages.invalidPhone",
)

MAX_DISPLAY_ORDER = 2147483647


def validate_company_email(value):
    allowed = tuple(getattr(settings, "EMPLOYEE_EMAIL_ALLOWED_DOMAINS", ()))
    if not allowed:
        return
    try:
        validate_email(str(value).strip())
    except DjangoValidationError:
        return
    domain = str(value).strip().rsplit("@", 1)[-1].lower()
    if domain not in allowed:
        raise DjangoValidationError("employees.messages.emailDomainNotAllowed", code="email_domain")


class DbNow(Now):
    def as_postgresql(self, compiler, connection, **extra_context):
        return self.as_sql(compiler, connection, template="now()", **extra_context)


class Position(models.Model):
    """Danh mục Chức vụ."""

    display_order = models.IntegerField(
        unique=True,
        validators=[MinValueValidator(1)],
        verbose_name="STT ưu tiên hiển thị",
    )
    name = models.CharField(max_length=255, verbose_name="Tên chức vụ")
    is_public = models.BooleanField(default=True, db_default=True, verbose_name="Hiển thị công khai")
    note = models.TextField(null=True, blank=True, default="", verbose_name="Ghi chú")

    class Meta:
        db_table = "accounts_position"
        verbose_name = "Chức vụ"
        verbose_name_plural = "Danh mục Chức vụ"
        ordering = ["display_order", "name", "id"]
        default_permissions = ()

    def __str__(self):
        return self.name

    @classmethod
    def get_next_display_order(cls) -> int:
        latest = cls.objects.order_by("-display_order").values_list("display_order", flat=True).first()
        if latest is None:
            return 1
        if latest < MAX_DISPLAY_ORDER:
            return latest + 1
        expected = 1
        for value in cls.objects.order_by("display_order").values_list("display_order", flat=True):
            if value > expected:
                break
            expected = value + 1
        return expected


class EmployeeManager(BaseUserManager):
    use_in_migrations = True

    def _fill_required_refs(self, extra):
        from organizations.models import DonVi, KhoiKhuVuc

        if not extra.get("chuc_vu") and not extra.get("chuc_vu_id"):
            position = Position.objects.order_by("display_order").first()
            if position is None:
                position = Position.objects.create(
                    display_order=Position.get_next_display_order(),
                    name="Quản trị viên",
                )
            extra["chuc_vu"] = position
        if not extra.get("don_vi") and not extra.get("don_vi_id"):
            don_vi = DonVi.objects.order_by("stt_uu_tien").first()
            if don_vi is None:
                khoi, _ = KhoiKhuVuc.objects.get_or_create(ten="Khối Quản trị")
                latest = DonVi.objects.order_by("-stt_uu_tien").first()
                don_vi = DonVi.objects.create(
                    khoi=khoi,
                    stt_uu_tien=(latest.stt_uu_tien + 1) if latest else 1,
                    ten="Phòng Quản trị Hệ thống",
                )
            extra["don_vi"] = don_vi
        extra.setdefault("ngay_sinh", datetime.date(1995, 1, 1))

    def _create_employee(self, username, password, **extra):
        if not username:
            raise ValueError("Tên đăng nhập không được để trống.")
        extra.setdefault("ho_ten", username)
        self._fill_required_refs(extra)
        email = extra.pop("email", None) or None
        if email:
            email = self.normalize_email(email)
        employee = self.model(username=username, email=email, **extra)
        employee.set_password(password)
        employee.save(using=self._db)
        return employee

    def create_user(self, username, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create_employee(username, password, **extra)

    def create_superuser(self, username, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        if extra.get("is_staff") is not True or extra.get("is_superuser") is not True:
            raise ValueError("Superuser phải có is_staff=True và is_superuser=True.")
        return self._create_employee(username, password, **extra)


class Employee(AbstractBaseUser, PermissionsMixin):
    """Cán bộ nhân viên / Người dùng hệ thống E-Learning."""

    class Status(models.TextChoices):
        LAM_VIEC = "LAM_VIEC", "Đang làm việc"
        NGHI_VIEC = "NGHI_VIEC", "Nghỉ việc"

    ho_ten = models.CharField(max_length=150, verbose_name="Họ và tên")
    ngay_sinh = models.DateField(verbose_name="Ngày sinh")
    chuc_vu = models.ForeignKey(
        Position,
        on_delete=models.PROTECT,
        related_name="employees",
        verbose_name="Chức vụ",
    )
    chuc_danh = models.CharField(max_length=150, null=True, blank=True, default="", verbose_name="Chức danh")
    email = models.EmailField(max_length=254, unique=True, null=True, blank=True, verbose_name="Email")
    sdt = models.CharField(
        max_length=20,
        null=True,
        blank=True,
        default="",
        validators=[vietnam_phone_regex],
        verbose_name="Số điện thoại",
    )
    don_vi = models.ForeignKey(
        "organizations.DonVi",
        on_delete=models.PROTECT,
        related_name="employees",
        verbose_name="Đơn vị / Phòng ban",
    )
    username = models.CharField(max_length=150, unique=True, verbose_name="Tên đăng nhập")
    password = models.CharField(max_length=255, verbose_name="Mật khẩu")
    is_active = models.BooleanField(default=True, db_default=True, verbose_name="Đang hoạt động")
    is_staff = models.BooleanField(default=False, db_default=False, verbose_name="Truy cập Admin")
    is_superuser = models.BooleanField(default=False, db_default=False, verbose_name="Quản trị tối cao")
    is_public = models.BooleanField(default=True, db_default=True, verbose_name="Hiển thị công khai")
    trang_thai = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.LAM_VIEC,
        db_default=Status.LAM_VIEC,
        verbose_name="Trạng thái làm việc",
    )
    ghi_chu = models.TextField(null=True, blank=True, default="", verbose_name="Ghi chú")
    created_at = models.DateTimeField(auto_now_add=True, db_default=DbNow(), verbose_name="Ngày tạo")
    updated_at = models.DateTimeField(auto_now=True, db_default=DbNow(), verbose_name="Cập nhật lần cuối")

    objects = EmployeeManager()

    USERNAME_FIELD = "username"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = ["email", "ho_ten"]

    class Meta:
        db_table = "accounts_employee"
        verbose_name = "Cán bộ nhân viên"
        verbose_name_plural = "Cán bộ nhân viên"
        ordering = ["don_vi__stt_uu_tien", "chuc_vu__display_order", "ho_ten", "id"]
        indexes = [
            models.Index(fields=["don_vi"], name="idx_employee_donvi"),
            models.Index(fields=["chuc_vu"], name="idx_employee_chucvu"),
            models.Index(fields=["is_active"], name="idx_employee_is_active"),
        ]
        default_permissions = ()

    def __str__(self):
        return f"{self.ho_ten} ({self.username})"

    def get_full_name(self):
        return self.ho_ten

    def get_short_name(self):
        return self.ho_ten.split(" ")[-1] if self.ho_ten else self.username

    def save(self, *args, **kwargs):
        if self.trang_thai == self.Status.NGHI_VIEC:
            self.is_active = False
        super().save(*args, **kwargs)


class EmployeeAssignment(models.Model):
    """Phân công kiêm nhiệm nhiều đơn vị / chức vụ."""

    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name="assignments",
        verbose_name="Cán bộ nhân viên",
    )
    don_vi = models.ForeignKey(
        "organizations.DonVi",
        on_delete=models.PROTECT,
        related_name="employee_assignments",
        verbose_name="Đơn vị / Phòng ban",
    )
    chuc_vu = models.ForeignKey(
        Position,
        on_delete=models.PROTECT,
        related_name="employee_assignments",
        verbose_name="Chức vụ",
    )
    chuc_danh = models.CharField(
        max_length=150,
        null=True,
        blank=True,
        default="",
        verbose_name="Chức danh kiêm nhiệm",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_default=DbNow(), verbose_name="Ngày phân công")

    class Meta:
        db_table = "accounts_employee_assignment"
        verbose_name = "Phân công kiêm nhiệm"
        verbose_name_plural = "Danh sách phân công kiêm nhiệm"
        unique_together = ("employee", "don_vi", "chuc_vu")
        indexes = [
            models.Index(fields=["employee"], name="idx_emp_assign_emp"),
            models.Index(fields=["don_vi"], name="idx_emp_assign_donvi"),
            models.Index(fields=["chuc_vu"], name="idx_emp_assign_chucvu"),
        ]
        default_permissions = ()

    def __str__(self):
        return f"{self.employee.ho_ten} - {self.don_vi.ten} ({self.chuc_vu.name})"


class EmployeePasswordResetAudit(models.Model):
    """Nhật ký đặt lại mật khẩu CBNV bởi quản trị viên."""

    class Reason(models.TextChoices):
        FORGOT_PASSWORD = "FORGOT_PASSWORD", "Quên mật khẩu"
        COMPROMISED = "COMPROMISED", "Bị xâm phạm"
        LOST_ACCESS = "LOST_ACCESS", "Mất quyền truy cập"
        OTHER = "OTHER", "Khác"

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="password_reset_actions",
    )
    target = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="password_reset_events",
    )
    actor_username = models.CharField(max_length=150)
    target_username = models.CharField(max_length=150)
    reason_code = models.CharField(max_length=32, choices=Reason.choices)
    reason_detail = models.CharField(max_length=500, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_default=DbNow())

    class Meta:
        db_table = "accounts_password_reset_audit"
        verbose_name = "Nhật ký đặt lại mật khẩu"
        verbose_name_plural = "Nhật ký đặt lại mật khẩu"
        default_permissions = ()
        indexes = [
            models.Index(fields=["target", "created_at"], name="idx_pwd_reset_target_time"),
            models.Index(fields=["actor", "created_at"], name="idx_pwd_reset_actor_time"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(reason_code__in=["FORGOT_PASSWORD", "COMPROMISED", "LOST_ACCESS", "OTHER"]),
                name="chk_pwd_reset_reason_code",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(reason_code="OTHER", reason_detail__isnull=False)
                )
                | (
                    ~models.Q(reason_code="OTHER")
                    & models.Q(reason_detail__isnull=True)
                ),
                name="chk_pwd_reset_reason_detail",
            ),
        ]
