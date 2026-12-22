# Phân Hệ 5 — Ngân Hàng Câu Hỏi, Kiểm Tra Trắc Nghiệm & Chấm Điểm (`assessments`)

- **Phụ trách:** Thành viên 5 (Bảo Duy)
- **Trạng thái:** `[ ] Chờ access GitHub, nhận định chi tiết & Nhóm trưởng duyệt`

---

## 1. Mục tiêu phân hệ
Xây dựng ngân hàng câu hỏi trắc nghiệm gắn theo Khóa học, tạo bài kiểm tra/đề thi có giới hạn thời gian, cho học viên làm bài trực tuyến, chấm điểm tự động và lưu lịch sử kết quả.

---

## 2. Đề xuất khung dữ liệu để thành viên nhận định (Cần chốt trước khi code)

### Khóa ngoại phụ thuộc
- **`course`** → `ForeignKey("courses.Course", on_delete=models.CASCADE)` *(chốt với Thành viên 2)*
- **`hoc_vien` / `nguoi_tao`** → `ForeignKey("accounts.Employee", on_delete=models.CASCADE)`

### Bảng đề xuất trong `backend/apps/assessments/models.py`
1. **`Question` (Ngân hàng câu hỏi):**
   - `course (*)` (FK `Course`), `noi_dung (*)`, `lua_chon_a (*)`, `lua_chon_b (*)`, `lua_chon_c`, `lua_chon_d`, `dap_an_dung (*)` (`A`/`B`/`C`/`D`), `muc_do` (`DE`/`TRUNG_BINH`/`KHO`)
2. **`Quiz` (Bài kiểm tra):**
   - `course (*)`, `tieu_de (*)`, `thoi_gian_phut (*)` (mặc định 15–45 phút), `diem_dat (*)` (vd: 5.0 hoặc 70%), `so_lan_lam_toi_da` (mặc định 1–3), `is_published`
   - `questions` (`ManyToManyField(Question)`)
3. **`QuizAttempt` (Lượt làm bài của học viên):**
   - `quiz (*)`, `hoc_vien (*)`, `bat_dau_luc`, `nop_bai_luc`, `diem_so`, `so_cau_dung`, `tong_cau`, `dat` (Boolean)
4. **`QuizAnswer` (Chi tiết từng câu đã chọn):**
   - `attempt (*)`, `question (*)`, `lua_chon` (`A`/`B`/`C`/`D`), `dung` (Boolean)

---

## 3. Việc thành viên cần nhận định và trả lời trước khi code
1. **Bảo mật đáp án (Rất quan trọng):**
   - API lấy đề thi cho Học viên làm bài **TUYỆT ĐỐI KHÔNG trả về trường `dap_an_dung`**; chỉ trả về đáp án đúng sau khi đã nộp bài (nếu cấu hình cho xem lại bài).
2. **Kiểm tra điều kiện thi:**
   - Học viên phải có `Enrollment` trạng thái `DANG_HOC` của khóa đó mới được vào thi, và chặn nộp quá thời gian (`bat_dau_luc + thoi_gian_phut`) hoặc vượt `so_lan_lam_toi_da`.
3. **Thang điểm & Thống kê:**
   - Quy đổi thang điểm `10` hay `%`? Giảng viên xem được bảng điểm tất cả học viên trong khóa mình dạy + xuất Excel bảng điểm (dùng `openpyxl` giống các phân hệ nền).
4. **File dự kiến tạo:**
   - Backend: `backend/apps/assessments/` (`models.py`, `serializers.py`, `views.py`, `urls.py`, `tests.py`)
   - Frontend: `frontend/src/pages/assessments/` (`QuizManagePage.tsx`, `QuizTakePage.tsx`, `QuizResultPage.tsx`, `paths.ts`, `routes.ts`)
