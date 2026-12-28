from django.db import migrations
from authorization.rbac_seed import sync_rbac_data


def seed_phase2_permissions(apps, schema_editor):
    sync_rbac_data(apps=apps, schema_editor=schema_editor)


class Migration(migrations.Migration):
    dependencies = [
        ("authorization", "0004_remove_qldt_group"),
    ]

    operations = [
        migrations.RunPython(seed_phase2_permissions, migrations.RunPython.noop),
    ]
