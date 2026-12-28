import datetime

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Position
from courses.models import Course, CourseCategory
from organizations.models import DonVi, KhoiKhuVuc


class DashboardTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.khoi = KhoiKhuVuc.objects.create(ten="Khối Test", thu_tu_hien_thi=1)
        self.unit = DonVi.objects.create(khoi=self.khoi, stt_uu_tien=1, ten="Khoa Test")
        self.pos = Position.objects.create(display_order=1, name="Giảng viên")
        User = get_user_model()
        self.user = User.objects.create_user(
            username="dash_user",
            password="Password123!",
            email="dash@itc.edu.vn",
            ho_ten="Dash User",
            ngay_sinh=datetime.date(1994, 4, 4),
            don_vi=self.unit,
            chuc_vu=self.pos,
        )

    def test_dashboard_overview(self):
        res_unauth = self.client.get("/api/dashboard/overview/")
        self.assertEqual(res_unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user)
        res = self.client.get("/api/dashboard/overview/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["kpis"]["totalEmployees"], 1)
        self.assertEqual(res.data["kpis"]["totalUnits"], 1)
        self.assertEqual(res.data["kpis"]["totalPositions"], 1)
        self.assertEqual(res.data["kpis"]["totalCourses"], 0)

        # Tạo 1 khóa DANG_MO và 1 khóa NHAP: user thường chỉ đếm khóa DANG_MO, superuser đếm cả 2
        cat = CourseCategory.objects.create(ten="CNTT", thu_tu_hien_thi=1)
        Course.objects.create(
            ma_khoa_hoc="DASH-01",
            ten="Khóa đang mở",
            danh_muc=cat,
            don_vi=self.unit,
            giang_vien=self.user,
            trang_thai=Course.Status.DANG_MO,
        )
        Course.objects.create(
            ma_khoa_hoc="DASH-02",
            ten="Khóa nháp",
            danh_muc=cat,
            don_vi=self.unit,
            giang_vien=self.user,
            trang_thai=Course.Status.NHAP,
        )

        res_viewer = self.client.get("/api/dashboard/overview/")
        self.assertEqual(res_viewer.data["kpis"]["totalCourses"], 1)

        self.user.is_superuser = True
        self.user.save(update_fields=["is_superuser"])
        res_admin = self.client.get("/api/dashboard/overview/")
        self.assertEqual(res_admin.data["kpis"]["totalCourses"], 2)
