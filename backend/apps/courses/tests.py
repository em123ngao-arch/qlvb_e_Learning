import datetime
import tempfile

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Position
from authorization.models import GroupInfo
from courses.models import Course, CourseCategory
from organizations.models import DonVi, KhoiKhuVuc

VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01"
    b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


class CourseModuleTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.khoi = KhoiKhuVuc.objects.create(ten="Khối Đào Tạo", thu_tu_hien_thi=1)
        self.unit = DonVi.objects.create(khoi=self.khoi, stt_uu_tien=1, ten="Khoa CNTT")
        self.pos_gv = Position.objects.create(display_order=1, name="Giảng viên")
        self.pos_hv = Position.objects.create(display_order=2, name="Học viên")

        User = get_user_model()
        self.admin = User.objects.create_superuser(
            username="course_admin",
            password="Password123!",
            email="course_admin@itc.edu.vn",
            ho_ten="Admin Course",
            ngay_sinh=datetime.date(1990, 1, 1),
            don_vi=self.unit,
            chuc_vu=self.pos_gv,
        )
        self.gv1 = User.objects.create_user(
            username="gv_one",
            password="Password123!",
            email="gv1@itc.edu.vn",
            ho_ten="Giảng viên 1",
            ngay_sinh=datetime.date(1992, 2, 2),
            don_vi=self.unit,
            chuc_vu=self.pos_gv,
        )
        self.gv2 = User.objects.create_user(
            username="gv_two",
            password="Password123!",
            email="gv2@itc.edu.vn",
            ho_ten="Giảng viên 2",
            ngay_sinh=datetime.date(1993, 3, 3),
            don_vi=self.unit,
            chuc_vu=self.pos_gv,
        )
        self.hv = User.objects.create_user(
            username="hv_one",
            password="Password123!",
            email="hv1@itc.edu.vn",
            ho_ten="Học viên 1",
            ngay_sinh=datetime.date(2002, 4, 4),
            don_vi=self.unit,
            chuc_vu=self.pos_hv,
        )

        admin_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="ADMIN").id)
        gv_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="GV").id)
        hv_group = Group.objects.get(pk=GroupInfo.objects.get(ma_nhom_quyen="HV").id)
        self.admin.groups.set([admin_group])
        self.gv1.groups.set([gv_group])
        self.gv2.groups.set([gv_group])
        self.hv.groups.set([hv_group])

        self.cat = CourseCategory.objects.create(ten="Lập trình Web", thu_tu_hien_thi=1)
        self.open_course_gv1 = Course.objects.create(
            ma_khoa_hoc="DJ-101",
            ten="Django Cơ bản",
            danh_muc=self.cat,
            don_vi=self.unit,
            giang_vien=self.gv1,
            nguoi_tao=self.admin,
            trang_thai=Course.Status.DANG_MO,
        )
        self.draft_course_gv1 = Course.objects.create(
            ma_khoa_hoc="DJ-202",
            ten="Django Nâng cao (Nháp)",
            danh_muc=self.cat,
            don_vi=self.unit,
            giang_vien=self.gv1,
            nguoi_tao=self.gv1,
            trang_thai=Course.Status.NHAP,
        )
        self.draft_course_gv2 = Course.objects.create(
            ma_khoa_hoc="RE-101",
            ten="React Nháp GV2",
            danh_muc=self.cat,
            don_vi=self.unit,
            giang_vien=self.gv2,
            nguoi_tao=self.gv2,
            trang_thai=Course.Status.NHAP,
        )

    def test_unauthenticated_blocked(self):
        self.assertEqual(self.client.get("/api/courses/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get("/api/courses/categories/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get("/api/courses/options/").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_category_crud_admin_only_and_protect_constraint(self):
        # GV cannot create category
        self.client.force_authenticate(user=self.gv1)
        res_gv = self.client.post("/api/courses/categories/", {"ten": "AI & Data"}, format="json")
        self.assertEqual(res_gv.status_code, status.HTTP_403_FORBIDDEN)

        # ADMIN can create, duplicate CI rejected, cannot delete category in use
        self.client.force_authenticate(user=self.admin)
        res_dup = self.client.post("/api/courses/categories/", {"ten": "lập trình web"}, format="json")
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)

        res_new = self.client.post("/api/courses/categories/", {"ten": "Khoa học dữ liệu"}, format="json")
        self.assertEqual(res_new.status_code, status.HTTP_201_CREATED)
        new_cat_id = res_new.data["id"]

        # Deleting category with existing courses is blocked (PROTECT)
        res_del_used = self.client.delete(f"/api/courses/categories/{self.cat.id}/")
        self.assertEqual(res_del_used.status_code, status.HTTP_400_BAD_REQUEST)

        # Deleting empty category succeeds
        res_del_free = self.client.delete(f"/api/courses/categories/{new_cat_id}/")
        self.assertEqual(res_del_free.status_code, status.HTTP_204_NO_CONTENT)

    def test_gv_draft_create_and_object_level_ownership(self):
        self.client.force_authenticate(user=self.gv1)

        # GV sees open courses + own drafts, NOT gv2's draft
        res_list = self.client.get("/api/courses/")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        returned_ids = {item["id"] for item in res_list.data["results"]}
        self.assertIn(self.open_course_gv1.id, returned_ids)
        self.assertIn(self.draft_course_gv1.id, returned_ids)
        self.assertNotIn(self.draft_course_gv2.id, returned_ids)

        # Direct GET on gv2's draft returns 404
        res_hidden = self.client.get(f"/api/courses/{self.draft_course_gv2.id}/")
        self.assertEqual(res_hidden.status_code, status.HTTP_404_NOT_FOUND)

        # GV creating course forces NHAP & giang_vien=self.gv1 even if payload tries DANG_MO & gv2
        res_create = self.client.post(
            "/api/courses/",
            {
                "ma_khoa_hoc": "py-301",
                "ten": "Python Thực Chiến",
                "danh_muc": self.cat.id,
                "don_vi": self.unit.id,
                "giang_vien": self.gv2.id,
                "trang_thai": "DANG_MO",
            },
            format="json",
        )
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_create.data["ma_khoa_hoc"], "PY-301")
        self.assertEqual(res_create.data["giang_vien"], self.gv1.id)
        self.assertEqual(res_create.data["trang_thai"], Course.Status.NHAP)

        # GV can edit own course content
        res_edit_own = self.client.patch(
            f"/api/courses/{self.draft_course_gv1.id}/",
            {"ten": "Django Nâng cao (Đã cập nhật)"},
            format="json",
        )
        self.assertEqual(res_edit_own.status_code, status.HTTP_200_OK)
        self.assertEqual(res_edit_own.data["ten"], "Django Nâng cao (Đã cập nhật)")

        # GV cannot publish own course or reassign instructor
        res_publish = self.client.patch(
            f"/api/courses/{self.draft_course_gv1.id}/",
            {"trang_thai": "DANG_MO"},
            format="json",
        )
        self.assertEqual(res_publish.status_code, status.HTTP_403_FORBIDDEN)

        res_reassign = self.client.patch(
            f"/api/courses/{self.draft_course_gv1.id}/",
            {"giang_vien": self.gv2.id},
            format="json",
        )
        self.assertEqual(res_reassign.status_code, status.HTTP_403_FORBIDDEN)

        # GV cannot edit gv2's course or delete own course
        res_edit_other = self.client.patch(
            f"/api/courses/{self.draft_course_gv2.id}/",
            {"ten": "Hack"},
            format="json",
        )
        self.assertEqual(res_edit_other.status_code, status.HTTP_403_FORBIDDEN)

        res_delete = self.client.delete(f"/api/courses/{self.draft_course_gv1.id}/")
        self.assertEqual(res_delete.status_code, status.HTTP_403_FORBIDDEN)

    def test_hv_read_only_open_courses(self):
        self.client.force_authenticate(user=self.hv)

        res_list = self.client.get("/api/courses/")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        ids = [item["id"] for item in res_list.data["results"]]
        self.assertEqual(ids, [self.open_course_gv1.id])
        self.assertFalse(res_list.data["results"][0]["can_edit"])
        self.assertFalse(res_list.data["results"][0]["can_delete"])

        # HV cannot view draft course detail
        self.assertEqual(
            self.client.get(f"/api/courses/{self.draft_course_gv1.id}/").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        # HV cannot create/edit/delete
        self.assertEqual(
            self.client.post(
                "/api/courses/",
                {"ma_khoa_hoc": "HV-01", "ten": "No", "danh_muc": self.cat.id, "don_vi": self.unit.id},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.patch(f"/api/courses/{self.open_course_gv1.id}/", {"ten": "No"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.delete(f"/api/courses/{self.open_course_gv1.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_admin_publish_close_reassign_delete_and_cover_upload(self):
        self.client.force_authenticate(user=self.admin)

        # Publish NHAP -> DANG_MO and reassign instructor
        res_pub = self.client.patch(
            f"/api/courses/{self.draft_course_gv1.id}/",
            {"trang_thai": "DANG_MO", "giang_vien": self.gv2.id},
            format="json",
        )
        self.assertEqual(res_pub.status_code, status.HTTP_200_OK)
        self.assertEqual(res_pub.data["trang_thai"], Course.Status.DANG_MO)
        self.assertEqual(res_pub.data["giang_vien"], self.gv2.id)

        # Invalid cover file rejected (wrong magic bytes & >2MB)
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                bad_file = SimpleUploadedFile("fake.png", b"not-a-real-png", content_type="image/png")
                res_bad = self.client.patch(
                    f"/api/courses/{self.draft_course_gv1.id}/",
                    {"anh_bia": bad_file},
                    format="multipart",
                )
                self.assertEqual(res_bad.status_code, status.HTTP_400_BAD_REQUEST)

                good_file = SimpleUploadedFile("cover.png", VALID_PNG_BYTES, content_type="image/png")
                res_good = self.client.patch(
                    f"/api/courses/{self.draft_course_gv1.id}/",
                    {"anh_bia": good_file},
                    format="multipart",
                )
                self.assertEqual(res_good.status_code, status.HTTP_200_OK)
                self.assertTrue(res_good.data["anh_bia_url"].startswith("/media/courses/covers/"))

                # Delete unreferenced course succeeds
                res_del = self.client.delete(f"/api/courses/{self.draft_course_gv1.id}/")
                self.assertEqual(res_del.status_code, status.HTTP_204_NO_CONTENT)
