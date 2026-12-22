# ITC E-Learning — Nền Tảng Quản Lý Đào Tạo & Tổ Chức Nhân Sự

Hệ thống **E-Learning** xây dựng độc lập (greenfield) theo giao diện App Shell, Claymorphism 3D Design System (Clean Light / Sleek Dark) và kiến trúc Backend/Frontend chuẩn hóa từ đồ án QLVB&TL (ITC).

## Kiến trúc công nghệ

- **Backend:** Python 3.12+, Django 6.1, Django REST Framework, SimpleJWT, `openpyxl`, PostgreSQL 16 (Docker).
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Vitest, `pnpm`.

## Phân hệ Giai đoạn 1 (Đã hoàn thiện)

1. **App Shell & Giao diện chuẩn QLVB:** `MainLayout` (Sidebar Rail `72px` mở rộng `248px`/ghim, `AppHeader`, `AppFooter`), song ngữ VI/EN (`i18n`), Theme Sáng/Tối 1 chạm.
2. **Xác thực & Phân quyền RBAC (`/roles`):** JWT Auth (auto refresh token), `RbacBackend` kiểm quyền theo `codename`, ma trận phân quyền nhóm theo từng phân hệ.
3. **Đơn vị & Phòng ban (`/organizations`):** Cơ cấu 2 cấp **Khối/Khu vực** → **Đơn vị/Phòng ban**, tự động sinh STT ưu tiên (`max + 1`), phân biệt công khai/nội bộ (`is_public`), xuất danh bạ Excel.
4. **Danh mục Chức vụ (`/positions`):** Thứ bậc STT ưu tiên duy nhất, tải file mẫu & import hàng loạt `.xlsx` kiểm tra từng dòng.
5. **Cán bộ Nhân viên (`/employees`):** Custom User Model (`Employee`), kiêm nhiệm đa đơn vị/chức vụ, che năm sinh (`dd/mm/----`), ẩn cột nhóm quyền khi thiếu `view_full_cbnv`, import/export Excel, đặt lại mật khẩu có audit log, xác nhận mật khẩu admin khi xóa.
6. **Dashboard & Điểm nối Giai đoạn 2 (`/dashboard`, `/courses`):** Dashboard thống kê nhân sự & đơn vị thực tế từ DB; sẵn sàng điểm nối module **Khóa học & Bài giảng**.

## Cài đặt và chạy local

Yêu cầu: Docker Desktop đang chạy, Node.js `>=22.22.2`, `pnpm`, Python `>=3.12`.

```bash
# 1. Cài Frontend + Dựng PostgreSQL Docker + Migrate + Seed dữ liệu mẫu
pnpm bootstrap

# 2. Chạy Backend API (cổng 8000)
pnpm runserver

# 3. Chạy Frontend Vite Dev Server (cổng 5173)
pnpm dev
```

Tài khoản mẫu sau khi `pnpm bootstrap` (mật khẩu đọc từ biến môi trường hoặc giá trị dev mặc định trong `.env.example`):
- Quản trị hệ thống: `admin` / `Admin@123456`
- Quản lý đào tạo: `qldt_demo` / `Demo@123456`
- Giảng viên: `giangvien_demo` / `Demo@123456`
- Học viên: `hocvien_demo` / `Demo@123456`

## Kiểm thử Quality Gate

```bash
pnpm lint
pnpm test
pnpm build
pnpm manage check
pnpm test:backend
```

## Tài liệu & Phân công nhóm 5 thành viên

- Đặc tả SRS & Quy trình Nghiệp vụ tổng thể: [docs/SRS_ELEARNING.md](docs/SRS_ELEARNING.md)
- Tổng quan & bảng phân công 5 người: [docs/README.md](docs/README.md)
- Quy trình Git & cài đặt cho thành viên: [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md)
- Mẫu nhận định nghiệp vụ trước khi code: [docs/MODULE_SPEC_TEMPLATE.md](docs/MODULE_SPEC_TEMPLATE.md)
