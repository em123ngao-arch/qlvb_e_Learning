from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.models import update_last_login
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from authorization.permissions import is_system_admin
from .serializers import ChangePasswordSerializer


def _build_user_payload(user):
    full_name = user.ho_ten or user.username
    department = user.don_vi.ten if user.don_vi_id else "Phòng Quản trị"
    position = user.chuc_vu.name if user.chuc_vu_id else ("Quản trị viên" if user.is_superuser else "Chuyên viên")
    date_joined_str = user.created_at.strftime("%Y-%m-%d") if user.created_at else ""
    user_don_vi_id = getattr(user, "don_vi_id", None)
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email or "",
        "fullName": full_name,
        "unit": department,
        "donViId": user_don_vi_id,
        "roleTitle": position,
        "dateJoined": date_joined_str,
        "full_name": full_name,
        "department": department,
        "don_vi_id": user_don_vi_id,
        "position": position,
        "role": "admin" if is_system_admin(user) else "staff",
        "phone": user.sdt or "",
        "birthday": user.ngay_sinh.isoformat() if user.ngay_sinh else None,
    }


def _find_user_by_identifier(identifier: str):
    cleaned = str(identifier or "").strip()
    if not cleaned:
        return None
    UserModel = get_user_model()
    user = UserModel.objects.filter(username=cleaned).first()
    if user is not None:
        return user
    if "@" in cleaned:
        matches = list(UserModel.objects.filter(email__iexact=cleaned)[:2])
        if len(matches) == 1:
            return matches[0]
    return None


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    username_or_email = str(request.data.get("username") or "").strip()
    password = str(request.data.get("password") or "")

    if not username_or_email or not password:
        return Response(
            {"error": "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    matched = _find_user_by_identifier(username_or_email)
    if matched and not matched.is_active:
        return Response(
            {"error": "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên."},
            status=status.HTTP_403_FORBIDDEN,
        )

    auth_username = matched.username if matched else username_or_email
    user = authenticate(request=request, username=auth_username, password=password)
    if user is None:
        return Response(
            {"error": "Tên đăng nhập hoặc mật khẩu không chính xác."},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    if not user.is_active:
        return Response(
            {"error": "Tài khoản đã bị vô hiệu hóa."},
            status=status.HTTP_403_FORBIDDEN,
        )

    update_last_login(None, user)
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "success": True,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": _build_user_payload(user),
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def profile_view(request):
    user = request.user
    if request.method == "GET":
        return Response({"success": True, "user": _build_user_payload(user)}, status=status.HTTP_200_OK)

    allowed = {"sdt", "email"}
    disallowed = set(request.data.keys()) - allowed
    if disallowed:
        return Response({"detail": "roles.messages.permissionDenied"}, status=status.HTTP_403_FORBIDDEN)

    from .serializers import EmployeeUpdateSerializer

    serializer = EmployeeUpdateSerializer(user, data=request.data, partial=True, context={"request": request})
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response({"success": True, "user": _build_user_payload(user)}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    serializer = ChangePasswordSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    user = request.user
    if not user.check_password(serializer.validated_data["old_password"]):
        return Response(
            {"detail": "Mật khẩu hiện tại không chính xác."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    new_password = serializer.validated_data["new_password"]
    try:
        validate_password(new_password, user=user)
    except ValidationError as exc:
        return Response({"detail": "; ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save(update_fields=["password"])
    return Response({"success": True, "message": "Đổi mật khẩu thành công."}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_password_view(request):
    password = str(request.data.get("password") or "")
    valid = bool(password and request.user.check_password(password))
    return Response({"success": valid, "valid": valid}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([AllowAny])
def logout_view(request):
    refresh_token = request.data.get("refresh")
    if refresh_token:
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            pass
    return Response({"success": True, "message": "Đã đăng xuất."}, status=status.HTTP_200_OK)
