"""Xuất tệp mẫu, import hàng loạt và xuất danh bạ Excel cho CBNV."""
import re
import secrets
import string
from datetime import date, datetime
from io import BytesIO

import openpyxl
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from organizations.models import DonVi, KhoiKhuVuc
from .models import Employee, Position, validate_company_email, vietnam_phone_regex
from .serializers import get_default_groups_for_position, validate_employee_birthday

MAX_IMPORT_ROWS = 1000
MAX_IMPORT_BYTES = 5 * 1024 * 1024

EXPECTED_HEADERS = [
    "Họ và tên",
    "Ngày sinh",
    "Email",
    "Số điện thoại",
    "Tên Khối / Khu vực",
    "Tên Đơn vị / Phòng ban",
    "Tên Chức vụ",
    "Chức danh",
    "Trạng thái",
    "Ghi chú",
]


def _norm(val) -> str:
    return " ".join(str(val or "").replace("(*)", "").split()).casefold()


def generate_cbnv_template() -> BytesIO:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Danh Sach CBNV"

    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    header_font = Font(name="Arial", size=11, bold=True, color="FFFFFF")
    hint_font = Font(name="Arial", size=9, italic=True, color="475569")
    align_center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    thin = Side(style="thin", color="CBD5E1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    headers = [
        "Họ và tên (*)",
        "Ngày sinh (*)",
        "Email (*)",
        "Số điện thoại",
        "Tên Khối / Khu vực (*)",
        "Tên Đơn vị / Phòng ban (*)",
        "Tên Chức vụ (*)",
        "Chức danh",
        "Trạng thái (Đang làm việc / Nghỉ việc)",
        "Ghi chú",
    ]
    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill, cell.font, cell.alignment, cell.border = header_fill, header_font, align_center, border

    hints = [
        "(Ví dụ: Nguyễn Văn An)",
        "(YYYY-MM-DD hoặc DD/MM/YYYY)",
        "(Ví dụ: an.nguyen@itc.edu.vn)",
        "(10 số, vd: 0912345678)",
        "(Tên Khối đã có trong hệ thống)",
        "(Tên Đơn vị thuộc đúng Khối)",
        "(Tên Chức vụ đã có)",
        "(Chức danh tự do)",
        "(Đang làm việc / Nghỉ việc)",
        "(Ghi chú tự do)",
    ]
    ws.append(hints)
    for col_idx in range(1, len(hints) + 1):
        cell = ws.cell(row=2, column=col_idx)
        cell.font, cell.alignment, cell.border = hint_font, align_center, border

    ws.append([
        "Nguyễn Văn An",
        "1992-05-15",
        "an.nguyen@itc.edu.vn",
        "0912345678",
        "KHỐI GIẢNG DẠY",
        "Khoa Công nghệ Thông tin",
        "Giảng viên",
        "Giảng viên Phát triển Web",
        "Đang làm việc",
        "Nhân sự mẫu",
    ])

    widths = {"A": 26, "B": 18, "C": 28, "D": 18, "E": 30, "F": 30, "G": 22, "H": 24, "I": 25, "J": 28}
    for letter, w in widths.items():
        ws.column_dimensions[letter].width = w

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer


def _parse_birthday(raw):
    if isinstance(raw, datetime):
        return raw.date(), None
    if isinstance(raw, date):
        return raw, None
    text = str(raw or "").strip()
    if not text:
        return None, "employees.validation.birthdayRequired"
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            parsed = datetime.strptime(text, fmt).date()
            validate_employee_birthday(parsed)
            return parsed, None
        except ValueError:
            continue
        except Exception as exc:
            msg = str(exc.detail[0]) if hasattr(exc, "detail") else "employees.import.errors.invalidBirthday"
            return None, msg
    return None, "employees.import.errors.invalidBirthday"


