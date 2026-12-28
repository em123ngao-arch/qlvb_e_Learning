import datetime

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Position
from authorization.models import GroupInfo
from organizations.models import DonVi, KhoiKhuVuc


class RbacTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.khoi = KhoiKhuVuc.objects.create(ten="Khối Test", thu_tu_hien_thi=1)
        self.don_vi = DonVi.objects.create(khoi=self.khoi, stt_uu_tien=1, ten="Phòng Test")
        self.pos = Position.objects.create(display_order=1, name="Chuyên viên Test")
        User = get_user_model()
        self.admin = User.objects.create_superuser(
            username="rbac_admin",
            password="Password123!",
            email="rbac_admin@itc.edu.vn",
            ho_ten="Admin RBAC",
            ngay_sinh=datetime.date(1990, 1, 1),
            don_vi=self.don_vi,
            chuc_vu=self.pos,
        )
        self.user = User.objects.create_user(
            username="rbac_user",
            password="Password123!",
            email="rbac_user@itc.edu.vn",
            ho_ten="User RBAC",
            ngay_sinh=datetime.date(1995, 5, 5),
            don_vi=self.don_vi,
            chuc_vu=self.pos,
        )

    def test_unauthenticated_and_unauthorized_blocked(self):
        res = self.client.get("/api/roles/")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user)
        res = self.client.get("/api/roles/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        res_missing = self.client.get("/api/roles/999999/")
        self.assertEqual(res_missing.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_group_protection_and_custom_role_crud(self):
        self.client.force_authenticate(user=self.admin)

        res_perms = self.client.get("/api/permissions/")
        self.assertEqual(res_perms.status_code, status.HTTP_200_OK)
        self.assertGreater(len(res_perms.data), 0)

        # Create custom group
        res_create = self.client.post("/api/roles/", {"name": "Trợ giảng"}, format="json")
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        role_id = res_create.data["id"]

        # Cannot grant *_nhomquyen to non-ADMIN group
        view_role_perm = Permission.objects.get(codename="view_nhomquyen")
        res_bad = self.client.put(
            f"/api/roles/{role_id}/permissions/",
            {"permission_ids": [view_role_perm.id]},
            format="json",
        )
        self.assertEqual(res_bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Can grant normal permission
        view_course = Permission.objects.get(codename="view_course")
        res_ok = self.client.put(
            f"/api/roles/{role_id}/permissions/",
            {"permission_ids": [view_course.id]},
            format="json",
        )
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.user.groups.add(Group.objects.get(pk=role_id))
        self.assertTrue(self.user.has_perm("view_course"))

        # Cannot delete custom group while user is assigned
        res_del_busy = self.client.delete(f"/api/roles/{role_id}/")
        self.assertEqual(res_del_busy.status_code, status.HTTP_400_BAD_REQUEST)

        # Only 3 standard groups exist (ADMIN, GV, HV) and QLDT is removed
        standard_codes = set(
            GroupInfo.objects.exclude(ma_nhom_quyen__isnull=True)
            .exclude(ma_nhom_quyen="")
            .values_list("ma_nhom_quyen", flat=True)
        )
        self.assertEqual(standard_codes, {"ADMIN", "GV", "HV"})

        # Cannot delete or remove admin perms from ADMIN standard group
        admin_group_id = GroupInfo.objects.get(ma_nhom_quyen="ADMIN").id
        res_del_std = self.client.delete(f"/api/roles/{admin_group_id}/")
        self.assertEqual(res_del_std.status_code, status.HTTP_400_BAD_REQUEST)
        res_strip = self.client.put(
            f"/api/roles/{admin_group_id}/permissions/",
            {"permission_ids": [view_course.id]},
            format="json",
        )
        self.assertEqual(res_strip.status_code, status.HTTP_400_BAD_REQUEST)

    def test_phase2_elearning_permissions_seeded_by_role(self):
        expected_phase2 = {
            "view_course",
            "add_course",
            "change_course",
            "delete_course",
            "view_lesson",
            "add_lesson",
            "change_lesson",
            "delete_lesson",
            "view_enrollment",
            "add_enrollment",
            "approve_enrollment",
            "delete_enrollment",
            "manage_quiz",
            "view_quiz_scores",
            "take_quiz",
        }
        existing_codes = set(Permission.objects.filter(codename__in=expected_phase2).values_list("codename", flat=True))
        self.assertEqual(existing_codes, expected_phase2)

        admin_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="ADMIN").id)
        gv_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="GV").id)
        hv_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="HV").id)

        admin_codes = set(admin_group.permissions.values_list("codename", flat=True))
        gv_codes = set(gv_group.permissions.values_list("codename", flat=True))
        hv_codes = set(hv_group.permissions.values_list("codename", flat=True))

        self.assertTrue(expected_phase2.issubset(admin_codes))
        self.assertTrue({"view_course", "add_course", "change_course", "add_lesson", "manage_quiz", "view_quiz_scores"}.issubset(gv_codes))
        self.assertNotIn("delete_course", gv_codes)
        self.assertNotIn("approve_enrollment", gv_codes)
        self.assertNotIn("take_quiz", gv_codes)
        self.assertTrue({"view_course", "view_lesson", "view_enrollment", "add_enrollment", "take_quiz"}.issubset(hv_codes))
        self.assertNotIn("add_course", hv_codes)
        self.assertNotIn("manage_quiz", hv_codes)

