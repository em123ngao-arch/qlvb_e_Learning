from django.db.models import Count, Q
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import Employee, Position
from accounts.serializers import EmployeeSerializer
from courses.views import visible_courses_queryset
from organizations.models import DonVi, KhoiKhuVuc


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_overview_view(request):
    """Tổng quan hệ thống E-Learning Giai đoạn 1 (Nhân sự, Phòng ban, Chức vụ, Khung khóa học)."""
    can_manage_units = bool(request.user.is_superuser or request.user.has_perm("change_donvi"))
    can_manage_positions = bool(request.user.is_superuser or request.user.has_perm("change_chucvu"))

    units_qs = DonVi.objects.all() if can_manage_units else DonVi.objects.filter(is_public=True)
    positions_qs = Position.objects.all() if can_manage_positions else Position.objects.filter(is_public=True)
    active_employees_qs = Employee.objects.filter(trang_thai=Employee.Status.LAM_VIEC, is_active=True)

    employees_by_unit = list(
        units_qs.annotate(
            staffCount=Count(
                "employees",
                filter=Q(
                    employees__trang_thai=Employee.Status.LAM_VIEC,
                    employees__is_active=True,
                ),
            )
        )
        .order_by("stt_uu_tien", "ten")[:8]
        .values("id", "ten", "staffCount")
    )

    recent_employees_qs = (
        Employee.objects.select_related("don_vi__khoi", "chuc_vu")
        .prefetch_related("groups", "assignments__don_vi__khoi", "assignments__chuc_vu")
        .order_by("-created_at", "-id")[:5]
    )
    recent_employees = EmployeeSerializer(recent_employees_qs, many=True, context={"request": request}).data
    visible_courses_count = visible_courses_queryset(request.user).count()

    return Response(
        {
            "kpis": {
                "totalEmployees": active_employees_qs.count(),
                "totalUnits": units_qs.count(),
                "totalRegions": KhoiKhuVuc.objects.count(),
                "totalPositions": positions_qs.count(),
                "totalCourses": visible_courses_count,
            },
            "employeesByUnit": [
                {"id": item["id"], "name": item["ten"], "count": item["staffCount"]}
                for item in employees_by_unit
            ],
            "recentEmployees": recent_employees,
        },
        status=status.HTTP_200_OK,
    )
