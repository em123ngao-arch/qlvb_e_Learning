import datetime
import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Employee, Position
from accounts.standard_positions import ADMIN_POSITION, STANDARD_POSITIONS
from authorization.models import GroupInfo
from authorization.rbac_seed import sync_rbac_data
from courses.models import Course, CourseCategory
from organizations.models import DonVi, KhoiKhuVuc

KHOI_DATA = [
    ("BAN GIÁM HIỆU", 1),
    ("KHỐI PHÒNG BAN CHỨC NĂNG", 2),
    ("KHỐI GIẢNG DẠY & ĐÀO TẠO", 3),
]

DONVI_DATA = [
    ("BAN GIÁM HIỆU", "Ban Giám hiệu", "Tầng 2 - Nhà A, Cơ sở chính", "02838221001", "bgh@itc.edu.vn"),
    ("KHỐI PHÒNG BAN CHỨC NĂNG", "Phòng Quản trị Hệ thống", "Phòng A102 - Nhà A", "02838221002", "quantri@itc.edu.vn"),
    ("KHỐI PHÒNG BAN CHỨC NĂNG", "Phòng Đào tạo", "Phòng A105 - Nhà A", "02838221003", "daotao@itc.edu.vn"),
    ("KHỐI PHÒNG BAN CHỨC NĂNG", "Phòng Công nghệ Thông tin", "Phòng B201 - Nhà B", "02838221004", "cntt@itc.edu.vn"),
    ("KHỐI GIẢNG DẠY & ĐÀO TẠO", "Khoa Công nghệ Thông tin", "Tầng 3 - Nhà B", "02838221005", "khoacntt@itc.edu.vn"),
    ("KHỐI GIẢNG DẠY & ĐÀO TẠO", "Khoa Kinh tế & Quản trị", "Tầng 4 - Nhà B", "02838221006", "khoakt@itc.edu.vn"),
    ("KHỐI GIẢNG DẠY & ĐÀO TẠO", "Trung tâm E-Learning", "Tầng 5 - Nhà B", "02838221007", "elearning@itc.edu.vn"),
]


