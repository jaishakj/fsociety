"""unpublish sub-floor products and enforce minimum published price

Revision ID: 0007
Revises: 0006
"""

import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Unpublish any test/seed products priced below ₹99 (e.g. ₹1 Camilla dress)
    # rather than guessing a price.
    op.execute(
        sa.text(
            "UPDATE products SET status = 'draft' "
            "WHERE price < 99.00 AND status = 'published'"
        )
    )
    conn = op.get_bind()
    existing_checks = {
        c.get("name") for c in sa.inspect(conn).get_check_constraints("products")
    }
    if "ck_products_published_min_price" not in existing_checks:
        op.create_check_constraint(
            "ck_products_published_min_price",
            "products",
            "status <> 'published' OR price >= 99.00",
        )


def downgrade() -> None:
    op.drop_constraint("ck_products_published_min_price", "products", type_="check")
