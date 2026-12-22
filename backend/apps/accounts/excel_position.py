"""Tệp mẫu và import danh mục Chức vụ bằng Excel (.xlsx)."""
from io import BytesIO

import openpyxl
from django.db import IntegrityError, transaction
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from .models import MAX_DISPLAY_ORDER, Position

HEADERS = ["STT ưu tiên", "Tên chức vụ (*)", "Hiển thị công khai (Có/Không)", "Ghi chú"]
MAX_ROWS = 1000
MAX_FILE_SIZE = 2 * 1024 * 1024
TRUE_VALUES = {"co", "có", "true", "1", "yes", "y", "x", "cong khai", "công khai", "public"}
FALSE_VALUES = {"khong", "không", "false", "0", "no", "n", "noi bo", "nội bộ", "internal"}

ERR_INVALID_FILE = "positions.import.errors.invalidFile"
ERR_INVALID_TEMPLATE = "positions.import.errors.invalidTemplate"
ERR_EMPTY = "positions.import.errors.emptyFile"
ERR_TOO_MANY = "positions.import.errors.tooManyRows"
ERR_TOO_LARGE = "positions.import.errors.fileTooLarge"


class ImportFileError(Exception):
    def __init__(self, key: str):
        super().__init__(key)
        self.key = key


def _normalize_header(value) -> str:
    text = str(value or "").replace("(*)", "")
    return " ".join(text.split()).casefold()


def generate_position_template() -> BytesIO:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Chuc vu"

    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    header_font = Font(name="Arial", size=11, bold=True, color="FFFFFF")
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    side = Side(style="thin", color="CBD5E1")
    border = Border(left=side, right=side, top=side, bottom=side)

    ws.append(HEADERS)
    for col in range(1, len(HEADERS) + 1):
        cell = ws.cell(row=1, column=col)
        cell.fill, cell.font, cell.alignment, cell.border = header_fill, header_font, center, border
    for letter, width in {"A": 16, "B": 36, "C": 30, "D": 40}.items():
        ws.column_dimensions[letter].width = width

    ws.append([1, "Giảng viên thỉnh giảng", "Có", "Mẫu minh họa"])

    guide = wb.create_sheet("Huong dan")
    guide_rows = [
        ["Hướng dẫn nhập danh mục Chức vụ"],
        ["Nhập dữ liệu ở sheet 'Chuc vu' từ dòng 2, không đổi tên các cột dòng 1."],
        ["STT ưu tiên: số nguyên dương, không trùng. Để trống thì hệ thống tự lấy số lớn nhất + 1."],
        ["Tên chức vụ (*): bắt buộc, không trùng tên đã có (không phân biệt hoa/thường)."],
        ["Hiển thị công khai: Có hoặc Không. Để trống là Có."],
        [f"Tối đa {MAX_ROWS} dòng dữ liệu, dung lượng tối đa {MAX_FILE_SIZE // (1024 * 1024)} MB."],
    ]
    for row in guide_rows:
        guide.append(row)
    guide["A1"].font = Font(name="Arial", size=12, bold=True)
    guide.column_dimensions["A"].width = 100

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer


def _parse_stt(raw):
    if raw is None or (isinstance(raw, str) and not raw.strip()):
        return None, None
    if isinstance(raw, bool):
        return None, "positions.import.errors.invalidStt"
    if isinstance(raw, float):
        if raw != int(raw):
            return None, "positions.import.errors.invalidStt"
        raw = int(raw)
    if isinstance(raw, str):
        try:
            raw = int(raw.strip())
        except ValueError:
            return None, "positions.import.errors.invalidStt"
    if not isinstance(raw, int) or raw < 1:
        return None, "positions.import.errors.invalidStt"
    if raw > MAX_DISPLAY_ORDER:
        return None, "positions.messages.sttTooLarge"
    return raw, None


def _parse_public(raw):
    if raw is None or (isinstance(raw, str) and not raw.strip()):
        return True, None
    if isinstance(raw, bool):
        return raw, None
    if isinstance(raw, (int, float)) and raw in (0, 1):
        return bool(int(raw)), None
    key = " ".join(str(raw).split()).casefold()
    if key in TRUE_VALUES:
        return True, None
    if key in FALSE_VALUES:
        return False, None
    return None, "positions.import.errors.invalidPublic"


def import_positions_from_excel(upload) -> dict:
    if getattr(upload, "size", 0) > MAX_FILE_SIZE:
        raise ImportFileError(ERR_TOO_LARGE)

    try:
        wb = openpyxl.load_workbook(upload, read_only=True, data_only=True)
    except Exception as exc:
        raise ImportFileError(ERR_INVALID_FILE) from exc

    try:
        ws = wb["Chuc vu"] if "Chuc vu" in wb.sheetnames else wb.active
        rows_iter = ws.iter_rows(values_only=True)
        try:
            header_row = next(rows_iter)
        except StopIteration as exc:
            raise ImportFileError(ERR_EMPTY) from exc

        expected = [_normalize_header(h) for h in HEADERS[:3]]
        actual = [_normalize_header(h) for h in list(header_row)[:3]]
        if actual != expected:
            raise ImportFileError(ERR_INVALID_TEMPLATE)

        raw_rows = list(rows_iter)
    finally:
        wb.close()

    non_empty = [
        (idx, row)
        for idx, row in enumerate(raw_rows, start=2)
        if any(cell is not None and str(cell).strip() != "" for cell in (row or [])[:4])
    ]
    if not non_empty:
        raise ImportFileError(ERR_EMPTY)
    if len(non_empty) > MAX_ROWS:
        raise ImportFileError(ERR_TOO_MANY)

    existing_names = {n.casefold() for n in Position.objects.values_list("name", flat=True)}
    existing_stts = set(Position.objects.values_list("display_order", flat=True))
    errors = []
    imported = 0

    for row_num, row in non_empty:
        cells = list(row) + [None] * max(0, 4 - len(row))
        raw_stt, raw_name, raw_public, raw_note = cells[:4]

        name = " ".join(str(raw_name or "").split())
        if not name:
            errors.append({"row": row_num, "field": "name", "code": "positions.messages.nameRequired", "value": ""})
            continue
        if len(name) > 255:
            errors.append({"row": row_num, "field": "name", "code": "positions.messages.nameTooLong", "value": name[:50]})
            continue
        if name.casefold() in existing_names:
            errors.append({"row": row_num, "field": "name", "code": "positions.messages.nameExists", "value": name})
            continue

        stt, stt_err = _parse_stt(raw_stt)
        if stt_err:
            errors.append({"row": row_num, "field": "display_order", "code": stt_err, "value": str(raw_stt)})
            continue
        if stt is not None and stt in existing_stts:
            errors.append({"row": row_num, "field": "display_order", "code": "positions.messages.sttExists", "value": str(stt)})
            continue

        is_public, pub_err = _parse_public(raw_public)
        if pub_err:
            errors.append({"row": row_num, "field": "is_public", "code": pub_err, "value": str(raw_public)})
            continue

        note = str(raw_note or "").strip()
        try:
            with transaction.atomic():
                final_stt = stt if stt is not None else Position.get_next_display_order()
                Position.objects.create(
                    display_order=final_stt,
                    name=name,
                    is_public=is_public,
                    note=note,
                )
                existing_names.add(name.casefold())
                existing_stts.add(final_stt)
                imported += 1
        except IntegrityError:
            errors.append({"row": row_num, "field": "display_order", "code": "positions.messages.sttExists", "value": str(stt or "")})

    return {
        "total": len(non_empty),
        "imported": imported,
        "failed": len(errors),
        "errors": errors,
    }
