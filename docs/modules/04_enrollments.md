# Phân Hệ 4 — Lớp Học, Ghi Danh Học Viên & Tiến Độ (`enrollments`)

- **Phụ trách:** Thành viên 4 — **`nguyenduyquan0609-cyber`**
- **Trạng thái:** `[ ] Sẵn sàng code (đã có FK courses.Course và 4 quyền *_enrollment trong rbac_seed.py — hạn PR BE T7 02/01/2027)`

---

## 1. Mục tiêu phân hệ
Quản lý danh sách học viên tham gia từng khóa học, quy trình đăng ký/phê duyệt ghi danh, theo dõi bài giảng đã hoàn thành và tính `%` tiến độ học tập.

---

## 2. Khung dữ liệu chuẩn (Đã chốt `on_delete=PROTECT`)

### Khóa ngoại phụ thuộc
- **`hoc_vien`** → `ForeignKey("accounts.Employee", on_delete=models.PROTECT)`
- **`course`** → `ForeignKey("courses.Course", on_delete=models.PROTECT)`
- **`lesson`** → `ForeignKey("lessons.Lesson", on_delete=models.PROTECT)`

### Bảng trong `backend/apps/enrollments/models.py`
1. **`Enrollment` (Ghi danh khóa học):**
   - `course (*)` (FK `Course`, `PROTECT`) + `hoc_vien (*)` (FK `Employee`, `PROTECT`) (`unique_together = ("course", "hoc_vien")`)
   - `trang_thai` (`CHO_DUYET`, `DANG_HOC`, `HOAN_THANH`, `DA_HUY`)
   - `nguoi_duyet` (FK `accounts.Employee`, `on_delete=models.SET_NULL`, nullable)
   - `tien_do_phan_tram` (0–100, tự tính lại khi hoàn thành bài học)
   - `ngay_ghi_danh`, `ngay_hoan_thanh`
2. **`LessonProgress` (Tiến độ từng bài giảng):**
   - `enrollment (*)` (FK `Enrollment`, `on_delete=models.PROTECT`)
   - `lesson (*)` (FK `Lesson`, `on_delete=models.PROTECT`) (`unique_together = ("enrollment", "lesson")`)
   - `da_hoan_thanh` (Boolean)
   - `thoi_diem_hoan_thanh`

---

## 3. Quy tắc nghiệp vụ đã chốt (SRS v1.2)
1. **Cơ chế ghi danh (Đã chốt):**
   - **Học viên (`HV`) tự đăng ký** khóa `DANG_MO` → luôn vào trạng thái **`CHO_DUYET`** (chờ `ADMIN` phê duyệt sang `DANG_HOC` để đầy đủ quy trình quản trị khi demo).
   - **`ADMIN` gán trực tiếp** 1 học viên hoặc **gán hàng loạt theo `organizations.DonVi` (Phòng ban)** → vào thẳng **`DANG_HOC`** (tự bỏ qua người đã ghi danh, lưu `nguoi_duyet = request.user`).
   - Nếu `Enrollment` cũ đang ở `DA_HUY` và đăng ký lại, cập nhật/mở lại thay vì tạo trùng dòng.
2. **Công thức tính tiến độ `%` & điều kiện `HOAN_THANH`:**
   - `tien_do_phan_tram = (số bài đã hoàn thành / tổng số bài của khóa) * 100` (nếu khóa có 0 bài thì `tien_do_phan_tram = 0`).
   - Chuyển **`HOAN_THANH`** khi và chỉ khi: **tiến độ bài giảng = `100%`** **VÀ** đã **đạt (`dat=True`) tất cả bài kiểm tra bắt buộc (`Quiz.is_required=True`)** của khóa học (nếu khóa không có bài kiểm tra bắt buộc thì chỉ cần đạt `100%` bài giảng).
   - Khi `GV`/`ADMIN` **thêm bài giảng mới** vào khóa đang mở: chỉ tính lại `%` cho bản ghi **`DANG_HOC`**; bản ghi đã **`HOAN_THANH`** trước đó được giữ nguyên trạng thái (hiển thị đúng số bài đã học / tổng bài hiện tại).
3. **Phân quyền xem & thao tác (Object-level Permission):**
   - **`HV`:** Chỉ xem/cập nhật tiến độ của **chính mình** (`enrollment.hoc_vien_id == request.user.id`), chỉ hủy được yêu cầu khi còn `CHO_DUYET`.
   - **`GV`:** Chỉ xem danh sách học viên & tiến độ thuộc **khóa mình phụ trách** (`course.giang_vien_id == request.user.id`).
   - **`ADMIN`:** Toàn quyền phê duyệt `CHO_DUYET → DANG_HOC`, gán theo `DonVi`, hủy ghi danh và xuất Excel danh sách học viên & tiến độ (dùng `openpyxl`).
4. **Quyền RBAC đã nạp sẵn trong `rbac_seed.py` (`0005_seed_phase2_permissions`):**
   - `view_enrollment`, `add_enrollment`, `approve_enrollment`, `delete_enrollment` *(dùng trực tiếp, không cần sửa `rbac_seed.py`)*.
5. **File dự kiến tạo:**
   - Backend: `backend/apps/enrollments/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/enrollments/` (`MyCoursesPage.tsx`, `EnrollmentsManagePage.tsx`, `paths.ts`, `routes.ts`)
