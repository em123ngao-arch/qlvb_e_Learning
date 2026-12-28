# Phân Hệ 1 — Nền Tảng Hệ Thống & Dashboard Tổng Hợp

- **Phụ trách:** Nhóm trưởng (`em123ngao-arch`)
- **Trạng thái:** Đã hoàn thiện Giai đoạn 1 (Baseline), nạp đủ 38 quyền RBAC GĐ2 (`0005_seed_phase2_permissions`), triển khai Phân hệ `courses` & nối KPI `totalCourses` thật trên Dashboard — tiếp tục review/merge PR và tổng hợp số liệu từ `lessons`, `enrollments`, `assessments`.

---

## 1. Các module nền đã hoàn thiện (4 thành viên dùng chung)

| App Backend | URL Prefix | Trang Frontend | Mô tả |
|---|---|---|---|
| `authorization` | `/api/roles/`, `/api/permissions/`, `/api/auth/me/permissions/` | `/roles` | RBAC theo `codename`, ma trận phân quyền theo module, 3 nhóm chuẩn (`ADMIN`, `GV`, `HV`) |
| `organizations` | `/api/organizations/regions/`, `/api/organizations/units/` | `/organizations` | Cơ cấu 2 cấp Khối → Đơn vị/Phòng ban, tự sinh STT, ẩn/hiện nội bộ (`is_public`), xuất Excel |
| `accounts` (Position) | `/api/positions/` | `/positions` | Danh mục chức vụ theo STT ưu tiên, tải file mẫu & import Excel |
| `accounts` (Employee & Auth) | `/api/auth/`, `/api/accounts/employees/` | `/login`, `/employees`, `/profile` | JWT Auth, Custom User `Employee`, kiêm nhiệm, che năm sinh `dd/mm/----`, reset password + audit, import/export Excel |
| `dashboard` | `/api/dashboard/overview/` | `/dashboard` | Tổng quan KPI và biểu đồ phân bố nhân sự theo đơn vị |

---

## 2. Nhiệm vụ của Nhóm trưởng trong Giai đoạn 2

1. **Quản trị Git & Baseline:** Duyệt/merge PR của 4 thành viên vào `staging`, giải quyết xung đột migration hoặc file dùng chung (`config/urls.py`, `rbac_seed.py`, `constants.ts`).
2. **Nâng cấp Dashboard E-Learning (`/dashboard`):**
   - Sau khi `courses`, `enrollments`, `assessments` đi vào hoạt động, cập nhật `backend/apps/dashboard/views.py` và `frontend/src/pages/dashboard/DashboardPage.tsx` để hiển thị số liệu thật:
     - Tổng số khóa học đang mở (`totalCourses`).
     - Tổng lượt ghi danh / học viên đang học.
     - Khóa học mới cập nhật & biểu đồ tiến độ hoàn thành theo Khoa/Phòng ban.
3. **Thống nhất bổ sung hồ sơ Học viên (nếu cần):** Nếu nhóm thống nhất cần thêm Mã sinh viên / Lớp cho tài khoản nhóm `HV`, phối hợp mở rộng gọn trên `accounts` (hoặc app `enrollments`) để không ảnh hưởng bảng `accounts_employee` hiện tại.
