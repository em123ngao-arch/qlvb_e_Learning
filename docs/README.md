# Tài Liệu Hệ Thống & Phân Công Nhóm 5 Thành Viên — ITC E-Learning

Thư mục `docs/` chứa toàn bộ tài liệu **SRS & Quy trình nghiệp vụ**, quy chuẩn kỹ thuật, quy trình Git và đặc tả từng phân hệ để **5 thành viên** phối hợp phát triển **Giai đoạn 2 (Nghiệp vụ E-Learning)** trên nền tảng Giai đoạn 1 đã hoàn thiện.

- **Tài liệu SRS & Quy trình Nghiệp vụ tổng thể:** [SRS_ELEARNING.md](SRS_ELEARNING.md)
- **Quy trình Git & Cài đặt Local:** [GIT_WORKFLOW.md](GIT_WORKFLOW.md)
- **Mẫu điền nhận định nghiệp vụ:** [MODULE_SPEC_TEMPLATE.md](MODULE_SPEC_TEMPLATE.md)

---

## 1. Bảng phân công 5 thành viên (Đề xuất chốt)

| STT | Thành viên | Phân hệ phụ trách | Trạng thái | Tài liệu chi tiết |
|---|---|---|---|---|
| **1** | **Nhóm trưởng** (`em123ngao-arch`) | Nền tảng (Layout, RBAC, Phòng ban, Chức vụ, CBNV) + Dashboard tổng hợp + Review/Merge PR | Đã xong Giai đoạn 1 (Baseline) | [01_nen_tang_dashboard.md](modules/01_nen_tang_dashboard.md) |
| **2** | **Thành viên 2** | Quản lý Khóa học & Danh mục môn học (`courses`) | Chờ nhận định & code | [02_courses.md](modules/02_courses.md) |
| **3** | **Thành viên 3** | Chương mục & Bài giảng đa phương tiện (`lessons`) | Chờ nhận định & code | [03_lessons.md](modules/03_lessons.md) |
| **4** | **Thành viên 4** | Lớp học, Ghi danh học viên & Tiến độ (`enrollments`) | Chờ nhận định & code | [04_enrollments.md](modules/04_enrollments.md) |
| **5** | **Thành viên 5** (Bảo Duy) | Bài kiểm tra trắc nghiệm & Chấm điểm (`assessments`) | Chờ access GitHub & nhận định | [05_assessments.md](modules/05_assessments.md) |

---

## 2. Quy chuẩn kiến trúc bắt buộc (Không tự chế lệch chuẩn)

1. **Dùng chung User & Cơ cấu tổ chức nền:**
   - Giảng viên, Học viên, Người tạo khóa học đều tham chiếu tới **`accounts.Employee`** (`settings.AUTH_USER_MODEL`).
   - Khoa / Phòng ban / Đơn vị tổ chức tham chiếu tới **`organizations.DonVi`**.
   - **Không tạo bảng User hoặc Phòng ban mới.**
2. **Dùng chung Phân quyền RBAC (`authorization`):**
   - Mọi API mới dùng `@permission_classes([IsAuthenticated, require_permission("<codename>")])`.
   - 4 nhóm quyền chuẩn của hệ thống: `ADMIN` (Quản trị), `QLDT` (Quản lý đào tạo), `GV` (Giảng viên), `HV` (Học viên).
   - Khi thêm quyền mới, khai báo vào `backend/apps/authorization/rbac_seed.py` kèm migration đồng bộ.
3. **Dùng chung App Shell Frontend (`MainLayout`):**
   - Đặt code màn hình mới tại `frontend/src/pages/<ten_module>/`.
   - Mỗi module tự khai báo `paths.ts` và `routes.ts` theo mẫu sẵn có; `router.tsx` và `lib/routes.ts` tự động nhận diện qua `import.meta.glob`.
   - Gọi API qua `apiClient` (`@lib/apiClient`), giữ cỡ chữ tối thiểu `text-xs` (`14px`) và dùng CSS tokens trong `frontend/src/styles/global.css` (hỗ trợ cả Light & Dark mode).
4. **Quy tắc riêng theo nhóm:**
   - Mỗi thành viên chỉ sửa/tạo app Backend và thư mục Page Frontend thuộc phạm vi mình; khi cần sửa file dùng chung (`constants.ts`, `navPermissions.ts`, `rbac_seed.py`, `dashboard/`), báo Nhóm trưởng hoặc tách PR nhỏ rõ ràng.

---

## 3. Lộ trình làm việc cho 4 thành viên

1. **Bước 1 — Cài đặt chạy được bản Baseline:** Clone repo, chạy `pnpm bootstrap`, khởi động `pnpm runserver` + `pnpm dev` và đăng nhập thử bằng `admin` / `Admin@123456`.
2. **Bước 2 — Nhận định nghiệp vụ (1–2 ngày):** Đọc file phân hệ của mình trong `docs/modules/` và điền đầy đủ theo mẫu [MODULE_SPEC_TEMPLATE.md](MODULE_SPEC_TEMPLATE.md), gửi PR tài liệu hoặc nộp Nhóm trưởng chốt Schema/FK.
3. **Bước 3 — Triển khai code trên nhánh riêng:** Làm theo [GIT_WORKFLOW.md](GIT_WORKFLOW.md), tạo nhánh từ `staging` (`feat/<module>-<ten>`), chạy đủ Quality Gate trước khi mở PR.