class Command(BaseCommand):
    help = "Khởi tạo dữ liệu chuẩn E-Learning (Khối, Đơn vị, Chức vụ, RBAC, tài khoản mẫu)."

    def add_arguments(self, parser):
        parser.add_argument("--demo-data", action="store_true", help="Tạo thêm các tài khoản mẫu Giảng viên, Học viên.")

    def handle(self, *args, **options):
        admin_password = os.getenv("ADMIN_PASSWORD", "").strip() or ("Admin@123456" if settings.DEBUG else "")
        demo_password = os.getenv("DEMO_PASSWORD", "").strip() or ("Demo@123456" if settings.DEBUG else "")
        if not admin_password:
            raise RuntimeError("Thiếu biến môi trường ADMIN_PASSWORD.")

        with transaction.atomic():
            # 1. Sync RBAC permissions & standard groups
            sync_rbac_data()
            self.stdout.write(self.style.SUCCESS(" [OK] RBAC permissions & groups synced."))

            # 2. Seed Positions
            pos_map = {}
            for order, pos_name in STANDARD_POSITIONS:
                pos = Position.objects.filter(name__iexact=pos_name).first()
                if pos is None:
                    while Position.objects.filter(display_order=order).exists():
                        order = Position.get_next_display_order()
                    pos = Position.objects.create(display_order=order, name=pos_name, is_public=True)
                pos_map[pos_name] = pos
            self.stdout.write(self.style.SUCCESS(f" [OK] Standard positions ready ({len(pos_map)})."))

            # 3. Seed Regions (Khối) & Units (Đơn vị)
            khoi_map = {}
            for khoi_name, order in KHOI_DATA:
                khoi, _ = KhoiKhuVuc.objects.get_or_create(
                    ten=khoi_name,
                    defaults={"thu_tu_hien_thi": order},
                )
                khoi_map[khoi_name] = khoi

            donvi_map = {}
            next_stt = (DonVi.objects.order_by("-stt_uu_tien").values_list("stt_uu_tien", flat=True).first() or 0) + 1
            for khoi_name, unit_name, addr, phone, email in DONVI_DATA:
                khoi = khoi_map[khoi_name]
                dv = DonVi.objects.filter(khoi=khoi, ten__iexact=unit_name).first()
                if dv is None:
                    while DonVi.objects.filter(stt_uu_tien=next_stt).exists():
                        next_stt += 1
                    dv = DonVi.objects.create(
                        khoi=khoi,
                        stt_uu_tien=next_stt,
                        ten=unit_name,
                        dia_chi=addr,
                        dien_thoai=phone,
                        email=email,
                        is_public=True,
                    )
                    next_stt += 1
                donvi_map[unit_name] = dv
            self.stdout.write(self.style.SUCCESS(f" [OK] Organizations ready ({len(donvi_map)} units)."))

            # 4. Seed Admin user
            UserModel = get_user_model()
            admin_user = UserModel.objects.filter(username="admin").first()
            admin_unit = donvi_map["Phòng Quản trị Hệ thống"]
            admin_pos = pos_map[ADMIN_POSITION]
            if admin_user is None:
                admin_user = UserModel.objects.create_superuser(
                    username="admin",
                    password=admin_password,
                    email="admin@itc.edu.vn",
                    ho_ten="Quản Trị Viên Hệ Thống",
                    ngay_sinh=datetime.date(1990, 1, 1),
                    chuc_vu=admin_pos,
                    chuc_danh="Quản trị hệ thống E-Learning",
                    don_vi=admin_unit,
                    sdt="0901000001",
                )
            admin_group_id = GroupInfo.objects.filter(ma_nhom_quyen="ADMIN").values_list("id", flat=True).first()
            if admin_group_id:
                admin_user.groups.add(Group.objects.get(pk=admin_group_id))
            self.stdout.write(self.style.SUCCESS(" [OK] Admin account ready (username: admin)."))

            # 5. Optional demo accounts & sample E-Learning courses
            if options["demo_data"] and demo_password:
                demos = [
                    ("giangvien_demo", "Trần Thị Lan Anh", "Giảng viên", "Khoa Công nghệ Thông tin", "0901000003", "GV", datetime.date(1992, 8, 20)),
                    ("hocvien_demo", "Lê Hoàng Minh", "Học viên", "Trung tâm E-Learning", "0901000004", "HV", datetime.date(2002, 11, 5)),
                ]
                demo_users = {}
                for uname, full_name, pos_name, unit_name, phone, group_code, bday in demos:
                    emp = UserModel.objects.filter(username=uname).first()
                    if emp is None:
                        emp = UserModel.objects.create_user(
                            username=uname,
                            password=demo_password,
                            email=f"{uname}@itc.edu.vn",
                            ho_ten=full_name,
                            ngay_sinh=bday,
                            chuc_vu=pos_map[pos_name],
                            chuc_danh=pos_name,
                            don_vi=donvi_map[unit_name],
                            sdt=phone,
                            trang_thai=Employee.Status.LAM_VIEC,
                            is_public=True,
                        )
                    gid = GroupInfo.objects.filter(ma_nhom_quyen=group_code).values_list("id", flat=True).first()
                    if gid:
                        emp.groups.set([Group.objects.get(pk=gid)])
                    demo_users[uname] = emp
                self.stdout.write(self.style.SUCCESS(" [OK] Demo accounts ready (giangvien_demo, hocvien_demo)."))

                # 6. Sample Course Categories & Courses for E-Learning demo
                categories_seed = [
                    (1, "Lập trình & Phát triển phần mềm", "Các khóa học xây dựng ứng dụng Web, API, cơ sở dữ liệu và kiến trúc phần mềm."),
                    (2, "Mạng & An toàn thông tin", "Kiến thức bảo mật hệ thống, an toàn dữ liệu và vận hành hạ tầng mạng."),
                    (3, "Kỹ năng số & Quản trị", "Kỹ năng sử dụng công cụ số, phân tích dữ liệu và quản trị đào tạo nội bộ."),
                ]
                cat_map = {}
                for order, cat_name, cat_desc in categories_seed:
                    cat = CourseCategory.objects.filter(ten__iexact=cat_name).first()
                    if cat is None:
                        cat = CourseCategory.objects.create(
                            ten=cat_name,
                            mo_ta=cat_desc,
                            thu_tu_hien_thi=order,
                        )
                    cat_map[cat_name] = cat

                gv_demo = demo_users["giangvien_demo"]
                courses_seed = [
                    (
                        "PY-201",
                        "Lập trình Django REST Framework nâng cao",
                        "Thiết kế RESTful API chuẩn bảo mật với Django, DRF, phân quyền RBAC theo vai trò và tối ưu truy vấn PostgreSQL.",
                        "Lập trình & Phát triển phần mềm",
                        "Khoa Công nghệ Thông tin",
                        gv_demo,
                        admin_user,
                        Course.Status.DANG_MO,
                    ),
                    (
                        "FE-105",
                        "React 19 & TypeScript thực chiến",
                        "Xây dựng giao diện quản trị hiện đại với React 19, TypeScript, Tailwind CSS, quản lý trạng thái và kiểm thử giao diện.",
                        "Lập trình & Phát triển phần mềm",
                        "Khoa Công nghệ Thông tin",
                        gv_demo,
                        admin_user,
                        Course.Status.DANG_MO,
                    ),
                    (
                        "SEC-101",
                        "An toàn thông tin cơ bản cho CBNV",
                        "Nhận diện rủi ro bảo mật, bảo vệ tài khoản nội bộ, phòng chống tấn công lừa đảo và quy chuẩn lưu trữ tài liệu.",
                        "Mạng & An toàn thông tin",
                        "Trung tâm E-Learning",
                        admin_user,
                        admin_user,
                        Course.Status.DANG_MO,
                    ),
                    (
                        "DB-301",
                        "Tối ưu hóa PostgreSQL trong hệ thống thực tế",
                        "Khóa học nháp đang biên soạn: lập chỉ mục nâng cao, phân tích EXPLAIN ANALYZE và thiết kế ràng buộc toàn vẹn dữ liệu.",
                        "Lập trình & Phát triển phần mềm",
                        "Khoa Công nghệ Thông tin",
                        gv_demo,
                        gv_demo,
                        Course.Status.NHAP,
                    ),
                ]
                for code, title, desc, cat_name, unit_name, instructor, creator, st in courses_seed:
                    if not Course.objects.filter(ma_khoa_hoc__iexact=code).exists():
                        Course.objects.create(
                            ma_khoa_hoc=code,
                            ten=title,
                            mo_ta=desc,
                            danh_muc=cat_map[cat_name],
                            don_vi=donvi_map[unit_name],
                            giang_vien=instructor,
                            nguoi_tao=creator,
                            trang_thai=st,
                        )
                self.stdout.write(self.style.SUCCESS(" [OK] Demo course categories & sample courses ready."))
