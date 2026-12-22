from django.db import IntegrityError, transaction
from django.db.models import ProtectedError, Q
from django.http import HttpResponse
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response

from .directory_export import build_directory_workbook
from .excel_i18n import get_excel_translations
from .models import DonVi, KhoiKhuVuc
from .serializers import DonViSerializer, KhoiKhuVucSerializer

MAX_SELECTED_IDS = 500
BIGINT_MAX = 9223372036854775807

LIST_REQUIRED_PERM = {"GET": "view_donvi", "POST": "add_donvi"}
DETAIL_REQUIRED_PERM = {
    "GET": "view_donvi",
    "PUT": "change_donvi",
    "PATCH": "change_donvi",
    "DELETE": "delete_donvi",
}


def _permission_denied():
    key = "organizations.messages.permissionDenied"
    return Response({"detail": key, "key": key}, status=status.HTTP_403_FORBIDDEN)


def _invalid_region_filter(region_id):
    if region_id and (not region_id.isdigit() or int(region_id) > BIGINT_MAX):
        return Response(
            {"detail": "organizations.messages.regionNotFound", "key": "organizations.messages.regionNotFound"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return None


def _parse_id_list(raw, error_key):
    if raw is None or not raw.strip():
        return [], None
    parts = [part.strip() for part in raw.split(",")]
    if len(parts) > MAX_SELECTED_IDS or any(not part.isdigit() or int(part) > BIGINT_MAX for part in parts):
        return None, Response({"detail": error_key, "key": error_key}, status=status.HTTP_400_BAD_REQUEST)
    return sorted({int(part) for part in parts}), None


def _can_see_internal_units(user) -> bool:
    return bool(user.is_superuser or user.has_perm("change_donvi"))


def _visible_units(user):
    queryset = DonVi.objects.select_related("khoi").order_by("stt_uu_tien", "ten", "id")
    if not _can_see_internal_units(user):
        queryset = queryset.filter(is_public=True)
    return queryset


class StandardPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class CanExportUnits(BasePermission):
    message = "organizations.messages.exportPermissionDenied"

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_superuser or request.user.has_perm("export_donvi"))
        )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def region_list_create_view(request):
    if not request.user.has_perm(LIST_REQUIRED_PERM[request.method]):
        return _permission_denied()

    if request.method == "GET":
        queryset = KhoiKhuVuc.objects.all().order_by("thu_tu_hien_thi", "ten", "id")
        search_query = request.query_params.get("search", "").strip()
        if search_query:
            queryset = queryset.filter(ten__icontains=search_query)

        if request.query_params.get("all", "").lower() == "true":
            return Response(KhoiKhuVucSerializer(queryset, many=True).data, status=status.HTTP_200_OK)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        return paginator.get_paginated_response(KhoiKhuVucSerializer(page, many=True).data)

    serializer = KhoiKhuVucSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def region_detail_view(request, pk):
    if not request.user.has_perm(DETAIL_REQUIRED_PERM[request.method]):
        return _permission_denied()

    try:
        region = KhoiKhuVuc.objects.get(pk=pk)
    except KhoiKhuVuc.DoesNotExist:
        return Response(
            {"detail": "organizations.messages.regionNotFound", "key": "organizations.messages.regionNotFound"},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(KhoiKhuVucSerializer(region).data, status=status.HTTP_200_OK)

    if request.method in ["PUT", "PATCH"]:
        serializer = KhoiKhuVucSerializer(region, data=request.data, partial=(request.method == "PATCH"))
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if region.don_vi_list.exists():
        return Response(
            {"detail": "organizations.messages.regionHasUnits", "key": "organizations.messages.regionHasUnits"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        with transaction.atomic():
            region.delete()
    except (ProtectedError, IntegrityError):
        return Response(
            {"detail": "organizations.messages.regionHasUnits", "key": "organizations.messages.regionHasUnits"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def unit_list_create_view(request):
    if not request.user.has_perm(LIST_REQUIRED_PERM[request.method]):
        return _permission_denied()

    if request.method == "GET":
        queryset = _visible_units(request.user)
        region_id = request.query_params.get("region_id", "").strip()
        if region_id:
            err = _invalid_region_filter(region_id)
            if err:
                return err
            queryset = queryset.filter(khoi_id=int(region_id))

        search = request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(ten__icontains=search)
                | Q(dien_thoai__icontains=search)
                | Q(email__icontains=search)
                | Q(dia_chi__icontains=search)
            )

        if request.query_params.get("all", "").lower() == "true":
            return Response(DonViSerializer(queryset, many=True).data, status=status.HTTP_200_OK)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request)
        return paginator.get_paginated_response(DonViSerializer(page, many=True).data)

    serializer = DonViSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def unit_detail_view(request, pk):
    if not request.user.has_perm(DETAIL_REQUIRED_PERM[request.method]):
        return _permission_denied()

    unit = _visible_units(request.user).filter(pk=pk).first()
    if unit is None:
        return Response(
            {"detail": "organizations.messages.unitNotFound", "key": "organizations.messages.unitNotFound"},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        return Response(DonViSerializer(unit).data, status=status.HTTP_200_OK)

    if request.method in ["PUT", "PATCH"]:
        serializer = DonViSerializer(unit, data=request.data, partial=(request.method == "PATCH"))
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if unit.employees.exists() or unit.employee_assignments.exists():
        return Response(
            {"detail": "organizations.messages.unitInUse", "key": "organizations.messages.unitInUse"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        with transaction.atomic():
            unit.delete()
    except (ProtectedError, IntegrityError):
        return Response(
            {"detail": "organizations.messages.unitInUse", "key": "organizations.messages.unitInUse"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([CanExportUnits])
def unit_export_excel_view(request):
    queryset = _visible_units(request.user)
    region_id = request.query_params.get("region_id", "").strip()
    unit_id = request.query_params.get("unit_id", "").strip()
    search = request.query_params.get("search", "").strip()
    region_ids, err = _parse_id_list(request.query_params.get("region_ids"), "organizations.messages.regionNotFound")
    if err:
        return err
    unit_ids, err = _parse_id_list(request.query_params.get("unit_ids"), "organizations.messages.unitNotFound")
    if err:
        return err

    if region_ids or unit_ids:
        queryset = queryset.filter(Q(khoi_id__in=region_ids) | Q(id__in=unit_ids))
    else:
        if region_id:
            err = _invalid_region_filter(region_id)
            if err:
                return err
            queryset = queryset.filter(khoi_id=int(region_id))
        if unit_id:
            if not unit_id.isdigit() or int(unit_id) > BIGINT_MAX:
                return Response(
                    {"detail": "organizations.messages.unitNotFound", "key": "organizations.messages.unitNotFound"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            queryset = queryset.filter(id=int(unit_id))
        if search:
            queryset = queryset.filter(
                Q(ten__icontains=search)
                | Q(dien_thoai__icontains=search)
                | Q(email__icontains=search)
                | Q(dia_chi__icontains=search)
            )

    lang = request.query_params.get("lang", "vi")
    i18n = get_excel_translations(lang)
    content, _ = build_directory_workbook(queryset, request.user, i18n)
    response = HttpResponse(
        content,
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = 'attachment; filename="danh_ba_don_vi.xlsx"'
    return response
