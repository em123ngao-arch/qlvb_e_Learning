from django.db import migrations
from authorization.rbac_seed import sync_rbac_data


def seed_rbac(apps, schema_editor):
    sync_rbac_data(apps=apps, schema_editor=schema_editor)


class Migration(migrations.Migration):
    dependencies = [
        ("authorization", "0001_initial"),
        ("organizations", "0001_initial"),
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_rbac, migrations.RunPython.noop),
    ]
