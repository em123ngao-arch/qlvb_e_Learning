# Phân Hệ 2 — Quản Lý Khóa Học & Danh Mục Môn Học (`courses`)

- **Phụ trách:** Nhóm trưởng (`em123ngao-arch`) *(chuyển từ TV2 để mở FK gốc `courses.Course` đúng mốc `30/12/2026`; TV2 `Dawan_06` chuyển sang chia tải Phân hệ `assessments`)*
- **Trạng thái:** `[x] Đã hoàn thành Backend + Migration + Seed demo + Frontend (/courses, /courses/:id) + Nối Dashboard KPI (29/12/2026)`

---

## 1. Mục tiêu phân hệ
Quản lý danh mục lĩnh vực/môn học và danh sách Khóa học trực tuyến trên nền tảng E-Learning, thay thế trang giữ chỗ `CoursesPlaceholderPage.tsx` (`/courses`).

---

## 2. Khung dữ liệu chuẩn (Đã chốt `on_delete=PROTECT`)

### Khóa ngoại dùng lại từ Giai đoạn 1 (Bắt buộc giữ đúng tên model)
- **`don_vi`** → `ForeignKey("organizations.DonVi", on_delete=models.PROTECT)` (Khoa / Trung tâm / Phòng ban phụ trách khóa học)
- **`giang_vien`** → `ForeignKey("accounts.Employee", on_delete=models.PROTECT)` (Giảng viên chính phụ trách khóa học)
- **`nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.SET_NULL, null=True)` (Lấy tự động từ `request.user`)

### Bảng trong `backend/apps/courses/models.py`
1. **`CourseCategory` (Danh mục / Chủ đề khóa học):** `id`, `ten (*)` (unique không phân biệt hoa/thường), `mo_ta`, `thu_tu_hien_thi`
2. **`Course` (Khóa học):**
   - `ma_khoa_hoc (*)` (unique, vd: `PY-101`)
   - `ten (*)` (tên khóa học)
   - `mo_ta` (nội dung giới thiệu)
   - `danh_muc` (FK `CourseCategory`, `on_delete=models.PROTECT`)
   - `don_vi (*)` (FK `organizations.DonVi`, `on_delete=models.PROTECT`)
   - `giang_vien (*)` (FK `accounts.Employee`, `on_delete=models.PROTECT`)
   - `trang_thai` (`NHAP` / `DANG_MO` / `DA_DONG`)
   - `anh_bia` (tùy chọn upload ảnh bìa `<= 2MB`)
   - `created_at`, `updated_at`

---

## 3. Quy tắc nghiệp vụ đã chốt (SRS v1.2)
1. **Quyền tạo, sửa & hiển thị theo vai trò:**
   - **Học viên (`HV`):** Chỉ xem danh sách và chi tiết khóa học đang `DANG_MO`.
   - **Giảng viên (`GV`):** Được tự tạo khóa học mới ở trạng thái **`NHAP`** (hệ thống tự gán `giang_vien = request.user`, giữ nguyên quyền `add_course` đã seed trong `rbac_seed.py`), và chỉnh sửa nội dung khóa do **chính mình phụ trách** (`giang_vien == request.user`). **Cấm sửa/xem nháp khóa của Giảng viên khác.**
   - **Quản trị (`ADMIN`):** Toàn quyền CRUD, **gán/đổi `giang_vien`**, **xuất bản `NHAP → DANG_MO`**, đóng/mở lại `DA_DONG ↔ DANG_MO` và xóa khóa học chưa có dữ liệu liên kết.
2. **Quy tắc xóa (Bảo toàn dữ liệu):**
   - Dùng `on_delete=models.PROTECT` ở toàn bộ FK tham chiếu tới `Course` và `CourseCategory`.
   - Chặn xóa `CourseCategory` khi đang có `Course`; chặn xóa `Course` khi đã có `Chapter`, `Enrollment`, `Question` hoặc `Quiz` (chỉ cho chuyển sang `DA_DONG`).
3. **Quyền RBAC sử dụng:**
   - Đã seed sẵn trong `backend/apps/authorization/rbac_seed.py`: `view_course`, `add_course`, `change_course`, `delete_course`.
   - Mọi API ghi dữ liệu kiểm tra thêm quyền sở hữu đối với `GV` (`course.giang_vien_id == request.user.id`).
4. **Mốc ưu tiên trong lộ trình 3 tuần:**
   - **Chốt xong model + migration + API `Course` vào T4 `30/12/2026`** để Thành viên 3, 4, 5 có FK thật nối vào.
5. **File dự kiến tạo (tách biệt, không đụng module khác):**
   - Backend: `backend/apps/courses/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/courses/` (`CoursesPage.tsx`, `CourseDetailPage.tsx`, `components/CourseModal.tsx`, `paths.ts`, `routes.ts`)