def import_cbnv_from_excel(upload) -> dict:
    if getattr(upload, "size", 0) > MAX_IMPORT_BYTES:
        return {"success": False, "message": "employees.import.fileTooLarge", "errors": []}

    try:
        wb = openpyxl.load_workbook(upload, read_only=True, data_only=True)
    except Exception:
        return {"success": False, "message": "employees.import.invalidFile", "errors": []}

    try:
        ws = wb["Danh Sach CBNV"] if "Danh Sach CBNV" in wb.sheetnames else wb.active
        rows_iter = ws.iter_rows(values_only=True)
        try:
            header_row = next(rows_iter)
        except StopIteration:
            return {"success": False, "message": "employees.import.emptyFile", "errors": []}

        actual_headers = [_norm(c) for c in list(header_row)[:7]]
        expected = [_norm(h) for h in EXPECTED_HEADERS[:7]]
        if actual_headers != expected:
            return {"success": False, "message": "employees.import.invalidTemplate", "errors": []}

        raw_rows = list(rows_iter)
    finally:
        wb.close()

    # Bỏ qua dòng gợi ý (dòng 2 bắt đầu bằng "(") và dòng trống
    data_rows = []
    for row_num, row in enumerate(raw_rows, start=2):
        cells = list(row or []) + [None] * max(0, 10 - len(row or []))
        first_cell = str(cells[0] or "").strip()
        if row_num == 2 and first_cell.startswith("("):
            continue
        if not any(c is not None and str(c).strip() != "" for c in cells[:10]):
            continue
        data_rows.append((row_num, cells[:10]))

    if not data_rows:
        return {"success": False, "message": "employees.import.emptyFile", "errors": []}
    if len(data_rows) > MAX_IMPORT_ROWS:
        return {"success": False, "message": "employees.import.tooManyRows", "errors": []}

    UserModel = get_user_model()
    existing_emails = {e.casefold() for e in UserModel.objects.exclude(email__isnull=True).values_list("email", flat=True)}
    existing_usernames = {u.casefold() for u in UserModel.objects.values_list("username", flat=True)}
    khoi_map = {k.ten.strip().casefold(): k for k in KhoiKhuVuc.objects.all()}
    donvi_map = {(d.khoi_id, d.ten.strip().casefold()): d for d in DonVi.objects.select_related("khoi").all()}
    pos_map = {p.name.strip().casefold(): p for p in Position.objects.all()}

    seen_emails_in_file = set()
    errors = []
    prepared = []

    for row_num, cells in data_rows:
        ho_ten, raw_bday, raw_email, raw_phone, raw_khoi, raw_donvi, raw_pos, raw_title, raw_status, raw_note = cells
        name = " ".join(str(ho_ten or "").split())
        if not name:
            errors.append({"row": row_num, "field": "ho_ten", "message": "employees.validation.nameRequired"})
            continue

        bday, bday_err = _parse_birthday(raw_bday)
        if bday_err:
            errors.append({"row": row_num, "field": "ngay_sinh", "message": bday_err})
            continue
        try:
            validate_employee_birthday(bday)
        except Exception:
            errors.append({"row": row_num, "field": "ngay_sinh", "message": "employees.messages.birthdayOutOfRange"})
            continue

        email = str(raw_email or "").strip().lower()
        if not email:
            errors.append({"row": row_num, "field": "email", "message": "employees.validation.emailRequired"})
            continue
        try:
            validate_email(email)
            validate_company_email(email)
        except DjangoValidationError:
            errors.append({"row": row_num, "field": "email", "message": "employees.messages.invalidEmail"})
            continue
        if email in existing_emails or email in seen_emails_in_file:
            errors.append({"row": row_num, "field": "email", "message": "employees.messages.emailExists"})
            continue

        phone = str(raw_phone or "").strip()
        if phone:
            try:
                vietnam_phone_regex(phone)
            except DjangoValidationError:
                errors.append({"row": row_num, "field": "sdt", "message": "employees.messages.invalidPhone"})
                continue

        khoi_key = " ".join(str(raw_khoi or "").split()).casefold()
        khoi = khoi_map.get(khoi_key)
        if not khoi:
            errors.append({"row": row_num, "field": "khoi", "message": "employees.import.errors.regionNotFound"})
            continue

        donvi_key = " ".join(str(raw_donvi or "").split()).casefold()
        don_vi = donvi_map.get((khoi.id, donvi_key))
        if not don_vi:
            errors.append({"row": row_num, "field": "don_vi", "message": "employees.import.errors.unitNotFound"})
            continue

        pos_key = " ".join(str(raw_pos or "").split()).casefold()
        position = pos_map.get(pos_key)
        if not position:
            errors.append({"row": row_num, "field": "chuc_vu", "message": "employees.import.errors.positionNotFound"})
            continue

        status_text = _norm(raw_status)
        trang_thai = Employee.Status.NGHI_VIEC if "nghi" in status_text or "nghỉ" in status_text else Employee.Status.LAM_VIEC

        seen_emails_in_file.add(email)
        prepared.append({
            "ho_ten": name,
            "ngay_sinh": bday,
            "email": email,
            "sdt": phone,
            "don_vi": don_vi,
            "chuc_vu": position,
            "chuc_danh": str(raw_title or "").strip()[:150],
            "trang_thai": trang_thai,
            "ghi_chu": str(raw_note or "").strip(),
        })

    if errors:
        return {
            "success": False,
            "message": "employees.import.validationFailed",
            "errors": errors,
            "total_errors": len(errors),
        }

    alphabet = string.ascii_letters + string.digits
    with transaction.atomic():
        for item in prepared:
            local_part = re.sub(r"[^a-zA-Z0-9._-]", "", item["email"].split("@")[0]) or "user"
            candidate = local_part
            idx = 1
            while candidate.casefold() in existing_usernames:
                candidate = f"{local_part}{idx}"
                idx += 1
            existing_usernames.add(candidate.casefold())
            raw_pwd = "".join(secrets.choice(alphabet) for _ in range(10))
            emp = UserModel.objects.create_user(
                username=candidate,
                password=raw_pwd,
                email=item["email"],
                ho_ten=item["ho_ten"],
                ngay_sinh=item["ngay_sinh"],
                sdt=item["sdt"],
                don_vi=item["don_vi"],
                chuc_vu=item["chuc_vu"],
                chuc_danh=item["chuc_danh"],
                trang_thai=item["trang_thai"],
                is_active=(item["trang_thai"] != Employee.Status.NGHI_VIEC),
                ghi_chu=item["ghi_chu"],
            )
            default_groups = get_default_groups_for_position(item["chuc_vu"])
            if default_groups:
                emp.groups.set(default_groups)

    return {
        "success": True,
        "message": "employees.import.importSuccess",
        "created_count": len(prepared),
        "errors": [],
    }


