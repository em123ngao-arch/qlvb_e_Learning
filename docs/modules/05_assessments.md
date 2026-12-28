# Phân Hệ 5 — Ngân Hàng Câu Hỏi, Kiểm Tra Trắc Nghiệm & Chấm Điểm (`assessments`)

- **Phụ trách (Chia đôi tải):**
  - **Phần A (Core Backend & Quản trị đề):** Thành viên 5 — **`Bảo Duy`** (`Question`, `Quiz`, `QuizAttempt`, `QuizAnswer`, API `/start/` khôi phục F5, chấm thang 10 & `QuizManagePage`)
  - **Phần B (Giao diện thi, Bảng điểm & Excel):** Thành viên 2 — **`Dawan_06`** (`domanhquang2006-ops`) (`QuizTakePage`, `QuizResultPage`, xuất Excel `openpyxl` & kiểm thử luồng thi; *dự phòng dựng core BE nếu Bảo Duy chưa vào repo sau `30/12`*)
- **Trạng thái:** `[ ] Sẵn sàng code (đã có FK courses.Course và 3 quyền quiz trong rbac_seed.py — hạn PR BE T7 02/01/2027)`

---

## 1. Mục tiêu phân hệ
Xây dựng ngân hàng câu hỏi trắc nghiệm gắn theo Khóa học, tạo bài kiểm tra/đề thi có giới hạn thời gian, cho học viên làm bài trực tuyến, chấm điểm tự động và lưu lịch sử kết quả.

---

## 2. Khung dữ liệu chuẩn (Đã chốt `on_delete=PROTECT`)

### Khóa ngoại phụ thuộc
- **`course`** → `ForeignKey("courses.Course", on_delete=models.PROTECT)`
- **`hoc_vien` / `nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.PROTECT)`

### Bảng trong `backend/apps/assessments/models.py`
1. **`Question` (Ngân hàng câu hỏi):**
   - `course (*)` (FK `Course`, `PROTECT`), `noi_dung (*)`, `lua_chon_a (*)`, `lua_chon_b (*)`, `lua_chon_c`, `lua_chon_d`, `dap_an_dung (*)` (`A`/`B`/`C`/`D`), `muc_do` (`DE`/`TRUNG_BINH`/`KHO`)
2. **`Quiz` (Bài kiểm tra):**
   - `course (*)` (FK `Course`, `PROTECT`), `tieu_de (*)`, `thoi_gian_phut (*)` (mặc định 15–45 phút), `diem_dat (*)` (thang **`10`**, vd: `5.0`), `so_lan_lam_toi_da` (mặc định 1–3), `is_required` (`BooleanField`, mặc định `False` — dùng để xét điều kiện `HOAN_THANH` khóa học ở phân hệ `enrollments`), `is_published` (`BooleanField`, mặc định `False`)
   - `questions` (`ManyToManyField(Question)`)
3. **`QuizAttempt` (Lượt làm bài của học viên):**
   - `quiz (*)` (FK `Quiz`, `PROTECT`), `hoc_vien (*)` (FK `Employee`, `PROTECT`), `bat_dau_luc`, `nop_bai_luc` (nullable khi đang làm), `diem_so` (thang `10`), `so_cau_dung`, `tong_cau`, `dat` (Boolean)
4. **`QuizAnswer` (Chi tiết từng câu đã chọn):**
   - `attempt (*)` (FK `QuizAttempt`, `PROTECT`), `question (*)` (FK `Question`, `PROTECT`), `lua_chon` (`A`/`B`/`C`/`D`), `dung` (Boolean)

---

## 3. Quy tắc nghiệp vụ đã chốt (SRS v1.2)
1. **Bảo mật đáp án & Toàn vẹn lịch sử thi:**
   - API lấy đề thi cho `HV` **TUYỆT ĐỐI KHÔNG trả về trường `dap_an_dung`** trong khi đang làm bài; chỉ hiển thị kết quả điểm và đáp án đúng sau khi đã nộp bài (nếu bật cấu hình cho xem lại).
   - **Chặn sửa nội dung / `dap_an_dung` hoặc xóa câu hỏi đã xuất hiện trong bất kỳ `QuizAttempt` nào** (chỉ cho tạo câu hỏi mới để tránh sai lệch lịch sử điểm).
   - **Bộ câu hỏi cố định theo `Quiz` ở MVP:** Chỉ xáo trộn thứ tự hiển thị câu hỏi khi trả đề thi (không sinh bộ câu random rời riêng từng lượt thi ở bản MVP).
2. **Điều kiện dự thi & Xử lý lượt thi dở dang (F5 / rớt mạng / hết giờ):**
   - `HV` phải có `Enrollment` trạng thái **`DANG_HOC`** của khóa học đó, và bài kiểm tra phải có `is_published=True`.
   - Khi gọi `POST /api/quizzes/{id}/start/`:
     - Nếu đang có `QuizAttempt` dở dang (`nop_bai_luc IS NULL`) **và chưa quá hạn** (`now <= bat_dau_luc + thoi_gian_phut + 30s`) → **trả lại đúng lượt đang làm** (không tạo mới, không trừ thêm lượt).
     - Nếu đang có lượt dở dang **nhưng đã quá hạn** → tự động đóng lượt và chấm các câu đã lưu (hoặc `0` điểm nếu chưa lưu) trước khi kiểm tra số lượt còn lại để mở lượt mới.
   - Chặn nộp bài vượt thời gian (`bat_dau_luc + thoi_gian_phut + 30s`) hoặc vượt `so_lan_lam_toi_da`.
   - Nếu `Quiz.is_required=True` và `dat=True`, kích hoạt kiểm tra cập nhật trạng thái `HOAN_THANH` cho `Enrollment` tương ứng (khi bài giảng đã đạt `100%`).
3. **Thang điểm, Quyền sở hữu & Xuất Excel:**
   - Quy đổi thống nhất **thang điểm `10`** (`round(so_cau_dung / tong_cau * 10, 2)`).
   - **Object-level Permission:** `HV` chỉ xem/làm bài của khóa đã ghi danh và chỉ xem `QuizAttempt` của chính mình; `GV` chỉ quản lý câu hỏi, đề thi và xem bảng điểm thuộc **khóa mình phụ trách** (`course.giang_vien_id == request.user.id`); `ADMIN` toàn quyền.
   - Xuất Excel bảng điểm dùng `openpyxl` giống các phân hệ nền. *(Lưu ý MVP: chức năng **import câu hỏi hàng loạt từ Excel** xếp vào nhóm mở rộng — chỉ làm sau khi luồng CRUD câu hỏi + thi tự chấm chạy ổn định.)*
4. **Quyền RBAC đã nạp sẵn trong `rbac_seed.py` (`0005_seed_phase2_permissions`):**
   - `manage_quiz`, `view_quiz_scores`, `take_quiz` *(dùng trực tiếp, không cần sửa `rbac_seed.py`)*.
5. **File dự kiến tạo:**
   - Backend: `backend/apps/assessments/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/assessments/` (`QuizManagePage.tsx`, `QuizTakePage.tsx`, `QuizResultPage.tsx`, `paths.ts`, `routes.ts`)
