import io
from dataclasses import dataclass

import openpyxl
from django.utils import timezone
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from accounts.models import Employee, EmployeeAssignment

HEADER_ROW = 5
COLUMN_COUNT = 6
COLUMN_WIDTHS = [8, 28, 22, 24, 16, 30]
HEADER_FILL = "E2E8F0"
BLOCK_FILL = "DBEAFE"
UNIT_FILL = "F8FAFC"
BORDER_COLOR = "CBD5E1"
BLOCK_COLOR = "1E3A8A"
SUBTITLE_COLOR = "475569"


@dataclass
class Member:
    employee: Employee
    position: object
    title: str

    @property
    def sort_key(self):
        order = self.position.display_order if self.position else 999999
        return (order, (self.employee.ho_ten or "").casefold(), self.employee.id)


def _find_unit_members(unit_ids, include_internal: bool):
    if not unit_ids:
        return {}
    emp_qs = (
        Employee.objects.filter(don_vi_id__in=unit_ids, trang_thai=Employee.Status.LAM_VIEC, is_active=True)
        .select_related("chuc_vu")
    )
    assign_qs = (
        EmployeeAssignment.objects.filter(
            don_vi_id__in=unit_ids,
            employee__trang_thai=Employee.Status.LAM_VIEC,
            employee__is_active=True,
        )
        .select_related("employee", "chuc_vu")
    )
    if not include_internal:
        emp_qs = emp_qs.filter(is_public=True)
        assign_qs = assign_qs.filter(employee__is_public=True)

    members = {}
    seen = set()
    for emp in emp_qs:
        key = (emp.don_vi_id, emp.id, emp.chuc_vu_id)
        seen.add(key)
        members.setdefault(emp.don_vi_id, []).append(Member(emp, emp.chuc_vu, emp.chuc_danh or ""))
    for assign in assign_qs:
        key = (assign.don_vi_id, assign.employee_id, assign.chuc_vu_id)
        if key in seen:
            continue
        seen.add(key)
        members.setdefault(assign.don_vi_id, []).append(
            Member(assign.employee, assign.chuc_vu, assign.chuc_danh or "")
        )

    for rows in members.values():
        rows.sort(key=lambda m: m.sort_key)
    return members


def _unit_label(unit, i18n):
    parts = [unit.ten.upper()]
    if unit.dia_chi:
        parts.append(f"{i18n['address_label']}: {unit.dia_chi}")
    if unit.dien_thoai:
        parts.append(f"{i18n['phone_label']}: {unit.dien_thoai}")
    if unit.email:
        parts.append(f"{i18n['email_label']}: {unit.email}")
    return "  |  ".join(parts)


def build_directory_workbook(units, user, i18n):
    units = list(
        units.select_related("khoi").order_by(
            "khoi__thu_tu_hien_thi", "khoi__ten", "khoi_id", "stt_uu_tien", "ten", "id"
        )
    )
    include_internal = bool(user.is_superuser or user.has_perm("change_donvi"))
    members = _find_unit_members([u.id for u in units], include_internal)
    generated_at = timezone.localtime()

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = i18n["sheet_title"]
    ws.sheet_view.showGridLines = False

    thin = Side(style="thin", color=BORDER_COLOR)
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    left = Alignment(horizontal="left", vertical="center", wrap_text=True)

    def merged_row(row, text, font, alignment, fill=None, height=None, boxed=True):
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=COLUMN_COUNT)
        cell = ws.cell(row=row, column=1)
        cell.value = str(text or "")
        cell.font = font
        cell.alignment = alignment
        for col in range(1, COLUMN_COUNT + 1):
            target = ws.cell(row=row, column=col)
            if boxed:
                target.border = border
            if fill:
                target.fill = PatternFill(start_color=fill, end_color=fill, fill_type="solid")
        if height:
            ws.row_dimensions[row].height = height

    merged_row(1, i18n["title"], Font(name="Arial", size=14, bold=True, color=BLOCK_COLOR), center, height=26, boxed=False)
    merged_row(2, i18n["subtitle"], Font(name="Arial", size=12, bold=True, color=BLOCK_COLOR), center, height=22, boxed=False)
    merged_row(3, f"{i18n['generated_label']}: {generated_at.strftime('%d/%m/%Y %H:%M')}", Font(name="Arial", size=10, italic=True, color=SUBTITLE_COLOR), center, boxed=False)

    for col, label in enumerate(i18n["headers"], start=1):
        cell = ws.cell(row=HEADER_ROW, column=col)
        cell.value = label
        cell.font = Font(name="Arial", size=11, bold=True)
        cell.fill = PatternFill(start_color=HEADER_FILL, end_color=HEADER_FILL, fill_type="solid")
        cell.alignment = center
        cell.border = border
    ws.row_dimensions[HEADER_ROW].height = 24

    row = HEADER_ROW + 1
    current_block_id = object()
    for unit in units:
        if unit.khoi_id != current_block_id:
            current_block_id = unit.khoi_id
            merged_row(row, unit.khoi.ten.upper(), Font(name="Arial", size=12, bold=True, color=BLOCK_COLOR), center, BLOCK_FILL, height=22)
            row += 1
        merged_row(row, _unit_label(unit, i18n), Font(name="Arial", size=11, bold=True), left, UNIT_FILL, height=20)
        row += 1
        for idx, member in enumerate(members.get(unit.id, []), start=1):
            values = [
                idx,
                member.employee.ho_ten,
                member.position.name if member.position else "",
                member.title or "",
                member.employee.sdt or "",
                member.employee.email or "",
            ]
            for col, value in enumerate(values, start=1):
                cell = ws.cell(row=row, column=col)
                cell.value = str(value) if value is not None else ""
                cell.font = Font(name="Arial", size=11)
                cell.border = border
                cell.alignment = center if col in (1, 5) else left
            row += 1

    for col, width in enumerate(COLUMN_WIDTHS, start=1):
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.freeze_panes = ws.cell(row=HEADER_ROW + 1, column=1)

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue(), generated_at