def export_cbnv_to_excel(queryset) -> BytesIO:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Danh Sach CBNV"

    title_font = Font(name="Arial", size=14, bold=True, color="1E3A8A")
    sub_font = Font(name="Arial", size=10, italic=True, color="475569")
    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    header_font = Font(name="Arial", size=11, bold=True, color="FFFFFF")
    khoi_fill = PatternFill(start_color="DBEAFE", end_color="DBEAFE", fill_type="solid")
    khoi_font = Font(name="Arial", size=11, bold=True, color="1E3A8A")
    unit_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    unit_font = Font(name="Arial", size=10, bold=True, color="0F172A")
    body_font = Font(name="Arial", size=10)
    thin = Side(style="thin", color="CBD5E1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    center = Alignment(horizontal="center", vertical="center")
    left = Alignment(horizontal="left", vertical="center")

    brand = getattr(settings, "ORGANIZATION_NAME", "ITC E-Learning")
    ws.merge_cells("A1:F1")
    ws["A1"] = f"{brand} — Danh bạ Cán bộ Nhân viên"
    ws["A1"].font = title_font
    ws["A1"].alignment = center

    ws.merge_cells("A2:F2")
    ws["A2"] = f"Ngày xuất: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    ws["A2"].font = sub_font
    ws["A2"].alignment = center

    headers = ["STT", "Họ và tên", "Chức vụ", "Chức danh", "Điện thoại", "Email"]
    for col_idx, text in enumerate(headers, start=1):
        cell = ws.cell(row=4, column=col_idx, value=text)
        cell.font, cell.fill, cell.alignment, cell.border = header_font, header_fill, center, border

    employees = list(queryset.select_related("don_vi__khoi", "chuc_vu").order_by(
        "don_vi__khoi__thu_tu_hien_thi", "don_vi__stt_uu_tien", "chuc_vu__display_order", "ho_ten", "id"
    ))

    current_row = 5
    last_khoi = None
    last_unit = None
    idx_in_unit = 0

    for emp in employees:
        khoi_name = emp.don_vi.khoi.ten if emp.don_vi and emp.don_vi.khoi else "KHÁC"
        unit_name = emp.don_vi.ten if emp.don_vi else "CHƯA PHÂN ĐƠN VỊ"

        if khoi_name != last_khoi:
            last_khoi = khoi_name
            last_unit = None
            ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=6)
            for c in range(1, 7):
                cell = ws.cell(row=current_row, column=c, value=khoi_name.upper() if c == 1 else None)
                cell.font, cell.fill, cell.alignment, cell.border = khoi_font, khoi_fill, left, border
            current_row += 1

        if unit_name != last_unit:
            last_unit = unit_name
            idx_in_unit = 0
            ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=6)
            for c in range(1, 7):
                cell = ws.cell(row=current_row, column=c, value=unit_name.upper() if c == 1 else None)
                cell.font, cell.fill, cell.alignment, cell.border = unit_font, unit_fill, left, border
            current_row += 1

        idx_in_unit += 1
        vals = [
            idx_in_unit,
            emp.ho_ten,
            emp.chuc_vu.name if emp.chuc_vu else "",
            emp.chuc_danh or "",
            emp.sdt or "",
            emp.email or "",
        ]
        for col_idx, v in enumerate(vals, start=1):
            cell = ws.cell(row=current_row, column=col_idx, value=v)
            cell.font = body_font
            cell.border = border
            cell.alignment = center if col_idx in (1, 5) else left
        current_row += 1

    for col_idx, w in enumerate([8, 28, 22, 24, 16, 30], start=1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(col_idx)].width = w

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer
