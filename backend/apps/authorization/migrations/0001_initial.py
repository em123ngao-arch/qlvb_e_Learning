from django.db import migrations


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("auth", "0012_alter_user_first_name_max_length"),
        ("contenttypes", "0002_remove_content_type_name"),
    ]

    operations = [
        migrations.RunSQL(
            sql=[
                "ALTER TABLE auth_permission ADD COLUMN IF NOT EXISTS module_ten VARCHAR(150) NOT NULL DEFAULT '';",
                "ALTER TABLE auth_permission ALTER COLUMN content_type_id DROP NOT NULL;",
                "ALTER TABLE auth_group ADD COLUMN IF NOT EXISTS ma_nhom_quyen VARCHAR(50) NULL;",
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_auth_group_ma_nhom_quyen ON auth_group (ma_nhom_quyen) WHERE ma_nhom_quyen IS NOT NULL;",
            ],
            reverse_sql=[
                "DROP INDEX IF EXISTS uq_auth_group_ma_nhom_quyen;",
                "ALTER TABLE auth_group DROP COLUMN IF EXISTS ma_nhom_quyen;",
                "ALTER TABLE auth_permission DROP COLUMN IF EXISTS module_ten;",
            ],
        ),
    ]
