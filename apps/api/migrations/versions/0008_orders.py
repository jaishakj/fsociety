"""add orders and order_items tables

Revision ID: 0008
Revises: 0007
"""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    tables = set(sa.inspect(conn).get_table_names())
    if "orders" not in tables:
        op.create_table(
            "orders",
            sa.Column("id", sa.Uuid(), primary_key=True),
            sa.Column("order_number", sa.String(length=32), nullable=False, unique=True),
            sa.Column(
                "user_id",
                sa.Uuid(),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("idempotency_key", sa.String(length=128), nullable=True, unique=True),
            sa.Column("customer_email", sa.String(length=255), nullable=False),
            sa.Column("recipient_name", sa.String(length=120), nullable=False),
            sa.Column("phone_number", sa.String(length=32), nullable=False),
            sa.Column("address_line_1", sa.String(length=200), nullable=False),
            sa.Column("address_line_2", sa.String(length=200), nullable=True),
            sa.Column("city", sa.String(length=100), nullable=False),
            sa.Column("state_or_region", sa.String(length=100), nullable=False),
            sa.Column("postal_code", sa.String(length=24), nullable=False),
            sa.Column("country", sa.String(length=100), nullable=False, server_default="India"),
            sa.Column("payment_method", sa.String(length=16), nullable=False),
            sa.Column("payment_status", sa.String(length=24), nullable=False, server_default="pending"),
            sa.Column(
                "order_status", sa.String(length=24), nullable=False, server_default="pending_payment"
            ),
            sa.Column("promo_code", sa.String(length=32), nullable=True),
            sa.Column("subtotal_inr", sa.Numeric(10, 2), nullable=False),
            sa.Column("discount_inr", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
            sa.Column("shipping_fee_inr", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
            sa.Column("cod_fee_inr", sa.Numeric(10, 2), nullable=False, server_default="0.00"),
            sa.Column("total_inr", sa.Numeric(10, 2), nullable=False),
            sa.Column("currency", sa.String(length=3), nullable=False, server_default="INR"),
            sa.Column("gateway_mode", sa.String(length=24), nullable=False, server_default="cod"),
            sa.Column("razorpay_order_id", sa.String(length=128), nullable=True),
            sa.Column("razorpay_payment_id", sa.String(length=128), nullable=True),
            sa.Column("razorpay_signature", sa.String(length=256), nullable=True),
            sa.Column("estimated_delivery_window", sa.String(length=64), nullable=False),
            sa.Column("failure_reason", sa.Text(), nullable=True),
            sa.Column("stock_deducted", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column(
                "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
            ),
            sa.Column(
                "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
            ),
        )
        op.create_index("ix_orders_order_number", "orders", ["order_number"], unique=True)
        op.create_index("ix_orders_user_id", "orders", ["user_id"])
        op.create_index("ix_orders_idempotency_key", "orders", ["idempotency_key"], unique=True)
        op.create_index("ix_orders_customer_email", "orders", ["customer_email"])
        op.create_index("ix_orders_razorpay_order_id", "orders", ["razorpay_order_id"])

    if "order_items" not in tables:
        op.create_table(
            "order_items",
            sa.Column("id", sa.Uuid(), primary_key=True),
            sa.Column(
                "order_id",
                sa.Uuid(),
                sa.ForeignKey("orders.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "product_id",
                sa.Uuid(),
                sa.ForeignKey("products.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("product_name", sa.String(length=255), nullable=False),
            sa.Column("product_slug", sa.String(length=255), nullable=False),
            sa.Column("size", sa.String(length=24), nullable=True),
            sa.Column("quantity", sa.Integer(), nullable=False),
            sa.Column("unit_price_inr", sa.Numeric(10, 2), nullable=False),
            sa.Column("line_total_inr", sa.Numeric(10, 2), nullable=False),
            sa.Column("image_url", sa.Text(), nullable=True),
        )
        op.create_index("ix_order_items_order_id", "order_items", ["order_id"])


def downgrade() -> None:
    op.drop_index("ix_order_items_order_id", table_name="order_items")
    op.drop_table("order_items")
    op.drop_index("ix_orders_razorpay_order_id", table_name="orders")
    op.drop_index("ix_orders_customer_email", table_name="orders")
    op.drop_index("ix_orders_idempotency_key", table_name="orders")
    op.drop_index("ix_orders_user_id", table_name="orders")
    op.drop_index("ix_orders_order_number", table_name="orders")
    op.drop_table("orders")
