import datetime
from io import BytesIO

import openpyxl
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Employee, EmployeePasswordResetAudit, Position
from authorization.models import GroupInfo
from organizations.models import DonVi, KhoiKhuVuc


class AccountsPositionsEmployeesTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.khoi = KhoiKhuVuc.objects.create(ten="KHỐI GIẢNG DẠY", thu_tu_hien_thi=1)
        self.unit1 = DonVi.objects.create(khoi=self.khoi, stt_uu_tien=1, ten="Khoa CNTT")
        self.unit2 = DonVi.objects.create(khoi=self.khoi, stt_uu_tien=2, ten="Phòng Đào tạo")
        self.pos_admin = Position.objects.create(display_order=1, name="Quản trị viên")
        self.pos_gv = Position.objects.create(display_order=2, name="Giảng viên")
        self.pos_internal = Position.objects.create(display_order=3, name="Chuyên viên nội bộ", is_public=False)

        User = get_user_model()
        self.admin = User.objects.create_superuser(
            username="acc_admin",
            password="Password123!",
            email="acc_admin@itc.edu.vn",
            ho_ten="Admin Accounts",
            ngay_sinh=datetime.date(1990, 2, 10),
            don_vi=self.unit1,
            chuc_vu=self.pos_admin,
        )
        self.staff = User.objects.create_user(
            username="acc_staff",
            password="Password123!",
            email="acc_staff@itc.edu.vn",
            ho_ten="Giảng Viên A",
            ngay_sinh=datetime.date(1995, 7, 20),
            don_vi=self.unit1,
            chuc_vu=self.pos_gv,
            sdt="0912345678",
        )
        gv_group = GroupInfo.objects.get(ma_nhom_quyen="GV")
        self.staff.groups.add(gv_group.id)

    def test_jwt_login_refresh_and_logout(self):
        res = self.client.post("/api/auth/login/", {"username": "acc_staff@itc.edu.vn", "password": "Password123!"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

        res_refresh = self.client.post("/api/auth/token/refresh/", {"refresh": res.data["refresh"]}, format="json")
        self.assertEqual(res_refresh.status_code, status.HTTP_200_OK)

        res_logout = self.client.post("/api/auth/logout/", {"refresh": res_refresh.data["refresh"]}, format="json")
        self.assertEqual(res_logout.status_code, status.HTTP_200_OK)

    def test_position_crud_and_excel_import(self):
        self.client.force_authenticate(user=self.staff)
        res_viewer = self.client.get("/api/positions/?all=true")
        self.assertEqual(res_viewer.status_code, status.HTTP_200_OK)
        self.assertNotIn("Chuyên viên nội bộ", [p["name"] for p in res_viewer.data])

        self.client.force_authenticate(user=self.admin)
        res_create = self.client.post("/api/positions/", {"name": "Trợ giảng"}, format="json")
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_create.data["display_order"], 4)

        # Build Excel upload
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Chuc vu"
        ws.append(["STT ưu tiên", "Tên chức vụ (*)", "Hiển thị công khai (Có/Không)", "Ghi chú"])
        ws.append(["", "Cố vấn học tập", "Có", "Hợp lệ"])
        ws.append([1, "Tên trùng STT", "Có", "Trùng STT 1"])
        buf = BytesIO()
        wb.save(buf)
        upload = SimpleUploadedFile("positions.xlsx", buf.getvalue(), content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")

        res_imp = self.client.post("/api/positions/import/", {"file": upload}, format="multipart")
        self.assertEqual(res_imp.status_code, status.HTTP_200_OK)
        self.assertEqual(res_imp.data["imported"], 1)
        self.assertEqual(res_imp.data["failed"], 1)

    def test_employee_privacy_assignments_and_delete_password(self):
        # Staff sees own full birthday, other employees' birth years masked, and no nhom_quyen
        self.client.force_authenticate(user=self.staff)
        res_list = self.client.get("/api/accounts/employees/?all=true")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        by_user = {e["username"]: e for e in res_list.data}
        self.assertEqual(by_user["acc_staff"]["ngay_sinh"], "20/07/1995")
        self.assertFalse(by_user["acc_staff"]["is_birthday_masked"])
        self.assertEqual(by_user["acc_admin"]["ngay_sinh"], "10/02/----")
        self.assertTrue(by_user["acc_admin"]["is_birthday_masked"])
        self.assertEqual(by_user["acc_admin"]["nhom_quyen"], [])

        # Staff can only self-edit sdt/email/ngay_sinh
        res_self_ok = self.client.patch(f"/api/accounts/employees/{self.staff.id}/", {"sdt": "0987654321"}, format="json")
        self.assertEqual(res_self_ok.status_code, status.HTTP_200_OK)
        res_self_forbidden = self.client.patch(f"/api/accounts/employees/{self.staff.id}/", {"chuc_vu_id": self.pos_admin.id}, format="json")
        self.assertEqual(res_self_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Admin creates employee with concurrent assignment
        self.client.force_authenticate(user=self.admin)
        res_create = self.client.post(
            "/api/accounts/employees/",
            {
                "ho_ten": "Nguyễn Văn B",
                "email": "vanb@itc.edu.vn",
                "ngay_sinh": "1994-06-15",
                "don_vi_id": self.unit1.id,
                "chuc_vu_id": self.pos_gv.id,
                "sdt": "0901234567",
                "assignments": [{"don_vi_id": self.unit2.id, "chuc_vu_id": self.pos_gv.id, "chuc_danh": "Kiêm nhiệm"}],
            },
            format="json",
        )
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res_create.data["temporary_password"])
        emp_id = res_create.data["id"]

        # Admin password reset creates audit log
        res_pwd = self.client.post(
            f"/api/accounts/employees/{emp_id}/change-password/",
            {
                "new_password": "NewStrongPass123!",
                "confirm_password": "NewStrongPass123!",
                "reason_code": "FORGOT_PASSWORD",
            },
            format="json",
        )
        self.assertEqual(res_pwd.status_code, status.HTTP_200_OK)
        self.assertEqual(EmployeePasswordResetAudit.objects.filter(target_id=emp_id).count(), 1)

        # Delete requires valid admin password
        res_del_bad = self.client.delete(f"/api/accounts/employees/{emp_id}/", {"password": "wrong"}, format="json")
        self.assertEqual(res_del_bad.status_code, status.HTTP_400_BAD_REQUEST)
        res_del_ok = self.client.delete(f"/api/accounts/employees/{emp_id}/", {"password": "Password123!"}, format="json")
        self.assertEqual(res_del_ok.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Employee.objects.filter(pk=emp_id).exists())

    def test_employee_excel_import_and_export(self):
        self.client.force_authenticate(user=self.admin)
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Danh Sach CBNV"
        ws.append([
            "Họ và tên (*)", "Ngày sinh (*)", "Email (*)", "Số điện thoại",
            "Tên Khối / Khu vực (*)", "Tên Đơn vị / Phòng ban (*)", "Tên Chức vụ (*)",
            "Chức danh", "Trạng thái", "Ghi chú",
        ])
        ws.append([
            "Lê Thị C", "1996-03-10", "lethic@itc.edu.vn", "0911222333",
            "KHỐI GIẢNG DẠY", "Khoa CNTT", "Giảng viên", "GV Cơ hữu", "Đang làm việc", "",
        ])
        buf = BytesIO()
        wb.save(buf)
        upload = SimpleUploadedFile("cbnv.xlsx", buf.getvalue(), content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")

        res_imp = self.client.post("/api/accounts/employees/import/", {"file": upload}, format="multipart")
        self.assertEqual(res_imp.status_code, status.HTTP_200_OK)
        self.assertEqual(res_imp.data["created_count"], 1)

        res_exp = self.client.get("/api/accounts/employees/export/")
        self.assertEqual(res_exp.status_code, status.HTTP_200_OK)
        self.assertIn("spreadsheetml", res_exp["Content-Type"])
