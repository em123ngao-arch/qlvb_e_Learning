# Phân Hệ 3 — Chương Mục & Bài Giảng Đa Phương Tiện (`lessons`)

- **Phụ trách:** Thành viên 3 — **`Lâm Chí Vĩ`** (`lamchivi`)
- **Trạng thái:** `[ ] Sẵn sàng code (đã có FK courses.Course và 4 quyền *_lesson trong rbac_seed.py — hạn PR BE T7 02/01/2027)`

---

## 1. Mục tiêu phân hệ
Xây dựng cấu trúc nội dung học tập bên trong mỗi Khóa học (**Khóa học → Chương/Module → Bài giảng**), hỗ trợ upload và trình chiếu Video, tài liệu PDF, Slide và bài đọc văn bản.

---

## 2. Khung dữ liệu chuẩn (Đã chốt `on_delete=PROTECT`)

### Khóa ngoại phụ thuộc
- **`course`** → `ForeignKey("courses.Course", on_delete=models.PROTECT)` *(không dùng `CASCADE` để tránh xóa nhầm mất toàn bộ bài giảng)*
- **`nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.SET_NULL, null=True)`

### Bảng trong `backend/apps/lessons/models.py`
1. **`Chapter` (Chương mục):** `course (*)` (`PROTECT`), `tieu_de (*)`, `thu_tu (*)` (số nguyên dương, unique trong cùng `course`)
2. **`Lesson` (Bài giảng):**
   - `chapter (*)` (FK `Chapter`, `on_delete=models.PROTECT`)
   - `tieu_de (*)`
   - `loai_noi_dung (*)` (`VIDEO`, `PDF`, `SLIDE`, `TEXT`)
   - `noi_dung_text` (nếu là bài đọc)
   - `tep_dinh_kem` (`FileField` lưu theo `<module>/YYYY/MM/DD/<uuid>.<ext>` dưới `MEDIA_ROOT`)
   - `url_video_ngoai` (tùy chọn link video ngoài — khuyến khích dùng khi demo nhẹ máy)
   - `thoi_luong_phut` (số phút ước lượng)
   - `thu_tu (*)`
   - `is_preview` (cho phép xem thử trước khi ghi danh hay không)

---

## 3. Quy tắc nghiệp vụ đã chốt (SRS v1.2)
1. **Định dạng & giới hạn file upload (bắt buộc validate ở Backend):**
   - Video: `.mp4`, `.webm` tối đa **`100MB`** (hoặc dùng `url_video_ngoai` để tiết kiệm dung lượng ở MVP).
   - Tài liệu: `.pdf`, `.pptx`, `.docx` tối đa **`20MB`**.
   - Sai định dạng hoặc vượt dung lượng trả `400 Bad Request`; đổi tên file sang UUID theo ngày khi lưu.
2. **Quyền truy cập tệp bài giảng & Object-level Permission:**
   - Trả file/stream qua **API endpoint có kiểm quyền**, không expose URL `/media/` tự do.
   - `HV` chỉ xem/tải bài giảng khi có `Enrollment` trạng thái `DANG_HOC` hoặc `HOAN_THANH` của khóa đó (trừ bài `is_preview=True`).
   - `GV` chỉ thêm/sửa/xóa/xem quản trị chương mục và bài giảng thuộc **khóa do chính mình phụ trách** (`course.giang_vien_id == request.user.id`).
   - `ADMIN` toàn quyền trên mọi khóa học.
3. **Thứ tự học, Đánh số & Xóa:**
   - **Học tự do ở MVP:** Không khóa tuần tự bài 1 xong mới mở bài 2 để dễ kiểm thử & demo.
   - Đánh số thứ tự `thu_tu` tự động (`max + 1`) giống `Position` / `DonVi` trong nền tảng, chặn trùng `thu_tu` trong cùng khóa/chương.
   - **Chặn xóa `Chapter`** khi còn `Lesson`; **chặn xóa `Lesson`** khi đã có `LessonProgress` (bảo toàn dữ liệu học tập).
   - Khi thêm `Lesson` mới vào khóa đang `DANG_MO`, chỉ tính lại `%` tiến độ cho các `Enrollment` đang `DANG_HOC`; học viên đã `HOAN_THANH` trước đó giữ nguyên trạng thái.
4. **Quyền RBAC đã nạp sẵn trong `rbac_seed.py` (`0005_seed_phase2_permissions`):**
   - `view_lesson`, `add_lesson`, `change_lesson`, `delete_lesson` *(dùng trực tiếp, không cần sửa `rbac_seed.py`)*.
5. **File dự kiến tạo:**
   - Backend: `backend/apps/lessons/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/lessons/` (hoặc component tích hợp vào màn hình chi tiết Khóa học + trang trình chiếu bài học `LessonPlayerPage.tsx`)
