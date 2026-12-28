import re

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from authorization.permissions import is_system_admin

from .models import Course, CourseCategory, MAX_DISPLAY_ORDER, validate_cover_image

COURSE_CODE_REGEX = re.compile(r"^[A-Z0-9][A-Z0-9_-]{1,39}$")


class CourseCategorySerializer(serializers.ModelSerializer):
    thu_tu_hien_thi = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=MAX_DISPLAY_ORDER,
        error_messages={
            "min_value": "courses.messages.categoryOrderInvalid",
            "max_value": "courses.messages.categoryOrderInvalid",
            "invalid": "courses.messages.categoryOrderInvalid",
        },
    )
    course_count = serializers.SerializerMethodField()

    class Meta:
        model = CourseCategory
        fields = [
            "id",
            "ten",
            "mo_ta",
            "thu_tu_hien_thi",
            "course_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "course_count", "created_at", "updated_at"]

    def get_course_count(self, obj) -> int:
        annotated = getattr(obj, "course_count", None)
        if annotated is not None:
            return int(annotated)
        return obj.courses.count()

    def validate_ten(self, value: str) -> str:
        clean = (value or "").strip()
        if not clean:
            raise serializers.ValidationError("courses.messages.categoryNameRequired")
        qs = CourseCategory.objects.filter(ten__iexact=clean)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("courses.messages.categoryNameExists")
        return clean

    def validate_mo_ta(self, value: str) -> str:
        return (value or "").strip()

    def create(self, validated_data):
        if validated_data.get("thu_tu_hien_thi") is None:
            validated_data["thu_tu_hien_thi"] = CourseCategory.get_next_display_order()
        return super().create(validated_data)


class CourseSerializer(serializers.ModelSerializer):
    danh_muc_ten = serializers.CharField(source="danh_muc.ten", read_only=True)
    don_vi_ten = serializers.CharField(source="don_vi.ten", read_only=True)
    giang_vien_ten = serializers.CharField(source="giang_vien.ho_ten", read_only=True)
    giang_vien_username = serializers.CharField(source="giang_vien.username", read_only=True)
    nguoi_tao_ten = serializers.SerializerMethodField()
    anh_bia_url = serializers.SerializerMethodField()
    remove_anh_bia = serializers.BooleanField(write_only=True, required=False, default=False)
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    can_change_status = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = [
            "id",
            "ma_khoa_hoc",
            "ten",
            "mo_ta",
            "danh_muc",
            "danh_muc_ten",
            "don_vi",
            "don_vi_ten",
            "giang_vien",
            "giang_vien_ten",
            "giang_vien_username",
            "nguoi_tao",
            "nguoi_tao_ten",
            "trang_thai",
            "anh_bia",
            "anh_bia_url",
            "remove_anh_bia",
            "can_edit",
            "can_delete",
            "can_change_status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "danh_muc_ten",
            "don_vi_ten",
            "giang_vien_ten",
            "giang_vien_username",
            "nguoi_tao",
            "nguoi_tao_ten",
            "anh_bia_url",
            "can_edit",
            "can_delete",
            "can_change_status",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "giang_vien": {"required": False},
            "trang_thai": {"required": False},
            "anh_bia": {"required": False, "allow_null": True},
            "ma_khoa_hoc": {
                "error_messages": {
                    "blank": "courses.messages.codeRequired",
                    "required": "courses.messages.codeRequired",
                }
            },
            "ten": {
                "error_messages": {
                    "blank": "courses.messages.nameRequired",
                    "required": "courses.messages.nameRequired",
                }
            },
            "danh_muc": {
                "error_messages": {
                    "required": "courses.messages.categoryRequired",
                    "null": "courses.messages.categoryRequired",
                    "does_not_exist": "courses.messages.categoryNotFound",
                }
            },
            "don_vi": {
                "error_messages": {
                    "required": "courses.messages.unitRequired",
                    "null": "courses.messages.unitRequired",
                    "does_not_exist": "courses.messages.unitNotFound",
                }
            },
        }

    def _current_user(self):
        request = self.context.get("request")
        return getattr(request, "user", None)

    def get_nguoi_tao_ten(self, obj) -> str:
        if obj.nguoi_tao is None:
            return ""
        return obj.nguoi_tao.ho_ten or obj.nguoi_tao.username

    def get_anh_bia_url(self, obj) -> str:
        if not obj.anh_bia:
            return ""
        try:
            return obj.anh_bia.url
        except ValueError:
            return ""

    def get_can_edit(self, obj) -> bool:
        user = self._current_user()
        if not user or not user.is_authenticated:
            return False
        if is_system_admin(user):
            return user.has_perm("change_course")
        return bool(user.has_perm("change_course") and obj.giang_vien_id == user.id)

    def get_can_delete(self, obj) -> bool:
        user = self._current_user()
        if not user or not user.is_authenticated:
            return False
        return bool(is_system_admin(user) and user.has_perm("delete_course"))

    def get_can_change_status(self, obj) -> bool:
        user = self._current_user()
        if not user or not user.is_authenticated:
            return False
        return bool(is_system_admin(user) and user.has_perm("change_course"))

    def validate_ma_khoa_hoc(self, value: str) -> str:
        clean = (value or "").strip().upper()
        if not clean:
            raise serializers.ValidationError("courses.messages.codeRequired")
        if not COURSE_CODE_REGEX.fullmatch(clean):
            raise serializers.ValidationError("courses.messages.codeInvalid")
        qs = Course.objects.filter(ma_khoa_hoc__iexact=clean)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("courses.messages.codeExists")
        return clean

    def validate_ten(self, value: str) -> str:
        clean = (value or "").strip()
        if not clean:
            raise serializers.ValidationError("courses.messages.nameRequired")
        return clean

    def validate_mo_ta(self, value: str) -> str:
        return (value or "").strip()

    def validate_giang_vien(self, value):
        if value is not None and not value.is_active:
            raise serializers.ValidationError("courses.messages.instructorInvalid")
        return value

    def validate_anh_bia(self, value):
        if value:
            try:
                validate_cover_image(value)
            except DjangoValidationError as exc:
                raise serializers.ValidationError(exc.messages[0])
        return value

    def validate(self, attrs):
        user = self._current_user()
        is_admin = bool(user and is_system_admin(user))
        if self.instance is None and is_admin and not attrs.get("giang_vien"):
            raise serializers.ValidationError({"giang_vien": ["courses.messages.instructorRequired"]})
        return attrs

    def create(self, validated_data):
        validated_data.pop("remove_anh_bia", None)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        remove_cover = validated_data.pop("remove_anh_bia", False)
        new_cover = validated_data.get("anh_bia", serializers.empty)
        old_cover_name = instance.anh_bia.name if instance.anh_bia else ""
        storage = instance.anh_bia.storage if instance.anh_bia else None

        if remove_cover and new_cover is serializers.empty:
            validated_data["anh_bia"] = None

        updated = super().update(instance, validated_data)

        new_cover_name = updated.anh_bia.name if updated.anh_bia else ""
        if old_cover_name and old_cover_name != new_cover_name and storage is not None:
            try:
                storage.delete(old_cover_name)
            except OSError:
                pass
        return updated
