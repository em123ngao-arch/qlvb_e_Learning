# Phân Hệ 4 — Lớp Học, Ghi Danh Học Viên & Tiến Độ (`enrollments`)

- **Phụ trách:** Thành viên 4
- **Trạng thái:** `[ ] Chờ thành viên nhận định chi tiết & Nhóm trưởng duyệt`

---

## 1. Mục tiêu phân hệ
Quản lý danh sách học viên tham gia từng khóa học, quy trình đăng ký/phê duyệt ghi danh, theo dõi bài giảng đã hoàn thành và tính `%` tiến độ học tập.

---

## 2. Đề xuất khung dữ liệu để thành viên nhận định (Cần chốt trước khi code)

### Khóa ngoại phụ thuộc
- **`hoc_vien`** → `ForeignKey("accounts.Employee", on_delete=models.CASCADE)`
- **`course`** → `ForeignKey("courses.Course", on_delete=models.CASCADE)` *(chốt với Thành viên 2)*
- **`lesson`** → `ForeignKey("lessons.Lesson", on_delete=models.CASCADE)` *(chốt với Thành viên 3)*

### Bảng đề xuất trong `backend/apps/enrollments/models.py`
1. **`Enrollment` (Ghi danh khóa học):**
   - `course (*)` + `hoc_vien (*)` (`unique_together = ("course", "hoc_vien")`)
   - `trang_thai` (`CHO_DUYET`, `DANG_HOC`, `HOAN_THANH`, `DA_HUY`)
   - `nguoi_duyet` (FK `accounts.Employee`, nullable)
   - `tien_do_phan_tram` (0–100, tự tính lại khi hoàn thành bài học)
   - `ngay_ghi_danh`, `ngay_hoan_thanh`
2. **`LessonProgress` (Tiến độ từng bài giảng):**
   - `enrollment (*)` (FK `Enrollment`)
   - `lesson (*)` (FK `Lesson`) (`unique_together = ("enrollment", "lesson")`)
   - `da_hoan_thanh` (Boolean)
   - `thoi_diem_hoan_thanh`

---

## 3. Việc thành viên cần nhận định và trả lời trước khi code
1. **Cơ chế ghi danh:**
   - Học viên tự bấm "Đăng ký khóa học" (vào thẳng `DANG_HOC` hay chờ `CHO_DUYET`?), kết hợp với chức năng Admin/QLĐT gán hàng loạt học viên theo Phòng ban/Đơn vị (`organizations.DonVi`)?
2. **Công thức tính tiến độ `%`:**
   - `số bài đã hoàn thành / tổng số bài của khóa * 100`. Nếu khóa học có bài kiểm tra bắt buộc (phân hệ 5), có cần đạt bài kiểm tra mới chuyển `HOAN_THANH` không?
3. **Phân quyền xem danh sách học viên:**
   - Giảng viên chỉ xem được học viên của khóa mình dạy; Học viên chỉ xem được khóa học của chính mình ("Khóa học của tôi").
4. **File dự kiến tạo:**
   - Backend: `backend/apps/enrollments/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/enrollments/` (`MyCoursesPage.tsx`, `EnrollmentsManagePage.tsx`, `paths.ts`, `routes.ts`)
