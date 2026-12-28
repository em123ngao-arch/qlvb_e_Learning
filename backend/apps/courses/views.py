from django.db import IntegrityError, transaction
from django.db.models import Count, ProtectedError, Q
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import Employee
from authorization.models import GroupInfo
from authorization.permissions import is_system_admin
from organizations.models import DonVi

from .models import Course, CourseCategory
from .serializers import CourseCategorySerializer, CourseSerializer

BIGINT_MAX = 9223372036854775807


class StandardPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


def _error_response(key: str, code: int):
    return Response({"detail": key, "key": key}, status=code)


def _parse_positive_int(raw: str):
    if not raw or not raw.isdigit():
        return None
    val = int(raw)
    if val < 1 or val > BIGINT_MAX:
        return None
    return val


def visible_courses_queryset(user):
    """Phạm vi khóa học người dùng được phép xem theo SRS v1.2 (dùng chung cho courses & dashboard)."""
    qs = Course.objects.select_related("danh_muc", "don_vi", "giang_vien", "nguoi_tao")
    if not user or not user.is_authenticated:
        return qs.none()
    if is_system_admin(user):
        return qs
    if user.has_perm("add_course") or user.has_perm("change_course"):
        return qs.filter(Q(trang_thai=Course.Status.DANG_MO) | Q(giang_vien=user))
    return qs.filter(trang_thai=Course.Status.DANG_MO)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def category_list_create_view(request):
    if request.method == "GET":
        if not request.user.has_perm("view_course"):
            return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)

        qs = CourseCategory.objects.annotate(course_count=Count("courses")).order_by("thu_tu_hien_thi", "ten", "id")
        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(ten__icontains=search) | Q(mo_ta__icontains=search))

        if request.query_params.get("all", "").lower() == "true":
            return Response(CourseCategorySerializer(qs, many=True).data, status=status.HTTP_200_OK)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(CourseCategorySerializer(page, many=True).data)

    if not (is_system_admin(request.user) and request.user.has_perm("add_course")):
        return _error_response("courses.messages.categoryAdminOnly", status.HTTP_403_FORBIDDEN)

    serializer = CourseCategorySerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def category_detail_view(request, pk):
    if request.method == "GET":
        if not request.user.has_perm("view_course"):
            return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)
    elif request.method in ("PUT", "PATCH"):
        if not (is_system_admin(request.user) and request.user.has_perm("change_course")):
            return _error_response("courses.messages.categoryAdminOnly", status.HTTP_403_FORBIDDEN)
    elif request.method == "DELETE":
        if not (is_system_admin(request.user) and request.user.has_perm("delete_course")):
            return _error_response("courses.messages.categoryAdminOnly", status.HTTP_403_FORBIDDEN)

    category = CourseCategory.objects.annotate(course_count=Count("courses")).filter(pk=pk).first()
    if category is None:
        return _error_response("courses.messages.categoryNotFound", status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        return Response(CourseCategorySerializer(category).data, status=status.HTTP_200_OK)

    if request.method in ("PUT", "PATCH"):
        serializer = CourseCategorySerializer(
            category,
            data=request.data,
            partial=(request.method == "PATCH"),
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if category.courses.exists():
        return _error_response("courses.messages.categoryInUse", status.HTTP_400_BAD_REQUEST)

    try:
        with transaction.atomic():
            category.delete()
    except (ProtectedError, IntegrityError):
        return _error_response("courses.messages.categoryInUse", status.HTTP_400_BAD_REQUEST)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def course_options_view(request):
    """Dữ liệu dropdown tối giản (Danh mục, Đơn vị, Giảng viên) cho bộ lọc và form Khóa học."""
    if not request.user.has_perm("view_course"):
        return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)

    categories = list(
        CourseCategory.objects.order_by("thu_tu_hien_thi", "ten", "id").values("id", "ten", "thu_tu_hien_thi")
    )

    can_see_internal_units = bool(is_system_admin(request.user) or request.user.has_perm("change_donvi"))
    units_qs = DonVi.objects.all() if can_see_internal_units else DonVi.objects.filter(is_public=True)
    units = list(units_qs.order_by("stt_uu_tien", "ten", "id").values("id", "ten"))

    if is_system_admin(request.user):
        teaching_group_ids = list(
            GroupInfo.objects.filter(ma_nhom_quyen__in=["ADMIN", "GV"]).values_list("id", flat=True)
        )
        instructors_qs = (
            Employee.objects.select_related("don_vi")
            .filter(is_active=True, trang_thai=Employee.Status.LAM_VIEC)
            .filter(Q(is_superuser=True) | Q(groups__id__in=teaching_group_ids))
            .distinct()
            .order_by("ho_ten", "username")
        )
    else:
        visible_instructor_ids = set(
            visible_courses_queryset(request.user).values_list("giang_vien_id", flat=True)
        )
        if request.user.has_perm("add_course") or request.user.has_perm("change_course"):
            visible_instructor_ids.add(request.user.id)
        instructors_qs = (
            Employee.objects.select_related("don_vi")
            .filter(id__in=visible_instructor_ids)
            .order_by("ho_ten", "username")
        )

    instructors = [
        {
            "id": emp.id,
            "ho_ten": emp.ho_ten,
            "username": emp.username,
            "don_vi_id": emp.don_vi_id,
            "don_vi_ten": emp.don_vi.ten if emp.don_vi else "",
        }
        for emp in instructors_qs
    ]

    return Response(
        {
            "categories": categories,
            "units": units,
            "instructors": instructors,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def course_list_create_view(request):
    if request.method == "GET":
        if not request.user.has_perm("view_course"):
            return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)

        qs = visible_courses_queryset(request.user).order_by("-updated_at", "-id")

        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(ma_khoa_hoc__icontains=search)
                | Q(ten__icontains=search)
                | Q(mo_ta__icontains=search)
                | Q(giang_vien__ho_ten__icontains=search)
            )

        danh_muc = request.query_params.get("danh_muc", "").strip()
        if danh_muc:
            val = _parse_positive_int(danh_muc)
            if val is None:
                return _error_response("courses.messages.categoryNotFound", status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(danh_muc_id=val)

        don_vi = request.query_params.get("don_vi", "").strip()
        if don_vi:
            val = _parse_positive_int(don_vi)
            if val is None:
                return _error_response("courses.messages.unitNotFound", status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(don_vi_id=val)

        giang_vien = request.query_params.get("giang_vien", "").strip()
        if giang_vien:
            val = _parse_positive_int(giang_vien)
            if val is None:
                return _error_response("courses.messages.instructorInvalid", status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(giang_vien_id=val)

        trang_thai = request.query_params.get("trang_thai", "").strip().upper()
        if trang_thai:
            if trang_thai not in Course.Status.values:
                return _error_response("courses.messages.statusInvalid", status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(trang_thai=trang_thai)

        if request.query_params.get("mine", "").lower() == "true":
            qs = qs.filter(giang_vien=request.user)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request)
        serializer = CourseSerializer(page, many=True, context={"request": request})
        return paginator.get_paginated_response(serializer.data)

    # POST — tạo khóa học
    if not request.user.has_perm("add_course"):
        return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)

    serializer = CourseSerializer(data=request.data, context={"request": request})
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if is_system_admin(request.user):
        save_kwargs = {"nguoi_tao": request.user}
        if not serializer.validated_data.get("trang_thai"):
            save_kwargs["trang_thai"] = Course.Status.NHAP
        course = serializer.save(**save_kwargs)
    else:
        # SRS v1.2: Giảng viên tạo mới luôn bị ép về NHAP và tự gán giang_vien = request.user
        course = serializer.save(
            giang_vien=request.user,
            nguoi_tao=request.user,
            trang_thai=Course.Status.NHAP,
        )

    return Response(CourseSerializer(course, context={"request": request}).data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def course_detail_view(request, pk):
    if request.method == "GET":
        if not request.user.has_perm("view_course"):
            return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)
        course = visible_courses_queryset(request.user).filter(pk=pk).first()
        if course is None:
            return _error_response("courses.messages.notFound", status.HTTP_404_NOT_FOUND)
        return Response(CourseSerializer(course, context={"request": request}).data, status=status.HTTP_200_OK)

    if request.method in ("PUT", "PATCH"):
        if not request.user.has_perm("change_course"):
            return _error_response("courses.messages.permissionDenied", status.HTTP_403_FORBIDDEN)

        course = (
            Course.objects.select_related("danh_muc", "don_vi", "giang_vien", "nguoi_tao")
            .filter(pk=pk)
            .first()
        )
        if course is None:
            return _error_response("courses.messages.notFound", status.HTTP_404_NOT_FOUND)

        is_admin = is_system_admin(request.user)
        if not is_admin:
            if course.giang_vien_id != request.user.id:
                return _error_response("courses.messages.ownerOnlyEdit", status.HTTP_403_FORBIDDEN)

            if "giang_vien" in request.data:
                raw_gv = str(request.data.get("giang_vien") or "").strip()
                if raw_gv and raw_gv != str(course.giang_vien_id):
                    return _error_response("courses.messages.instructorChangeAdminOnly", status.HTTP_403_FORBIDDEN)

            if "trang_thai" in request.data:
                raw_status = str(request.data.get("trang_thai") or "").strip().upper()
                if raw_status and raw_status != course.trang_thai:
                    return _error_response("courses.messages.statusChangeAdminOnly", status.HTTP_403_FORBIDDEN)

        serializer = CourseSerializer(
            course,
            data=request.data,
            partial=(request.method == "PATCH"),
            context={"request": request},
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if is_admin:
            updated = serializer.save()
        else:
            updated = serializer.save(giang_vien=course.giang_vien, trang_thai=course.trang_thai)

        return Response(CourseSerializer(updated, context={"request": request}).data, status=status.HTTP_200_OK)

    # DELETE — chỉ ADMIN có delete_course
    if not (is_system_admin(request.user) and request.user.has_perm("delete_course")):
        return _error_response("courses.messages.deleteAdminOnly", status.HTTP_403_FORBIDDEN)

    course = Course.objects.filter(pk=pk).first()
    if course is None:
        return _error_response("courses.messages.notFound", status.HTTP_404_NOT_FOUND)

    cover_name = course.anh_bia.name if course.anh_bia else ""
    storage = course.anh_bia.storage if course.anh_bia else None

    try:
        with transaction.atomic():
            course.delete()
    except (ProtectedError, IntegrityError):
        return _error_response("courses.messages.courseInUse", status.HTTP_400_BAD_REQUEST)

    if cover_name and storage is not None:
        try:
            storage.delete(cover_name)
        except OSError:
            pass

    return Response(status=status.HTTP_204_NO_CONTENT)
