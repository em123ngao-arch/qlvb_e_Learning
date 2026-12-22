# Quy Trình Git & Cài Đặt Local Cho Nhóm 5 Thành Viên

Repo chính thức: `https://github.com/em123ngao-arch/qlvb_e_Learning`

---

## 1. Cài đặt môi trường lần đầu (Mỗi thành viên chạy 1 lần)

Yêu cầu máy cài sẵn: **Docker Desktop** (đang mở), **Node.js `>= 22.22`**, **`pnpm`**, **Python `>= 3.12`**, **Git**.

```bash
git clone https://github.com/em123ngao-arch/qlvb_e_Learning.git
cd qlvb_e_Learning
git checkout staging
pnpm bootstrap
```

Lệnh `pnpm bootstrap` tự động:
1. Cài các gói Frontend (`frontend/node_modules`).
2. Khởi động container PostgreSQL 16 trên cổng `127.0.0.1:55432`.
3. Tạo môi trường ảo Python `backend/.venv` và cài `backend/requirements.txt`.
4. Chạy `migrate` và `seed_db --demo-data`.

### Chạy dự án hàng ngày
Mở 2 terminal:
- Terminal 1 (Backend): `pnpm runserver` (`http://127.0.0.1:8000`)
- Terminal 2 (Frontend): `pnpm dev` (`http://localhost:5173`)

Tài khoản test sẵn:
- Quản trị hệ thống (`ADMIN`): `admin` / `Admin@123456`
- Quản lý đào tạo (`QLDT`): `qldt_demo` / `Demo@123456`
- Giảng viên (`GV`): `giangvien_demo` / `Demo@123456`
- Học viên (`HV`): `hocvien_demo` / `Demo@123456`

---

## 2. Mô hình nhánh Git

- **`main`**: Nhánh ổn định để báo cáo/demo cho giảng viên (chỉ Nhóm trưởng merge từ `staging`).
- **`staging`**: Nhánh tích hợp chung của cả 5 thành viên.
- **`feat/<ten-module>-<mo-ta>`**: Nhánh tính năng cá nhân tách ra từ `staging`.

> **Tuyệt đối không code hoặc `git push` trực tiếp lên `main` và `staging`.**

---

## 3. Quy trình làm 1 tính năng (Từ lúc nhận việc đến khi Merge PR)

```bash
# 1. Đồng bộ code mới nhất từ staging
git checkout staging
git pull origin staging

# 2. Tạo nhánh tính năng mới
git checkout -b feat/courses-crud

# 3. Code và viết test cho phần mình phụ trách
# ...

# 4. Chạy đủ bộ kiểm tra Quality Gate trước khi push
pnpm lint
pnpm test
pnpm build
pnpm manage check
pnpm manage makemigrations --check --dry-run
pnpm test:backend

# 5. Commit theo từng nhóm file rõ ràng (không commit .env, node_modules, .venv)
git status
git add <danh-sach-file-da-sua>
git commit -m "feat(courses): them model va API CRUD khoa hoc"

# 6. Push nhánh lên GitHub và mở Pull Request về nhánh staging
git push -u origin feat/courses-crud
```

---

## 4. Lưu ý tránh xung đột (Conflict)

- **Migration Django:** Nếu sau khi bạn kéo `staging` về thấy có migration mới từ thành viên khác gây lệch số thứ tự, chạy `pnpm manage makemigrations --merge` hoặc hỏi Nhóm trưởng trước khi push.
- **File dùng chung** (`backend/config/urls.py`, `backend/apps/authorization/rbac_seed.py`, `frontend/src/lib/constants.ts`, `frontend/src/lib/navPermissions.ts`, `frontend/src/i18n/vi.json`): Chỉ thêm phần của module mình, giữ nguyên phần của nhóm khác.
