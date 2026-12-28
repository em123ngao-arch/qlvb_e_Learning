# Lộ Trình Thực Hiện Đồ Án (Rút Gọn 3 Tuần Code) — ITC E-Learning

- **Môn học:** Django nâng cao (`MĐ501912`) — `4` tín chỉ (`30` LT + `60` TH = `90` tiết, `18` buổi học thực tế)
- **Lớp:** `501_DNC_HK2_26.27_CD25CLC` | **Giảng viên:** Trần Phương Duy | **Phòng:** `A.208`
- **Lịch học:** **Thứ Tư** (`02/12/2026 – 03/03/2027`) & **Thứ Bảy** (`05/12/2026 – 06/03/2027`), sáng tiết `1–5`
- **Mốc Tết Đinh Mùi 2027:** Mùng 1 Tết rơi đúng **Thứ Bảy `06/02/2027`**
- **Chiến lược:** Hoàn thành toàn bộ code MVP trong **3 tuần (`26/12/2026 – 16/01/2027`)**, dành cuối tháng 1 để review/test/fix, nghỉ Tết trọn vẹn và dành tháng 2 tập trung các môn học khác trước khi báo cáo cuối kỳ.

---

## 1. Lộ trình theo từng buổi học (T4 & T7)

| Buổi học | Giai đoạn | Mục tiêu & Sản phẩm bàn giao | Phụ trách |
|---|---|---|---|
| **02/12 – 23/12/2026** *(Đã qua)* | GĐ1 — Nền tảng | Hoàn thiện App Shell QLVB, Auth JWT, Phòng ban, Chức vụ, CBNV, RBAC và bộ tài liệu SRS | Nhóm trưởng |
| **T7 `26/12/2026`** *(Bắt đầu GĐ2)* | Báo cáo hiện trạng & Chốt quyền | Báo cáo GĐ1 + SRS + chuẩn hóa 3 role (`ADMIN`, `GV`, `HV`). Sau buổi học: bật Docker chạy `migrate`/`test:backend` bản bỏ `QLDT` & push; 3 bạn accept invite + mời Bảo Duy; chạy `pnpm bootstrap` | Nhóm trưởng + cả nhóm |
| **T4 `30/12/2026`** *(Tuần 1 — Đã hoàn thành đợt 1)* | Chốt phân công + FK gốc `Course` + RBAC GĐ2 | Chốt tên 5 thành viên vào [README.md](README.md). **Nhóm trưởng hoàn tất 11 quyền RBAC GĐ2 (`0005_seed_phase2_permissions`) + toàn bộ module `courses` (BE + FE + seed demo) + nối `totalCourses` lên Dashboard** để mở FK gốc `courses.Course` cho 4 bạn | Nhóm trưởng (`em123ngao-arch`) + cả nhóm |
| **T7 `02/01/2027`** *(Tuần 1)* | Xong Backend 3 module còn lại | `lessons` (Lâm Chí Vĩ), `enrollments` (nguyenduyquan0609-cyber), `assessments` (Bảo Duy + Dawan_06) xong model (`on_delete=PROTECT`), migration & API CRUD cơ bản trên nhánh `feat/*`, mở PR đợt 1 vào `staging` | Lâm Chí Vĩ, nguyenduyquan0609-cyber, Bảo Duy, Dawan_06 |
| **T4 `06/01/2027`** *(Tuần 2)* | Xong Frontend cơ bản | Hoàn thiện màn hình chính (dùng `MainLayout` + `apiClient` có sẵn): chương/bài giảng (`lessons`), ghi danh (`enrollments`), quản lý câu hỏi & tạo Quiz (`assessments`) | Lâm Chí Vĩ, nguyenduyquan0609-cyber, Bảo Duy, Dawan_06 |
| **T7 `09/01/2027`** *(Tuần 2)* | Liên thông luồng chính | Nối học → đánh dấu hoàn thành → tự tính `%` tiến độ (`lessons` + `enrollments`); làm/nộp bài tự chấm giấu `dap_an_dung` & khôi phục lượt thi dở dang (`assessments`) | Lâm Chí Vĩ, nguyenduyquan0609-cyber, Dawan_06, Bảo Duy |
| **T4 `13/01/2027`** *(Tuần 3)* | Dashboard tổng hợp + Excel | Nhóm trưởng nâng cấp **Dashboard tổng hợp** (ghi danh, hoàn thành theo Khoa), hoàn thiện xuất Excel ghi danh/bảng điểm; chạy Quality Gate | NT + nguyenduyquan0609-cyber + Dawan_06 |
| **T7 `16/01/2027`** *(Tuần 3)* | **FEATURE FREEZE** | **Chốt toàn bộ code MVP**, merge hết PR vào `staging` — không thêm tính năng mới sau ngày này | Cả nhóm |
| **T4 `20/01` – T7 `23/01/2027`** | **Review & Test chéo** | Test E2E xuyên suốt 3 role (`ADMIN`, `GV`, `HV`), kiểm tra object-level permission (GV A không xem/sửa khóa GV B), sửa lỗi, dọn seed demo | Cả nhóm |
| **T4 `27/01` – T7 `30/01/2027`** | Đóng gói trước Tết | Cập nhật [SRS_ELEARNING.md](SRS_ELEARNING.md) khớp code thật, làm slide, merge `staging` → `main` bản ổn định | Cả nhóm |
| **`03/02 – 13/02/2027`** | Nghỉ Tết Đinh Mùi | Nghỉ hoàn toàn *(Mùng 1 Tết: T7 `06/02/2027`)* | Nghỉ |
| **`17/02 – 27/02/2027`** | Ôn môn khác & Tổng duyệt | Dành thời gian học/ôn môn khác; chạy 1 buổi **tổng duyệt demo nhẹ vào T7 `27/02/2027`** trên máy sạch (`pnpm bootstrap`) | Cả nhóm |
| **T4 `03/03` & T7 `06/03/2027`** | **Báo cáo cuối môn** | Báo cáo / vấn đáp bảo vệ đồ án cuối kỳ trước thầy Trần Phương Duy, chốt tag bản nộp trên GitHub | Cả nhóm |

