import datetime

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Position
from organizations.models import DonVi, KhoiKhuVuc


class OrganizationsApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.khoi1 = KhoiKhuVuc.objects.create(ten="Khối Đào Tạo", thu_tu_hien_thi=1)
        self.unit_public = DonVi.objects.create(
            khoi=self.khoi1,
            stt_uu_tien=1,
            ten="Khoa CNTT",
            dien_thoai="02838221000",
            email="cntt@itc.edu.vn",
            is_public=True,
        )
        self.unit_internal = DonVi.objects.create(
            khoi=self.khoi1,
            stt_uu_tien=2,
            ten="Phòng Nội Bộ",
            is_public=False,
        )
        self.pos = Position.objects.create(display_order=1, name="Chuyên viên")
        User = get_user_model()
        self.admin = User.objects.create_superuser(
            username="org_admin",
            password="Password123!",
            email="org_admin@itc.edu.vn",
            ho_ten="Org Admin",
            ngay_sinh=datetime.date(1990, 1, 1),
            don_vi=self.unit_public,
            chuc_vu=self.pos,
        )
        self.viewer = User.objects.create_user(
            username="org_viewer",
            password="Password123!",
            email="org_viewer@itc.edu.vn",
            ho_ten="Org Viewer",
            ngay_sinh=datetime.date(1993, 3, 3),
            don_vi=self.unit_public,
            chuc_vu=self.pos,
        )
        g = Group.objects.create(name="Org Viewers")
        g.permissions.add(
            Permission.objects.get(codename="view_donvi"),
            Permission.objects.get(codename="export_donvi"),
        )
        self.viewer.groups.add(g)

    def test_visibility_and_auto_priority(self):
        self.client.force_authenticate(user=self.viewer)
        res_list = self.client.get("/api/organizations/units/?all=true")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        names = [u["ten"] for u in res_list.data]
        self.assertIn("Khoa CNTT", names)
        self.assertNotIn("Phòng Nội Bộ", names)

        # Viewer can export Excel
        res_export = self.client.get("/api/organizations/units/export/")
        self.assertEqual(res_export.status_code, status.HTTP_200_OK)
        self.assertIn("spreadsheetml", res_export["Content-Type"])

        # Admin sees internal units and auto-priority increments
        self.client.force_authenticate(user=self.admin)
        res_create = self.client.post(
            "/api/organizations/units/",
            {"khoi": self.khoi1.id, "ten": "Phòng Khảo Thí", "dien_thoai": "0912345678"},
            format="json",
        )
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_create.data["stt_uu_tien"], 3)

        # Duplicate name in same Khối is rejected
        res_dup = self.client.post(
            "/api/organizations/units/",
            {"khoi": self.khoi1.id, "ten": "khoa cntt"},
            format="json",
        )
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Block deleting region with units and deleting unit with employees
        res_del_khoi = self.client.delete(f"/api/organizations/regions/{self.khoi1.id}/")
        self.assertEqual(res_del_khoi.status_code, status.HTTP_400_BAD_REQUEST)

        res_del_unit = self.client.delete(f"/api/organizations/units/{self.unit_public.id}/")
        self.assertEqual(res_del_unit.status_code, status.HTTP_400_BAD_REQUEST)
