# Phân Hệ 2 — Quản Lý Khóa Học & Danh Mục Môn Học (`courses`)

- **Phụ trách:** Thành viên 2
- **Trạng thái:** `[ ] Chờ thành viên nhận định chi tiết & Nhóm trưởng duyệt`

---

## 1. Mục tiêu phân hệ
Quản lý danh mục lĩnh vực/môn học và danh sách Khóa học trực tuyến trên nền tảng E-Learning, thay thế trang giữ chỗ `CoursesPlaceholderPage.tsx` (`/courses`).

---

## 2. Đề xuất khung dữ liệu để thành viên nhận định (Cần chốt trước khi code)

### Khóa ngoại dùng lại từ Giai đoạn 1 (Bắt buộc giữ đúng tên model)
- **`don_vi`** → `ForeignKey("organizations.DonVi", on_delete=models.PROTECT)` (Khoa / Trung tâm / Phòng ban phụ trách khóa học)
- **`giang_vien`** → `ForeignKey("accounts.Employee", on_delete=models.PROTECT)` (Giảng viên chính phụ trách khóa học)
- **`nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.SET_NULL, null=True)` (Lấy tự động từ `request.user`)

### Bảng đề xuất trong `backend/apps/courses/models.py`
1. **`CourseCategory` (Danh mục / Chủ đề khóa học):** `id`, `ten (*)`, `mo_ta`, `thu_tu_hien_thi`
2. **`Course` (Khóa học):**
   - `ma_khoa_hoc (*)` (unique, vd: `PY-101`)
   - `ten (*)` (tên khóa học)
   - `mo_ta` (nội dung giới thiệu)
   - `danh_muc` (FK `CourseCategory`)
   - `don_vi (*)` (FK `organizations.DonVi`)
   - `giang_vien (*)` (FK `accounts.Employee`)
   - `trang_thai` (`NHAP` / `DANG_MO` / `DA_DONG`)
   - `anh_bia` (tùy chọn upload ảnh bìa)
   - `created_at`, `updated_at`

---

## 3. Việc thành viên cần nhận định và trả lời trước khi code
1. **Quy tắc hiển thị theo vai trò:**
   - Học viên (`HV`) chỉ thấy khóa học `DANG_MO` hay thấy cả khóa sắp mở?
   - Giảng viên (`GV`) có được tạo khóa học mới không hay chỉ `QLDT`/`ADMIN` tạo rồi gán giảng viên?
2. **Quy tắc xóa / sửa:**
   - Nếu khóa học đã có bài giảng (`lessons`) hoặc học viên ghi danh (`enrollments`) thì **chặn xóa** (chỉ cho chuyển sang `DA_DONG`)?
3. **Danh sách API & Quyền RBAC:**
   - Đã có sẵn các codename trong `rbac_seed.py`: `view_course`, `add_course`, `change_course`, `delete_course`. Có cần thêm quyền duyệt/xuất bản khóa học (vd: `publish_course`) không?
4. **File dự kiến tạo (tách biệt, không đụng module khác):**
   - Backend: `backend/apps/courses/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/courses/` (`CoursesPage.tsx`, `CourseDetailPage.tsx`, `components/CourseModal.tsx`, `paths.ts`, `routes.ts`)