*(Ghi chú: Lịch nghỉ Tết thực tế của trường có thể dài hơn 2 tuần hoặc thầy chốt hạn chấm sớm hơn `06/03/2027`; mốc **Feature Freeze `16/01/2027`** giúp nhóm luôn ở thế chủ động.)*

---

## 2. Phân tầng ưu tiên (MVP bắt buộc vs. Mở rộng nếu dư giờ)

| Nhóm | Hạng mục | Thời điểm |
|---|---|---|
| **Bắt buộc trước `16/01/2027` (MVP)** | CRUD đầy đủ 4 module (`courses`, `lessons`, `enrollments`, `assessments`), RBAC 3 role + kiểm quyền theo sở hữu (`GV`/`HV`), ghi danh `CHO_DUYET` → duyệt `DANG_HOC` & gán theo `DonVi`, upload `.mp4/.pdf` nhỏ hoặc link video, tính `%` tiến độ + xét `Quiz.is_required`, thi trắc nghiệm giấu `dap_an_dung` & tự chấm điểm, Dashboard KPI thật, xuất Excel ghi danh/bảng điểm | Tuần 1–3 (`26/12 – 16/01`) |
| **Mở rộng (chỉ làm nếu dư giờ)** | Import câu hỏi trắc nghiệm từ Excel, nối UI tự sửa hồ sơ `ProfilePage.tsx`, xuất chứng chỉ PDF, thông báo email, random đề riêng theo từng lượt thi, streaming video lớn (HLS) | Chỉ xét trong `20/01 – 23/01` hoặc để ngoài phạm vi |

---

## 3. Quality Gate bắt buộc trước mỗi lần merge vào `staging`

```bash
pnpm lint
pnpm test
pnpm build
pnpm manage check
pnpm manage makemigrations --check --dry-run
pnpm test:backend
```

- Mỗi buổi học T4/T7 dành 5–10 phút review & merge PR nhỏ, **không dồn đến `16/01/2027` mới ghép 4 nhánh cùng lúc**.
- Thành viên tuân thủ đầy đủ quy trình nhánh Git tại [GIT_WORKFLOW.md](GIT_WORKFLOW.md).
