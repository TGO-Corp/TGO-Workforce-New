"""Add optional award photos, separate from employee profile photos."""
from alembic import op
import sqlalchemy as sa
revision = "a19d8e4b7c62"
down_revision = "b6d2e4f8a1c3"
branch_labels = None
depends_on = None

def upgrade():
    op.add_column("awards", sa.Column("photo_data", sa.Text(), nullable=True))
    op.add_column("awards", sa.Column("photo_updated_at", sa.DateTime(timezone=True), nullable=True))

def downgrade():
    op.drop_column("awards", "photo_updated_at")
    op.drop_column("awards", "photo_data")
