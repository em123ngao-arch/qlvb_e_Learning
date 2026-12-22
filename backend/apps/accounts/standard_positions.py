"""Danh mục chức vụ chuẩn cho hệ thống E-Learning (STT 1 là ưu tiên cao nhất)."""

ADMIN_POSITION = "Quản trị viên"

STANDARD_POSITION_NAMES = [
    ADMIN_POSITION,
    "Hiệu trưởng / Giám đốc",
    "Phó Hiệu trưởng / Phó Giám đốc",
    "Trưởng Khoa / Giám đốc Trung tâm",
    "Phó Khoa / Phó Giám đốc Trung tâm",
    "Trưởng phòng Đào tạo",
    "Phó phòng Đào tạo",
    "Trưởng phòng",
    "Phó phòng",
    "Trưởng Bộ môn",
    "Giảng viên chính",
    "Giảng viên",
    "Trợ giảng",
    "Chuyên viên",
    "Nhân viên",
    "Học viên",
]

STANDARD_POSITIONS = list(enumerate(STANDARD_POSITION_NAMES, start=1))
