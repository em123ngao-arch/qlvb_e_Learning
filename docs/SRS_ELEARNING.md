# TÀI LIỆU ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS) & QUY TRÌNH NGHIỆP VỤ
## HỆ THỐNG ĐÀO TẠO TRỰC TUYẾN & QUẢN TRỊ NHÂN SỰ (ITC E-LEARNING)

- **Mã dự án / Kho lưu trữ:** `github.com/em123ngao-arch/qlvb_e_Learning`
- **Môn học:** Đồ án Lập trình Web Python & Django (ITC)
- **Phiên bản tài liệu:** `1.0` (Cập nhật ngày `22/12/2026`)
- **Nhóm thực hiện:** Nhóm 5 thành viên (Nhóm trưởng: `em123ngao-arch`)
- **Trạng thái triển khai:**
  - **Giai đoạn 1 (Nền tảng & Tổ chức):** Đã hoàn thành 100% mã nguồn & kiểm thử (`main`, `staging`).
  - **Giai đoạn 2 (Nghiệp vụ E-Learning):** Đặc tả chuẩn để 5 thành viên triển khai song song.

---

## MỤC LỤC

1. [Giới thiệu & Phạm vi Hệ thống](#1-giới-thiệu--phạm-vi-hệ-thống)
2. [Tác nhân (Actors) & Ma trận Phân quyền RBAC](#2-tác-nhân-actors--ma-trận-phân-quyền-rbac)
3. [Quy trình Nghiệp vụ Trọng tâm (Business Workflows)](#3-quy-trình-nghiệp-vụ-trọng-tâm-business-workflows)
4. [Đặc tả Chi tiết Yêu cầu Chức năng (Use Cases)](#4-đặc-tả-chi-tiết-yêu-cầu-chức-năng-use-cases)
5. [Từ điển Dữ liệu & Sơ đồ ERD Toàn cục](#5-từ-điển-dữ-liệu--sơ-đồ-erd-toàn-cục)
6. [Yêu cầu Phi chức năng & Tiêu chuẩn Kỹ thuật](#6-yêu-cầu-phi-chức-năng--tiêu-chuẩn-kỹ-thuật)

---

## 1. GIỚI THIỆU & PHẠM VI HỆ THỐNG

### 1.1. Mục tiêu bài toán
Xây dựng nền tảng **ITC E-Learning** phục vụ đào tạo trực tuyến nội bộ và quản lý tổ chức nhân sự trên kiến trúc giao diện đồng nhất theo chuẩn hệ thống **QLVB&TL** (`MainLayout`, App Shell Clean Light / Sleek Dark Claymorphism 3D). Hệ thống hợp nhất quản lý cơ cấu phòng ban, chức vụ, hồ sơ cán bộ nhân viên (CBNV) với quy trình tổ chức khóa học, bài giảng đa phương tiện, ghi danh, theo dõi tiến độ và thi trắc nghiệm trực tuyến.

### 1.2. Thuật ngữ & Viết tắt
| Thuật ngữ / Mã | Ý nghĩa |
|---|---|
| **CBNV** | Cán bộ nhân viên (`accounts.Employee`, đồng thời là Custom User Model). |
| **RBAC** | Role-Based Access Control — Phân quyền dựa trên nhóm vai trò và `codename`. |
| **AuthN / AuthZ** | Authentication (Xác thực danh tính) / Authorization (Phân quyền thao tác). |
| **ADMIN** | Nhóm Quản trị hệ thống. |
| **QLDT** | Nhóm Quản lý đào tạo. |
| **GV** | Nhóm Giảng viên. |
| **HV** | Nhóm Học viên / Chuyên viên. |

### 1.3. Phạm vi theo 2 Giai đoạn & Phân công 5 thành viên
| Giai đoạn | Phân hệ | Người phụ trách | Trạng thái |
|---|---|---|---|
| **GĐ1 (Nền tảng)** | App Shell, Auth JWT, `organizations`, `positions`, `employees`, `authorization`, `dashboard` khung | Thành viên 1 (Nhóm trưởng) | **Đã hoàn thiện** |
| **GĐ2 (E-Learning)** | `courses` — Quản lý Khóa học & Danh mục môn học | Thành viên 2 | Đặc tả chuẩn bị code |
| **GĐ2 (E-Learning)** | `lessons` — Chương mục & Bài giảng (Video/PDF/Slide/Text) | Thành viên 3 | Đặc tả chuẩn bị code |
| **GĐ2 (E-Learning)** | `enrollments` — Lớp học, Ghi danh & Tiến độ học tập | Thành viên 4 | Đặc tả chuẩn bị code |
| **GĐ2 (E-Learning)** | `assessments` — Ngân hàng câu hỏi, Thi trắc nghiệm & Chấm điểm | Thành viên 5 (Bảo Duy) | Đặc tả chuẩn bị code |
| **GĐ2 (Tích hợp)** | Nâng cấp Dashboard số liệu E-Learning thật, review PR & kiểm thử liên phân hệ | Thành viên 1 (Nhóm trưởng) | Kế hoạch tích hợp cuối |

---

## 2. TÁC NHÂN (ACTORS) & MA TRẬN PHÂN QUYỀN RBAC

### 2.1. Mô tả các Tác nhân (Actors)
1. **Quản trị hệ thống (`ADMIN` / Superuser):** Quản lý toàn bộ cơ cấu Khối/Đơn vị, Chức vụ, Hồ sơ CBNV, Đặt lại mật khẩu, Phân quyền RBAC, và toàn quyền giám sát dữ liệu E-Learning.
2. **Quản lý đào tạo (`QLDT`):** Quản lý danh mục khóa học, tạo khóa học mới, phân công Giảng viên, duyệt ghi danh học viên (cá nhân hoặc theo Phòng ban), xem thống kê tiến độ và bảng điểm toàn hệ thống.
3. **Giảng viên (`GV`):** Chỉnh sửa mô tả khóa học được phân công, biên soạn Chương mục & Bài giảng (upload Video/PDF/Slide), quản lý Ngân hàng câu hỏi, tạo Bài kiểm tra và theo dõi tiến độ/điểm số học viên trong khóa mình dạy.
4. **Học viên / Chuyên viên (`HV`):** Xem danh sách khóa học đang mở, đăng ký/vào học khóa học đã ghi danh, xem Video/PDF/Slide, đánh dấu hoàn thành bài giảng, làm bài thi trắc nghiệm, xem kết quả thi cá nhân và tự cập nhật thông tin liên hệ cá nhân.

### 2.2. Phân biệt Xác thực (Authentication) & Phân quyền (Authorization)
- **Xác thực (`AuthN`):** Trả lời câu hỏi *"Bạn là ai?"*. Thực hiện tại `POST /api/auth/login/` qua tên đăng nhập hoặc email + mật khẩu; thành công trả về JWT `access` (hạn 8 giờ) và `refresh` (hạn 7 ngày). Sai thông tin hoặc chưa có token trả `401 Unauthorized`.
- **Phân quyền (`AuthZ`):** Trả lời câu hỏi *"Bạn được làm gì?"*. Thực hiện trên mọi API thông qua `RbacBackend` và `require_permission("<codename>")` (kiểm tra `codename` trần không phụ thuộc `app_label`). Thiếu quyền trả `403 Forbidden`.

### 2.3. Ma trận Phân quyền Tổng hợp
| Phân hệ | Quyền (`codename`) | `ADMIN` | `QLDT` | `GV` | `HV` |
|---|---| :---: | :---: | :---: | :---: |
| **Phòng ban** | `view_donvi`, `export_donvi` | x | x | x (view/export) | x (view) |
| **Phòng ban** | `add_donvi`, `change_donvi`, `delete_donvi` | x | x (add/change) | — | — |
| **Chức vụ** | `view_chucvu` | x | x | x | x |
| **Chức vụ** | `add_chucvu`, `change_chucvu`, `delete_chucvu`, `import_chucvu` | x | x (add/change) | — | — |
| **CBNV** | `view_list_cbnv`, `change_self_cbnv` | x | x | x | x |
| **CBNV** | `view_full_cbnv`, `export_cbnv` | x | x | — | — |
| **CBNV** | `add_cbnv`, `change_full_cbnv`, `delete_cbnv`, `import_cbnv`, `approve_password_reset_cbnv` | x | — | — | — |
| **Phân quyền** | `view_nhomquyen`, `add_nhomquyen`, `change_nhomquyen`, `delete_nhomquyen` | x (bắt buộc) | — | — | — |
| **Khóa học** | `view_course` | x | x | x | x |
| **Khóa học** | `add_course`, `change_course`, `delete_course` | x | x | x (chỉ khóa mình dạy) | — |
| **Bài giảng** | `view_lesson`, `add_lesson`, `change_lesson`, `delete_lesson` | x | x | x (khóa mình dạy) | x (view khóa đã ghi danh) |
| **Ghi danh** | `view_enrollment`, `add_enrollment`, `approve_enrollment`, `delete_enrollment` | x | x | x (view khóa mình dạy) | x (tự đăng ký & xem của mình) |
| **Trắc nghiệm** | `manage_quiz`, `view_quiz_scores`, `take_quiz` | x | x | x (`manage_quiz`, `view_quiz_scores`) | x (`take_quiz`) |

---

## 3. QUY TRÌNH NGHIỆP VỤ TRỌNG TÂM (BUSINESS WORKFLOWS)

### 3.1. Luồng Nghiệp vụ Tổng thể (End-to-End Flow)

```mermaid
flowchart LR
    A["GĐ1: Quản trị Tổ chức (Khối -> Đơn vị -> Chức vụ -> CBNV)"] --> B["GĐ2: QLDT/Admin tạo Khóa học & Gán Giảng viên"]
    B --> C["Giảng viên tạo Chương mục & Upload Bài giảng (Video/PDF/Slide)"]
    C --> D["Học viên đăng ký hoặc được gán Ghi danh vào Khóa học"]
    D --> E["Học viên học bài & Hệ thống cập nhật Tiến độ (%)"]
    E --> F["Học viên làm Bài kiểm tra trắc nghiệm"]
    F --> G["Server chấm điểm tự động & Xét hoàn thành khóa học"]
    G --> H["Dashboard tổng hợp KPI & Báo cáo Excel"]
```

### 3.2. Quy trình Xác thực & Kiểm soát Truy cập (AuthN + AuthZ)

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant FE as Frontend (React + apiClient)
    participant Auth as Backend Auth (SimpleJWT)
    participant RBAC as RbacBackend & View Guard

    U->>FE: Nhập username/email và password tại /login
    FE->>Auth: POST /api/auth/login/
    alt Tài khoản bị khóa hoặc sai thông tin
        Auth-->>FE: 401 Unauthorized / 403 Forbidden
        FE-->>U: Hiển thị thông báo lỗi cụ thể
    else Đăng nhập hợp lệ
        Auth-->>FE: 200 OK (access token, refresh token, user profile)
        FE->>RBAC: GET /api/auth/me/permissions/
        RBAC-->>FE: Danh sách codename quyền của user
        FE->>U: Điều hướng vào /dashboard và lọc Sidebar theo quyền
    end
    U->>FE: Gọi nghiệp vụ (vd: GET /api/courses/)
    FE->>RBAC: Request kèm Header Authorization Bearer
    RBAC->>RBAC: Kiểm tra token & require_permission("view_course")
    alt Thiếu quyền
        RBAC-->>FE: 403 Forbidden
    else Đủ quyền
        RBAC-->>FE: 200 OK + Dữ liệu theo phạm vi vai trò
    end
```

### 3.3. Vòng đời Trạng thái Khóa học & Ghi danh

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NHAP: Tạo khóa học mới
    NHAP --> DANG_MO: Xuất bản khóa học
    DANG_MO --> DA_DONG: Kết thúc / Đóng đăng ký
    DA_DONG --> DANG_MO: Mở lại khóa học
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> CHO_DUYET: Học viên tự đăng ký
    [*] --> DANG_HOC: QLDT/Admin gán trực tiếp
    CHO_DUYET --> DANG_HOC: QLDT/Admin phê duyệt
    CHO_DUYET --> DA_HUY: Từ chối / Học viên hủy
    DANG_HOC --> HOAN_THANH: Tiến độ = 100% và Đạt bài kiểm tra
    DANG_HOC --> DA_HUY: Hủy ghi danh
```

### 3.4. Quy trình Học bài & Thi Trắc nghiệm An toàn

```mermaid
sequenceDiagram
    autonumber
    actor HV as Học viên
    participant UI as Giao diện Học tập & Thi
    participant API as Backend (Enrollments & Assessments)
    participant DB as PostgreSQL

    HV->>UI: Mở bài giảng và bấm Hoàn thành
    UI->>API: POST /api/enrollments/lessons/{lesson_id}/complete/
    API->>DB: Lưu LessonProgress & tính lại tien_do_phan_tram
    API-->>UI: Trả về % tiến độ mới nhất

    HV->>UI: Bấm Bắt đầu làm bài kiểm tra
    UI->>API: POST /api/quizzes/{id}/start/
    API->>DB: Kiểm tra Enrollment DANG_HOC & số lượt thi còn lại
    API->>DB: Tạo QuizAttempt (ghi bat_dau_luc)
    API-->>UI: Trả danh sách câu hỏi (ĐÃ LOẠI BỎ dap_an_dung)

    HV->>UI: Chọn đáp án và bấm Nộp bài
    UI->>API: POST /api/attempts/{attempt_id}/submit/
    API->>DB: Kiểm tra thời hạn nộp, đối chiếu dap_an_dung, tính điểm
    API-->>UI: Trả diem_so, so_cau_dung, trạng thái Đạt/Không đạt
```

---

## 4. ĐẶC TẢ CHI TIẾT YÊU CẦU CHỨC NĂNG (USE CASES)

### 4.1. Phân hệ Nền tảng & Quản trị Tổ chức (Giai đoạn 1 — Đã hoàn thành)

| Mã UC | Tên Use Case | Tác nhân | Mô tả nghiệp vụ & Quy tắc cốt lõi |
|---|---|---|---|
| **UC-01** | Đăng nhập, Làm mới phiên & Đăng xuất | Tất cả | Hỗ trợ đăng nhập bằng `username` hoặc `email`; chặn tài khoản `NGHI_VIEC`/`is_active=False`; tự động refresh token khi `401`; đăng xuất đưa `refresh_token` vào `token_blacklist`. |
| **UC-02** | Quản lý Hồ sơ cá nhân & Đổi mật khẩu | Tất cả | Xem hồ sơ bản thân, đổi mật khẩu yêu cầu xác thực `old_password` và kiểm tra độ mạnh mật khẩu. |
| **UC-03** | Quản lý Khối/Khu vực (Cấp 1) | `ADMIN`, `QLDT` | CRUD Khối, tự động xếp cuối (`max + 1`) nếu bỏ trống `thu_tu_hien_thi`; chống trùng tên (không phân biệt hoa/thường); **chặn xóa** nếu còn Đơn vị trực thuộc. |
| **UC-04** | Quản lý Đơn vị/Phòng ban (Cấp 2) & Xuất Excel | `ADMIN`, `QLDT`, `GV`, `HV` | CRUD Đơn vị gắn vào Khối; tự động sinh `stt_uu_tien` (`max + 1`) an toàn đồng thời (`select_for_update`); validate SĐT Việt Nam; ẩn bản ghi `is_public=False` với người không có `change_donvi`; **chặn xóa** nếu còn CBNV hoặc kiêm nhiệm; xuất danh bạ `.xlsx` theo bộ lọc hoặc checkbox. |
| **UC-05** | Quản lý Danh mục Chức vụ & Import Excel | `ADMIN`, `QLDT` | CRUD Chức vụ theo `display_order` duy nhất; ẩn/tô màu chức vụ nội bộ; tải file mẫu `.xlsx`; import hàng loạt kiểm tra và báo lỗi từng dòng; **chặn xóa** nếu đang có CBNV sử dụng. |
| **UC-06** | Quản lý Hồ sơ CBNV | `ADMIN`, Tất cả (xem/tự sửa) | Sắp xếp theo `don_vi__stt_uu_tien` → `chuc_vu__display_order` → `ho_ten`; lọc theo Đơn vị (gồm cả kiêm nhiệm), Chức vụ, Trạng thái; gán nhiều đơn vị/chức vụ kiêm nhiệm (`EmployeeAssignment`). |
| **UC-07** | Bảo mật & Quản trị Tài khoản CBNV | `ADMIN` | Che năm sinh thành `dd/mm/----` với người xem khác (chỉ chủ tài khoản thấy đủ ngày sinh); ẩn cột Nhóm quyền khi thiếu `view_full_cbnv`; cấp mật khẩu tạm 1 lần khi tạo; Admin đặt lại mật khẩu phải chọn lý do lưu vào `EmployeePasswordResetAudit`; xóa CBNV bắt buộc xác thực mật khẩu của Admin, chặn tự xóa mình hoặc xóa Superuser cuối cùng. |
| **UC-08** | Import / Export Excel CBNV | `ADMIN`, `QLDT` (export) | Tải mẫu `.xlsx`, import hàng loạt trong transaction (báo lỗi theo dòng nếu sai ngày sinh, email trùng, sai Khối/Đơn vị/Chức vụ); xuất danh bạ CBNV gom nhóm theo Khối → Đơn vị. |
| **UC-09** | Quản lý Nhóm quyền & Ma trận Phân quyền | `ADMIN` | CRUD nhóm quyền tùy chỉnh; bảo vệ nhóm chuẩn (không sửa tên/xóa); chặn xóa nhóm đang có thành viên; ma trận checkbox gom theo `module_ten`; bắt buộc `ADMIN` luôn giữ nhóm quyền `*_nhomquyen` và cấm gán quyền này cho nhóm khác. |

### 4.2. Phân hệ Nghiệp vụ E-Learning (Giai đoạn 2 — Đặc tả cho 4 thành viên)

#### Module A: Khóa học & Danh mục (`courses` — Thành viên 2)
| Mã UC | Tên Use Case | Tác nhân | Tiền điều kiện | Luồng chính & Ràng buộc |
|---|---|---|---|---|
| **UC-10** | Quản lý Danh mục khóa học | `ADMIN`, `QLDT` | Đã đăng nhập, có quyền quản trị khóa học | Thêm/Sửa/Xóa danh mục (`CourseCategory`); kiểm tra trùng tên; chặn xóa nếu đang có khóa học thuộc danh mục. |
| **UC-11** | Tạo & Cập nhật Khóa học | `ADMIN`, `QLDT`, `GV` (sửa khóa mình dạy) | Đã có `DonVi` và `Employee` làm Giảng viên | Nhập `ma_khoa_hoc` (unique), `ten`, `danh_muc`, `don_vi`, `giang_vien`, `mo_ta`, `anh_bia` (ảnh `<= 2MB`). Chỉ `ADMIN`/`QLDT` được đổi giảng viên hoặc xóa khóa; chặn xóa khóa đã có `Chapter` hoặc `Enrollment` (chỉ cho chuyển sang `DA_DONG`). |
| **UC-12** | Tra cứu & Xem chi tiết Khóa học | Tất cả | Đã đăng nhập, có quyền `view_course` | Tìm theo mã/tên khóa học, lọc theo danh mục, đơn vị, trạng thái; phân trang 10 dòng. `HV` chỉ xem khóa `DANG_MO`. |

#### Module B: Chương mục & Bài giảng (`lessons` — Thành viên 3)
| Mã UC | Tên Use Case | Tác nhân | Tiền điều kiện | Luồng chính & Ràng buộc |
|---|---|---|---|---|
| **UC-13** | Quản lý Chương mục (`Chapter`) | `ADMIN`, `QLDT`, `GV` (khóa mình dạy) | Khóa học đã tồn tại | Tạo/Sửa/Xóa chương trong khóa học; tự động sinh `thu_tu` (`max + 1`); đảm bảo không trùng `thu_tu` trong cùng khóa. |
| **UC-14** | Quản lý Bài giảng & Upload học liệu | `ADMIN`, `QLDT`, `GV` (khóa mình dạy) | Chương đã tồn tại | Thêm/Sửa/Xóa bài giảng (`VIDEO`, `PDF`, `SLIDE`, `TEXT`). Validate file phía Backend: Video `.mp4/.webm` (`<= 100MB`), Tài liệu `.pdf/.pptx/.docx` (`<= 20MB`), lưu tên UUID theo ngày. |
| **UC-15** | Trình chiếu & Tải tài liệu bài giảng | `HV` (đã ghi danh), `GV`, `QLDT`, `ADMIN` | Bài giảng tồn tại; `HV` phải có `Enrollment` hợp lệ (hoặc bài `is_preview=True`) | Trả stream/file qua endpoint có kiểm quyền; không public thô đường dẫn tệp nhạy cảm. |

#### Module C: Lớp học, Ghi danh & Tiến độ (`enrollments` — Thành viên 4)
| Mã UC | Tên Use Case | Tác nhân | Tiền điều kiện | Luồng chính & Ràng buộc |
|---|---|---|---|---|
| **UC-16** | Đăng ký & Gán học viên vào Khóa học | `HV` (tự đăng ký), `QLDT`, `ADMIN` | Khóa học ở trạng thái `DANG_MO` | `HV` tự đăng ký (vào `CHO_DUYET` hoặc `DANG_HOC`); `QLDT`/`ADMIN` có thể gán 1 học viên hoặc **gán hàng loạt theo `DonVi` (Phòng ban)**, tự bỏ qua người đã ghi danh. |
| **UC-17** | Phê duyệt / Hủy ghi danh & Xuất Excel | `ADMIN`, `QLDT` | Bản ghi `Enrollment` tồn tại | Duyệt yêu cầu `CHO_DUYET` → `DANG_HOC` (lưu `nguoi_duyet`), hủy ghi danh, xuất danh sách học viên & tiến độ ra `.xlsx`. |
| **UC-18** | Ghi nhận hoàn thành bài & Tính tiến độ | `HV` | `Enrollment` đang ở trạng thái `DANG_HOC` | `HV` đánh dấu hoàn thành bài giảng → tạo/cập nhật `LessonProgress`, tự động tính `tien_do_phan_tram = completed / total * 100`. Nếu đạt `100%` (và qua bài thi bắt buộc nếu có) thì chuyển `HOAN_THANH`. |

#### Module D: Ngân hàng câu hỏi & Kiểm tra trắc nghiệm (`assessments` — Thành viên 5 / Bảo Duy)
| Mã UC | Tên Use Case | Tác nhân | Tiền điều kiện | Luồng chính & Ràng buộc |
|---|---|---|---|---|
| **UC-19** | Quản lý Ngân hàng câu hỏi & Import Excel | `ADMIN`, `QLDT`, `GV` (khóa mình dạy) | Khóa học tồn tại | Tạo/Sửa/Xóa câu hỏi 4 lựa chọn (`A`/`B`/`C`/`D`), mức độ (`DE`/`TRUNG_BINH`/`KHO`), hỗ trợ import hàng loạt từ mẫu Excel. |
| **UC-20** | Tạo & Xuất bản Bài kiểm tra (`Quiz`) | `ADMIN`, `QLDT`, `GV` (khóa mình dạy) | Đã có câu hỏi trong ngân hàng | Chọn câu hỏi thủ công hoặc ngẫu nhiên, cấu hình `thoi_gian_phut`, `diem_dat`, `so_lan_lam_toi_da`, trạng thái `is_published`. |
| **UC-21** | Làm bài thi & Nộp bài chấm điểm tự động | `HV` | Đã ghi danh `DANG_HOC`, bài thi đã xuất bản, còn lượt làm bài | Bắt đầu tạo `QuizAttempt` (API **tuyệt đối không trả `dap_an_dung`**). Khi nộp bài, server kiểm tra quá giờ (`bat_dau_luc + thoi_gian_phut + 30s`), chấm điểm thang `10`, lưu `QuizAnswer` và xác định `dat`. |
| **UC-22** | Xem lịch sử điểm & Xuất bảng điểm | `HV` (điểm bản thân), `GV`, `QLDT`, `ADMIN` | Đã có lượt nộp bài | `HV` chỉ xem lượt thi của mình; `GV`/`QLDT`/`ADMIN` xem toàn bộ bảng điểm của khóa và xuất file Excel. |

#### Module E: Dashboard Tổng hợp (`dashboard` — Nhóm trưởng nâng cấp GĐ2)
| Mã UC | Tên Use Case | Tác nhân | Mô tả nghiệp vụ |
|---|---|---|---|
| **UC-23** | Dashboard Tổng quan E-Learning | Tất cả | Hiển thị KPI thật: Tổng CBNV hoạt động, Đơn vị, Khóa học đang mở, Lượt ghi danh/Tỷ lệ hoàn thành; biểu đồ phân bố nhân sự/khóa học theo Đơn vị; danh sách khóa học/nhân sự mới nhất. |

---

## 5. TỪ ĐIỂN DỮ LIỆU & SƠ ĐỒ ERD TOÀN CỤC

### 5.1. Sơ đồ Thực thể Kết hợp (ERD — Giai đoạn 1 + Giai đoạn 2)

```mermaid
erDiagram
    KHOI_KHU_VUC ||--o{ DON_VI : "chua"
    DON_VI ||--o{ EMPLOYEE : "truc_thuoc"
    POSITION ||--o{ EMPLOYEE : "giu_chuc_vu"
    EMPLOYEE ||--o{ EMPLOYEE_ASSIGNMENT : "kiem_nhiem"
    DON_VI ||--o{ EMPLOYEE_ASSIGNMENT : "don_vi_kiem_nhiem"
    POSITION ||--o{ EMPLOYEE_ASSIGNMENT : "chuc_vu_kiem_nhiem"
    EMPLOYEE }o--o{ AUTH_GROUP : "thuoc_nhom"
    AUTH_GROUP }o--o{ AUTH_PERMISSION : "co_quyen"

    COURSE_CATEGORY ||--o{ COURSE : "phan_loai"
    DON_VI ||--o{ COURSE : "phu_trach"
    EMPLOYEE ||--o{ COURSE : "giang_day"
    COURSE ||--o{ CHAPTER : "gom_chuong"
    CHAPTER ||--o{ LESSON : "chua_bai"
    COURSE ||--o{ ENROLLMENT : "co_ghi_danh"
    EMPLOYEE ||--o{ ENROLLMENT : "hoc_vien"
    ENROLLMENT ||--o{ LESSON_PROGRESS : "theo_doi"
    LESSON ||--o{ LESSON_PROGRESS : "hoan_thanh"
    COURSE ||--o{ QUESTION : "ngan_hang_cau_hoi"
    COURSE ||--o{ QUIZ : "co_bai_kiem_tra"
    QUIZ }o--o{ QUESTION : "gom_cau_hoi"
    QUIZ ||--o{ QUIZ_ATTEMPT : "luot_thi"
    EMPLOYEE ||--o{ QUIZ_ATTEMPT : "thi_sinh"
    QUIZ_ATTEMPT ||--o{ QUIZ_ANSWER : "bai_lam"
    QUESTION ||--o{ QUIZ_ANSWER : "tra_loi"
```

### 5.2. Tóm tắt Khóa ngoại Liên phân hệ (Bắt buộc tuân thủ)
- Bảng đã cố định từ Giai đoạn 1 (không đổi tên bảng/cột):
  - `organizations_khoi` (`KhoiKhuVuc`)
  - `organizations_donvi` (`DonVi`)
  - `accounts_position` (`Position`)
  - `accounts_employee` (`Employee` — `AUTH_USER_MODEL`)
  - `accounts_employee_assignment` (`EmployeeAssignment`)
  - `accounts_password_reset_audit` (`EmployeePasswordResetAudit`)
  - `auth_group` (`ma_nhom_quyen`) & `auth_permission` (`module_ten`)
- Các app Giai đoạn 2 (`courses`, `lessons`, `enrollments`, `assessments`) bắt buộc tạo FK trực tiếp tới `organizations.DonVi` và `accounts.Employee` (dùng `settings.AUTH_USER_MODEL`), không sao chép dữ liệu nhân sự hay đơn vị sang bảng phụ riêng.

---

## 6. YÊU CẦU PHI CHỨC NĂNG & TIÊU CHUẨN KỸ THUẬT

### 6.1. Bảo mật & Toàn vẹn Dữ liệu
1. **Không tin dữ liệu từ Client:** Toàn bộ ràng buộc bắt buộc `(*)`, unique, định dạng SĐT/Email, kích thước/định dạng file upload và kiểm tra FK đều phải thực thi lại ở Django Serializer/View.
2. **Bảo vệ dữ liệu nhạy cảm:**
   - API CBNV luôn che năm sinh (`dd/mm/----`) với người xem không phải chủ hồ sơ; ẩn `nhom_quyen` nếu thiếu `view_full_cbnv`.
   - API lấy đề thi tuyệt đối không trả đáp án đúng (`dap_an_dung`) trong khi đang làm bài.
   - API ghi dữ liệu (`POST`/`PUT`/`PATCH`/`DELETE`) yêu cầu xác thực JWT + quyền RBAC + kiểm tra `X-CSRFToken`.
3. **Chống mất dữ liệu:** Dùng `on_delete=models.PROTECT` ở các khóa ngoại danh mục cốt lõi (`DonVi`, `Position`, `Course`) để tránh xóa nhầm kéo theo mất dữ liệu liên kết; các thao tác cập nhật liên quan nhiều bảng bọc trong `transaction.atomic()`.

### 6.2. Hiệu năng & Trải nghiệm Người dùng (UX/UI)
1. **Phân trang chuẩn:** Mọi danh sách bảng dữ liệu đều phân trang phía server (`PAGE_SIZE = 10`, tối đa `100`), kết hợp tìm kiếm và bộ lọc trên query params.
2. **Hệ thống Giao diện đồng nhất QLVB:**
   - Dùng `MainLayout`, CSS variables trong `frontend/src/styles/global.css` (Clean Light / Sleek Dark Claymorphism 3D), không hardcode mã màu trong JSX.
   - Cỡ chữ tối thiểu `text-xs` = `0.875rem` (`14px`) để đảm bảo độ rõ theo chuẩn accessibility.
   - Hỗ trợ song ngữ Việt / Anh (`src/i18n/vi.json`, `src/i18n/en.json`).

### 6.3. Tiêu chuẩn Nghiệm thu Code (Quality Gate)
Mỗi Pull Request trước khi merge vào `staging` bắt buộc pass toàn bộ 6 lệnh kiểm tra sau:
```bash
pnpm lint
pnpm test
pnpm build
pnpm manage check
pnpm manage makemigrations --check --dry-run
pnpm test:backend
```
