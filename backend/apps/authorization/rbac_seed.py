"""Seed dữ liệu RBAC chuẩn cho hệ thống E-Learning."""

# (name, codename, module_ten, app_label, model_name)
STANDARD_PERMISSIONS = [
    # Đơn vị & Phòng ban
    ("Xem danh sách đơn vị, phòng ban", "view_donvi", "Đơn vị & Phòng ban", "organizations", "donvi"),
    ("Thêm đơn vị, phòng ban", "add_donvi", "Đơn vị & Phòng ban", "organizations", "donvi"),
    ("Sửa đơn vị, phòng ban", "change_donvi", "Đơn vị & Phòng ban", "organizations", "donvi"),
    ("Xóa đơn vị, phòng ban", "delete_donvi", "Đơn vị & Phòng ban", "organizations", "donvi"),
    ("Xuất danh bạ đơn vị Excel", "export_donvi", "Đơn vị & Phòng ban", "organizations", "donvi"),
    # Chức vụ
    ("Xem danh mục chức vụ", "view_chucvu", "Chức vụ", "accounts", "position"),
    ("Thêm chức vụ", "add_chucvu", "Chức vụ", "accounts", "position"),
    ("Sửa chức vụ", "change_chucvu", "Chức vụ", "accounts", "position"),
    ("Xóa chức vụ", "delete_chucvu", "Chức vụ", "accounts", "position"),
    ("Import danh mục chức vụ Excel", "import_chucvu", "Chức vụ", "accounts", "position"),
    # Cán bộ nhân viên
    ("Xem danh sách CBNV", "view_list_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Xem đầy đủ thông tin CBNV (nhóm quyền, chi tiết)", "view_full_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Thêm CBNV", "add_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Sửa toàn bộ thông tin CBNV", "change_full_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Tự sửa thông tin cá nhân", "change_self_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Xóa CBNV", "delete_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Đặt lại mật khẩu CBNV", "approve_password_reset_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Import CBNV từ Excel", "import_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    ("Xuất danh sách CBNV Excel", "export_cbnv", "Cán bộ nhân viên", "accounts", "employee"),
    # Phân quyền
    ("Xem danh sách nhóm quyền", "view_nhomquyen", "Phân quyền", "auth", "group"),
    ("Thêm nhóm quyền", "add_nhomquyen", "Phân quyền", "auth", "group"),
    ("Sửa nhóm quyền", "change_nhomquyen", "Phân quyền", "auth", "group"),
    ("Xóa nhóm quyền", "delete_nhomquyen", "Phân quyền", "auth", "group"),
    # Giai đoạn 2: Khóa học & Danh mục
    ("Xem khóa học & danh mục", "view_course", "Khóa học & Danh mục", "authorization", "permissioninfo"),
    ("Tạo khóa học & danh mục", "add_course", "Khóa học & Danh mục", "authorization", "permissioninfo"),
    ("Chỉnh sửa khóa học & danh mục", "change_course", "Khóa học & Danh mục", "authorization", "permissioninfo"),
    ("Xóa khóa học & danh mục", "delete_course", "Khóa học & Danh mục", "authorization", "permissioninfo"),
    # Giai đoạn 2: Bài giảng & Chương mục
    ("Xem chương mục & bài giảng", "view_lesson", "Bài giảng & Chương mục", "authorization", "permissioninfo"),
    ("Thêm chương mục & bài giảng", "add_lesson", "Bài giảng & Chương mục", "authorization", "permissioninfo"),
    ("Chỉnh sửa chương mục & bài giảng", "change_lesson", "Bài giảng & Chương mục", "authorization", "permissioninfo"),
    ("Xóa chương mục & bài giảng", "delete_lesson", "Bài giảng & Chương mục", "authorization", "permissioninfo"),
    # Giai đoạn 2: Ghi danh & Tiến độ
    ("Xem danh sách ghi danh & tiến độ", "view_enrollment", "Ghi danh & Tiến độ", "authorization", "permissioninfo"),
    ("Đăng ký / gán ghi danh khóa học", "add_enrollment", "Ghi danh & Tiến độ", "authorization", "permissioninfo"),
    ("Phê duyệt ghi danh học viên", "approve_enrollment", "Ghi danh & Tiến độ", "authorization", "permissioninfo"),
    ("Hủy / xóa ghi danh học viên", "delete_enrollment", "Ghi danh & Tiến độ", "authorization", "permissioninfo"),
    # Giai đoạn 2: Kiểm tra & Đánh giá
    ("Quản lý ngân hàng câu hỏi & bài kiểm tra", "manage_quiz", "Kiểm tra & Đánh giá", "authorization", "permissioninfo"),
    ("Xem bảng điểm & xuất kết quả kiểm tra", "view_quiz_scores", "Kiểm tra & Đánh giá", "authorization", "permissioninfo"),
    ("Làm bài kiểm tra trực tuyến", "take_quiz", "Kiểm tra & Đánh giá", "authorization", "permissioninfo"),
]

# Nhóm quyền chuẩn: (name, ma_nhom_quyen)
STANDARD_GROUPS = [
    ("Quản trị hệ thống", "ADMIN"),
    ("Giảng viên", "GV"),
    ("Học viên / Chuyên viên", "HV"),
]

ALL_CODENAMES = [item[1] for item in STANDARD_PERMISSIONS]

GROUP_PERMISSION_MAP = {
    "ADMIN": ALL_CODENAMES,
    "GV": [
        "view_donvi", "export_donvi",
        "view_chucvu",
        "view_list_cbnv", "change_self_cbnv",
        "view_course", "add_course", "change_course",
        "view_lesson", "add_lesson", "change_lesson", "delete_lesson",
        "view_enrollment",
        "manage_quiz", "view_quiz_scores",
    ],
    "HV": [
        "view_donvi",
        "view_chucvu",
        "view_list_cbnv", "change_self_cbnv",
        "view_course",
        "view_lesson",
        "view_enrollment", "add_enrollment",
        "take_quiz",
    ],
}


def sync_rbac_data(apps=None, schema_editor=None):
    """Idempotent sync các quyền theo module_ten và nhóm quyền chuẩn vào PostgreSQL."""
    from django.db import connection

    conn = schema_editor.connection if schema_editor is not None else connection
    if apps is not None:
        ContentType = apps.get_model("contenttypes", "ContentType")
        Permission = apps.get_model("auth", "Permission")
        Group = apps.get_model("auth", "Group")
    else:
        from django.contrib.auth.models import Group, Permission
        from django.contrib.contenttypes.models import ContentType

    perm_by_code = {}
    with conn.cursor() as cursor:
        for name, codename, module_ten, app_label, model_name in STANDARD_PERMISSIONS:
            ct, _ = ContentType.objects.get_or_create(app_label=app_label, model=model_name)
            perm = Permission.objects.filter(codename=codename, content_type=ct).first()
            if perm is None:
                perm = Permission.objects.filter(codename=codename).first()
            if perm is None:
                perm = Permission.objects.create(
                    name=name,
                    codename=codename,
                    content_type=ct,
                )
            else:
                if perm.name != name or perm.content_type_id != ct.id:
                    perm.name = name
                    perm.content_type = ct
                    perm.save(update_fields=["name", "content_type"])
            cursor.execute(
                "UPDATE auth_permission SET module_ten = %s WHERE id = %s",
                [module_ten, perm.id],
            )
            perm_by_code[codename] = perm

        for group_name, code in STANDARD_GROUPS:
            cursor.execute(
                "SELECT id FROM auth_group WHERE ma_nhom_quyen = %s",
                [code],
            )
            row = cursor.fetchone()
            if row:
                group = Group.objects.get(pk=row[0])
                if group.name != group_name:
                    group.name = group_name
                    group.save(update_fields=["name"])
            else:
                group, _ = Group.objects.get_or_create(name=group_name)
                cursor.execute(
                    "UPDATE auth_group SET ma_nhom_quyen = %s WHERE id = %s",
                    [code, group.id],
                )
            target_perms = [perm_by_code[c] for c in GROUP_PERMISSION_MAP[code] if c in perm_by_code]
            group.permissions.set(target_perms)
