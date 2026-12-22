# Mẫu Nhận Định Nghiệp Vụ & Đặc Tả Module (Nộp Nhóm Trưởng Duyệt Trước Khi Code)

> **Phân hệ:** `<Tên module>`  
> **Người phụ trách:** `<Họ tên / GitHub username>`  
> **Trạng thái:** `[ ] Chờ duyệt` / `[x] Đã chốt`

---

## 1. Mục tiêu & Phạm vi nghiệp vụ
- Module này giải quyết bài toán gì trong hệ thống E-Learning?
- **Nằm trong phạm vi:** ...
- **Không nằm trong phạm vi (thuộc module khác):** ...

---

## 2. Danh sách màn hình (Frontend)
| STT | Đường dẫn (URL) | Tên trang | Chức năng chính |
|---|---|---|---|
| 1 | `/...` | ... | Danh sách, tìm kiếm, lọc, phân trang |
| 2 | `/.../:id` | ... | Xem chi tiết / thao tác nghiệp vụ |

---

## 3. Thiết kế Dữ liệu (Models / Database)

*(Ghi chú rõ trường bắt buộc `(*)`, kiểu dữ liệu, ràng buộc khóa ngoại FK về `accounts.Employee` hoặc `organizations.DonVi`)*

### Bảng 1: `<ten_bang>`
| Tên cột | Kiểu dữ liệu | Bắt buộc `(*)` | Khóa ngoại / Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | BigAutoField | PK | — | Khóa chính |
| `...` | ... | `(*)` | ... | ... |

---

## 4. Hợp đồng API (Endpoints)

| Method | Endpoint | Mô tả | Quyền RBAC (`codename`) |
|---|---|---|---|
| `GET` | `/api/.../` | Lấy danh sách (có tìm kiếm, phân trang) | `view_...` |
| `POST` | `/api/.../` | Thêm mới (validate backend) | `add_...` |
| `PUT/PATCH` | `/api/.../<id>/` | Cập nhật | `change_...` |
| `DELETE` | `/api/.../<id>/` | Xóa (hoặc chuyển trạng thái) | `delete_...` |

---

## 5. Ma trận Phân quyền theo 4 Vai trò

| Hành động | `ADMIN` | `QLDT` | `GV` | `HV` | Ghi chú lọc dữ liệu (Row-level) |
|---|---|---|---|---|---|
| Xem danh sách | x | x | ... | ... | VD: GV chỉ thấy khóa mình dạy; HV chỉ thấy khóa đang mở |
| Thêm mới | x | ... | ... | ... | ... |
| Sửa | x | ... | ... | ... | ... |
| Xóa | x | ... | ... | ... | ... |

---

## 6. Quy tắc Validate & Edge Cases (Bắt buộc trả lời trước khi code)
1. Trường nào không được trùng (mã khóa học, tên trong cùng đơn vị...)?
2. Khi **Xóa** bản ghi đang được bảng khác tham chiếu (VD: Khóa học đã có bài giảng hoặc học viên ghi danh) thì xử lý thế nào (chặn xóa báo 400 hay cho xóa)?
3. Dung lượng / định dạng file upload (nếu có) giới hạn bao nhiêu MB, đuôi file nào được phép?
4. Các test case chính cần viết ở Backend & Frontend?
