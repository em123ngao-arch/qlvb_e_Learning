from django.conf import settings

EXCEL_TRANSLATIONS = {
    "vi": {
        "sheet_title": "Danh ba Don vi",
        "title": getattr(settings, "ORGANIZATION_NAME", "ITC E-Learning"),
        "subtitle": "DANH BẠ ĐƠN VỊ, PHÒNG BAN & NHÂN SỰ",
        "generated_label": "Ngày xuất",
        "address_label": "Địa chỉ",
        "phone_label": "ĐT",
        "email_label": "Email",
        "headers": ["STT", "Họ và tên", "Chức vụ", "Chức danh", "Điện thoại", "Email"],
    },
    "en": {
        "sheet_title": "Unit Directory",
        "title": getattr(settings, "ORGANIZATION_NAME", "ITC E-Learning"),
        "subtitle": "DEPARTMENT & STAFF DIRECTORY",
        "generated_label": "Exported at",
        "address_label": "Address",
        "phone_label": "Phone",
        "email_label": "Email",
        "headers": ["No.", "Full name", "Position", "Job title", "Phone", "Email"],
    },
}


def get_excel_translations(lang: str) -> dict:
    return EXCEL_TRANSLATIONS["en"] if str(lang).lower().startswith("en") else EXCEL_TRANSLATIONS["vi"]
