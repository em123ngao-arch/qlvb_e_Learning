# Phân Hệ 3 — Chương Mục & Bài Giảng Đa Phương Tiện (`lessons`)

- **Phụ trách:** Thành viên 3
- **Trạng thái:** `[ ] Chờ thành viên nhận định chi tiết & Nhóm trưởng duyệt`

---

## 1. Mục tiêu phân hệ
Xây dựng cấu trúc nội dung học tập bên trong mỗi Khóa học (**Khóa học → Chương/Module → Bài giảng**), hỗ trợ upload và trình chiếu Video, tài liệu PDF, Slide và bài đọc văn bản.

---

## 2. Đề xuất khung dữ liệu để thành viên nhận định (Cần chốt trước khi code)

### Khóa ngoại phụ thuộc
- **`course`** → `ForeignKey("courses.Course", on_delete=models.CASCADE)` *(Phối hợp chốt tên model `Course` với Thành viên 2 trước khi tạo migration)*
- **`nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.SET_NULL, null=True)`

### Bảng đề xuất trong `backend/apps/lessons/models.py`
1. **`Chapter` (Chương mục):** `course (*)`, `tieu_de (*)`, `thu_tu (*)` (số nguyên dương, unique trong cùng `course`)
2. **`Lesson` (Bài giảng):**
   - `chapter (*)` (FK `Chapter`)
   - `tieu_de (*)`
   - `loai_noi_dung (*)` (`VIDEO`, `PDF`, `SLIDE`, `TEXT`)
   - `noi_dung_text` (nếu là bài đọc)
   - `tep_dinh_kem` (`FileField` lưu theo `<module>/YYYY/MM/DD/<uuid>.<ext>` dưới `MEDIA_ROOT`)
   - `url_video_ngoai` (tùy chọn link video)
   - `thoi_luong_phut` (số phút ước lượng)
   - `thu_tu (*)`
   - `is_preview` (cho phép xem thử trước khi ghi danh hay không)

---

## 3. Việc thành viên cần nhận định và trả lời trước khi code
1. **Định dạng & giới hạn file upload:**
   - Video cho phép `.mp4`, `.webm` tối đa bao nhiêu MB? Tài liệu cho phép `.pdf`, `.pptx`, `.docx` tối đa bao nhiêu MB?
   - Kiểm tra cả định dạng lẫn dung lượng ở Backend (trả 400 nếu sai), không chỉ kiểm tra ở HTML `<input accept>`.
2. **Quyền truy cập tệp bài giảng:**
   - Học viên chưa ghi danh khóa học có được tải/xem trực tiếp link file bài giảng không (trừ bài `is_preview=True`)? Nên trả file qua API view kiểm quyền thay vì expose URL `/media/` tự do.
3. **Sắp xếp & Xóa:**
   - Quy tắc đánh số thứ tự tự động (`max + 1`) giống `Position` / `DonVi` trong nền tảng.
   - Chặn xóa Chương nếu còn Bài giảng, hoặc cho xóa kèm xác nhận?
4. **File dự kiến tạo:**
   - Backend: `backend/apps/lessons/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/lessons/` (hoặc component tích hợp vào màn hình chi tiết Khóa học + trang trình chiếu bài học `LessonPlayerPage.tsx`)
