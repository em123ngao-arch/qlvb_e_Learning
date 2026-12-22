"""API ViewSets cho phân hệ Quản lý Cán bộ Nhân viên (CBNV)."""
from django.contrib.auth.models import Group
from django.db import transaction
from django.db.models import Prefetch, ProtectedError, Q, RestrictedError
from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from authorization.permissions import is_system_admin, require_permission
from .excel_cbnv import export_cbnv_to_excel, generate_cbnv_template, import_cbnv_from_excel
from .models import Employee, EmployeeAssignment, EmployeePasswordResetAudit
from .permissions import CanChangeEmployeePermission, CanViewGroupPermission, IsEmployeeAdminOnly
from .serializers import (
    EmployeeAdminPasswordChangeSerializer,
    EmployeeCreateSerializer,
    EmployeeSerializer,
    EmployeeUpdateSerializer,
    GroupSimpleSerializer,
)

SAFE_ORDERING_FIELDS = {
    "ho_ten", "-ho_ten",
    "username", "-username",
    "email", "-email",
    "created_at", "-created_at",
    "don_vi__stt_uu_tien", "-don_vi__stt_uu_tien",
    "chuc_vu__display_order", "-chuc_vu__display_order",
    "id", "-id",
}
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


class StandardEmployeePagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class GroupViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Group.objects.all().order_by("name")
    serializer_class = GroupSimpleSerializer
    permission_classes = [IsAuthenticated, CanViewGroupPermission]

    def list(self, request, *args, **kwargs):
        serializer = self.get_serializer(self.get_queryset(), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class EmployeeViewSet(viewsets.ModelViewSet):
    pagination_class = StandardEmployeePagination

    def get_permissions(self):
        if self.action in ["list", "retrieve", "template"]:
            permission_classes = [IsAuthenticated, require_permission("view_list_cbnv")]
        elif self.action == "export":
            permission_classes = [IsAuthenticated, require_permission("export_cbnv")]
        elif self.action == "create":
            permission_classes = [IsAuthenticated, IsEmployeeAdminOnly, require_permission("add_cbnv")]
        elif self.action in ["update", "partial_update"]:
            permission_classes = [IsAuthenticated, CanChangeEmployeePermission]
        elif self.action == "change_password":
            permission_classes = [IsAuthenticated, IsEmployeeAdminOnly, require_permission("approve_password_reset_cbnv")]
        elif self.action == "destroy":
            permission_classes = [IsAuthenticated, IsEmployeeAdminOnly, require_permission("delete_cbnv")]
        elif self.action == "import_excel":
            permission_classes = [IsAuthenticated, IsEmployeeAdminOnly, require_permission("import_cbnv")]
        else:
            permission_classes = [IsAuthenticated]
        return [perm() for perm in permission_classes]

    def get_queryset(self):
        queryset = (
            Employee.objects.select_related("don_vi__khoi", "chuc_vu")
            .prefetch_related(
                "groups",
                Prefetch(
                    "assignments",
                    queryset=EmployeeAssignment.objects.select_related("don_vi__khoi", "chuc_vu").order_by("id"),
                ),
            )
            .all()
        )

        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(ho_ten__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(sdt__icontains=search)
            )

        for param_name in ("don_vi_id", "khoi_id", "chuc_vu_id"):
            val = self.request.query_params.get(param_name)
            if val is not None and val != "":
                try:
                    int(val)
                except ValueError:
                    raise ValidationError({"detail": "employees.messages.invalidFilterParam"})

        don_vi_id = self.request.query_params.get("don_vi_id")
        if don_vi_id:
            queryset = queryset.filter(
                Q(don_vi_id=don_vi_id) | Q(assignments__don_vi_id=don_vi_id)
            ).distinct()

        khoi_id = self.request.query_params.get("khoi_id")
        if khoi_id:
            queryset = queryset.filter(don_vi__khoi_id=khoi_id)

        chuc_vu_id = self.request.query_params.get("chuc_vu_id")
        if chuc_vu_id:
            queryset = queryset.filter(chuc_vu_id=chuc_vu_id)

        trang_thai = self.request.query_params.get("trang_thai")
        if trang_thai is not None and trang_thai != "":
            if trang_thai not in Employee.Status.values:
                raise ValidationError({"detail": "employees.messages.invalidFilterParam"})
            queryset = queryset.filter(trang_thai=trang_thai)

        is_public = self.request.query_params.get("is_public")
        if is_public is not None and is_public != "":
            queryset = queryset.filter(is_public=(is_public.lower() in ["true", "1"]))

        ordering = self.request.query_params.get("ordering")
        if ordering:
            if ordering not in SAFE_ORDERING_FIELDS:
                raise ValidationError({"detail": "employees.messages.invalidOrdering"})
            queryset = queryset.order_by(ordering)
        else:
            queryset = queryset.order_by("don_vi__stt_uu_tien", "chuc_vu__display_order", "ho_ten", "id")

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        if request.query_params.get("all", "").lower() == "true":
            return Response(EmployeeSerializer(queryset, many=True, context={"request": request}).data)
        page = self.paginate_queryset(queryset)
        if page is not None:
            return self.get_paginated_response(
                EmployeeSerializer(page, many=True, context={"request": request}).data
            )
        return Response(EmployeeSerializer(queryset, many=True, context={"request": request}).data)

    def retrieve(self, request, *args, **kwargs):
        return Response(EmployeeSerializer(self.get_object(), context={"request": request}).data)

    def create(self, request, *args, **kwargs):
        if not isinstance(request.data, dict):
            return Response({"detail": "employees.messages.invalidDataFormat"}, status=status.HTTP_400_BAD_REQUEST)
        serializer = EmployeeCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        employee = serializer.save()
        return Response(EmployeeSerializer(employee, context={"request": request}).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        if not isinstance(request.data, dict):
            return Response({"detail": "employees.messages.invalidDataFormat"}, status=status.HTTP_400_BAD_REQUEST)

        instance = self.get_object()
        user = request.user

        if not is_system_admin(user):
            allowed_self_fields = {"sdt", "email", "ngay_sinh"}
            if set(request.data.keys()) - allowed_self_fields:
                return Response({"detail": "roles.messages.permissionDenied"}, status=status.HTTP_403_FORBIDDEN)

        new_status = request.data.get("trang_thai")
        raw_is_active = request.data.get("is_active")
        parsed_is_active = None
        if isinstance(raw_is_active, bool):
            parsed_is_active = raw_is_active
        elif isinstance(raw_is_active, str) and raw_is_active.strip().lower() in ("false", "0"):
            parsed_is_active = False

        if new_status == Employee.Status.NGHI_VIEC or parsed_is_active is False:
            if instance.id == user.id:
                return Response({"detail": "employees.messages.cannotDeactivateSelf"}, status=status.HTTP_400_BAD_REQUEST)
            if instance.is_superuser and not user.is_superuser:
                return Response({"detail": "employees.messages.cannotDeactivateSuperuser"}, status=status.HTTP_403_FORBIDDEN)
            if instance.is_superuser:
                other_active = (
                    Employee.objects.filter(is_superuser=True, is_active=True)
                    .exclude(trang_thai=Employee.Status.NGHI_VIEC)
                    .exclude(id=instance.id)
                )
                if not other_active.exists():
                    return Response(
                        {"detail": "employees.messages.cannotDeactivateLastSuperuser"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        serializer = EmployeeUpdateSerializer(
            instance, data=request.data, partial=partial, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EmployeeSerializer(updated, context={"request": request}).data, status=status.HTTP_200_OK)

    def partial_update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    @action(detail=True, methods=["post"], url_path="change-password")
    def change_password(self, request, pk=None):
        employee = self.get_object()
        if employee.is_superuser and not request.user.is_superuser:
            return Response({"detail": "roles.messages.permissionDenied"}, status=status.HTTP_403_FORBIDDEN)
        serializer = EmployeeAdminPasswordChangeSerializer(data=request.data, context={"employee": employee})
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            employee.set_password(serializer.validated_data["new_password"])
            employee.save(update_fields=["password"])
            EmployeePasswordResetAudit.objects.create(
                actor=request.user,
                target=employee,
                actor_username=request.user.get_username(),
                target_username=employee.get_username(),
                reason_code=serializer.validated_data["reason_code"],
                reason_detail=serializer.validated_data["reason_detail"],
            )
        return Response({"detail": "employees.messages.passwordChangeSuccess"}, status=status.HTTP_200_OK)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        user = request.user

        password = request.data.get("password") if isinstance(request.data, dict) else None
        if not password or not user.check_password(str(password)):
            return Response({"detail": "employees.messages.invalidPassword"}, status=status.HTTP_400_BAD_REQUEST)

        if instance.id == user.id:
            return Response({"detail": "employees.messages.cannotDeleteSelf"}, status=status.HTTP_400_BAD_REQUEST)
        if instance.is_superuser and not user.is_superuser:
            return Response({"detail": "employees.messages.cannotDeleteSuperuser"}, status=status.HTTP_403_FORBIDDEN)
        if instance.is_superuser:
            other_active = (
                Employee.objects.filter(is_superuser=True, is_active=True)
                .exclude(trang_thai=Employee.Status.NGHI_VIEC)
                .exclude(id=instance.id)
            )
            if not other_active.exists():
                return Response({"detail": "employees.messages.cannotDeleteLastSuperuser"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                instance.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except (ProtectedError, RestrictedError):
            return Response({"detail": "employees.messages.cannotDeleteProtected"}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=["get"], url_path="template")
    def template(self, request):
        response = HttpResponse(generate_cbnv_template().getvalue(), content_type=XLSX)
        response["Content-Disposition"] = 'attachment; filename="mau_import_cbnv.xlsx"'
        return response

    @action(detail=False, methods=["post"], url_path="import", parser_classes=[MultiPartParser, FormParser])
    def import_excel(self, request):
        upload = request.FILES.get("file")
        if not upload:
            return Response({"detail": "employees.import.fileRequired"}, status=status.HTTP_400_BAD_REQUEST)
        if not upload.name.lower().endswith(".xlsx"):
            return Response({"detail": "employees.import.invalidFile"}, status=status.HTTP_400_BAD_REQUEST)
        result = import_cbnv_from_excel(upload)
        http_status = status.HTTP_200_OK if result.get("success") else status.HTTP_400_BAD_REQUEST
        return Response(result, status=http_status)

    @action(detail=False, methods=["get"], url_path="export")
    def export(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        response = HttpResponse(export_cbnv_to_excel(queryset).getvalue(), content_type=XLSX)
        response["Content-Disposition"] = 'attachment; filename="danh_sach_cbnv.xlsx"'
        return response
