from django.db import migrations
from authorization.rbac_seed import sync_rbac_data


def remove_qldt_group(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Employee = apps.get_model("accounts", "Employee")
    conn = schema_editor.connection

    sync_rbac_data(apps=apps, schema_editor=schema_editor)

    with conn.cursor() as cursor:
        cursor.execute("SELECT id FROM auth_group WHERE ma_nhom_quyen = %s", ["QLDT"])
        qldt_row = cursor.fetchone()
        if not qldt_row:
            return
        qldt_id = qldt_row[0]

        cursor.execute("SELECT id FROM auth_group WHERE ma_nhom_quyen = %s", ["GV"])
        gv_row = cursor.fetchone()
        gv_id = gv_row[0] if gv_row else None

    qldt_group = Group.objects.filter(pk=qldt_id).first()
    if qldt_group is None:
        return

    gv_group = Group.objects.filter(pk=gv_id).first() if gv_id else None
    for emp in Employee.objects.filter(groups=qldt_group):
        emp.groups.remove(qldt_group)
        if gv_group is not None and not emp.groups.exists():
            emp.groups.add(gv_group)

    qldt_group.permissions.clear()
    qldt_group.delete()


class Migration(migrations.Migration):
    dependencies = [
        ("authorization", "0003_initial"),
    ]

    operations = [
        migrations.RunPython(remove_qldt_group, migrations.RunPython.noop),
    ]
