"""Expenses only: drop income, transfers and payday; add a monthly spending limit.

The app now tracks spending only. This migration permanently DELETES every
income and transfer transaction and every income category (their budgets go
with them via ON DELETE CASCADE). Downgrading restores the columns, not that data.

Revision ID: 7c1e5a9b2f40
Revises: d33b7b8c8eff
Create Date: 2026-12-06 09:00:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "7c1e5a9b2f40"
down_revision: str | None = "d33b7b8c8eff"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

VIEW_COMMENT = (
    "COMMENT ON VIEW transactions_view IS "
    "'Read-only, human-friendly transactions: amounts in rupees, names instead of ids. "
    "Newest first: ORDER BY occurred_at DESC.'"
)

# The browsing view (added in d9a1ee4a32d2) reads `type` and `to_account_id`,
# so it is rebuilt around the columns that remain.
EXPENSES_VIEW = """
CREATE VIEW transactions_view AS
SELECT
    t.occurred_at,
    u.email                              AS user_email,
    t.merchant,
    c.name                               AS category,
    a.name                               AS account,
    (t.amount / 100.0)::numeric(14, 2)   AS amount_rupees,
    t.amount                             AS amount_paise,
    t.note,
    t.is_recurring,
    t.id,
    t.created_at
FROM transactions t
JOIN users u ON u.id = t.user_id
JOIN accounts a ON a.id = t.account_id
JOIN categories c ON c.id = t.category_id
"""

# Copied from d9a1ee4a32d2 so a downgrade restores the view exactly.
PREVIOUS_VIEW = """
CREATE VIEW transactions_view AS
SELECT
    t.occurred_at,
    u.email                              AS user_email,
    t.type,
    t.merchant,
    c.name                               AS category,
    a.name                               AS account,
    ta.name                              AS to_account,
    (t.amount / 100.0)::numeric(14, 2)   AS amount_rupees,
    t.amount                             AS amount_paise,
    t.note,
    t.is_recurring,
    t.id,
    t.created_at
FROM transactions t
JOIN users u ON u.id = t.user_id
JOIN accounts a ON a.id = t.account_id
LEFT JOIN accounts ta ON ta.id = t.to_account_id
LEFT JOIN categories c ON c.id = t.category_id
"""


def upgrade() -> None:
    op.execute("DROP VIEW IF EXISTS transactions_view")

    # --- Data: remove everything that isn't an expense -----------------------
    # The category check catches any expense filed under an income category,
    # which only the API (not the database) used to prevent.
    op.execute(
        "DELETE FROM transactions WHERE type <> 'expense'"
        " OR category_id IN (SELECT id FROM categories WHERE kind = 'income')"
    )
    op.execute("DELETE FROM categories WHERE kind = 'income'")

    # --- transactions: no type, no destination account, category required ----
    op.drop_constraint(
        op.f("ck_transactions_type_fields_consistent"), "transactions", type_="check"
    )
    op.drop_constraint(op.f("ck_transactions_type_valid"), "transactions", type_="check")
    # Dropping the column also drops its foreign key and index.
    op.drop_column("transactions", "to_account_id")
    op.drop_column("transactions", "type")
    op.alter_column("transactions", "category_id", nullable=False)

    # --- categories: no kind; names are unique per user ----------------------
    op.drop_constraint("uq_categories_user_kind_name", "categories", type_="unique")
    op.drop_constraint(op.f("ck_categories_kind_valid"), "categories", type_="check")
    op.drop_column("categories", "kind")
    op.create_unique_constraint("uq_categories_user_name", "categories", ["user_id", "name"])

    # --- users: monthly limit replaces income and payday ---------------------
    op.drop_constraint(op.f("ck_users_payday_valid"), "users", type_="check")
    op.drop_constraint(op.f("ck_users_income_positive"), "users", type_="check")
    op.drop_column("users", "payday")
    op.drop_column("users", "monthly_income")
    op.add_column(
        "users",
        sa.Column(
            "monthly_limit",
            sa.BigInteger(),
            nullable=True,
            comment="Monthly spending limit in paise (₹1 = 100 paise)",
        ),
    )
    op.create_check_constraint(
        "monthly_limit_positive", "users", "monthly_limit IS NULL OR monthly_limit > 0"
    )

    op.execute(EXPENSES_VIEW)
    op.execute(VIEW_COMMENT)


def downgrade() -> None:
    op.execute("DROP VIEW IF EXISTS transactions_view")

    op.drop_constraint(op.f("ck_users_monthly_limit_positive"), "users", type_="check")
    op.drop_column("users", "monthly_limit")
    op.add_column(
        "users",
        sa.Column(
            "monthly_income",
            sa.BigInteger(),
            nullable=True,
            comment="Expected monthly take-home income in paise (₹1 = 100 paise)",
        ),
    )
    op.add_column("users", sa.Column("payday", sa.SmallInteger(), nullable=True))
    op.create_check_constraint(
        "income_positive", "users", "monthly_income IS NULL OR monthly_income > 0"
    )
    op.create_check_constraint("payday_valid", "users", "payday IS NULL OR payday BETWEEN 1 AND 31")

    op.drop_constraint("uq_categories_user_name", "categories", type_="unique")
    op.add_column(
        "categories",
        sa.Column("kind", sa.String(length=16), nullable=False, server_default="expense"),
    )
    op.alter_column("categories", "kind", server_default=None)
    op.create_check_constraint("kind_valid", "categories", "kind IN ('expense', 'income')")
    op.create_unique_constraint(
        "uq_categories_user_kind_name", "categories", ["user_id", "kind", "name"]
    )

    op.alter_column("transactions", "category_id", nullable=True)
    op.add_column(
        "transactions",
        sa.Column("type", sa.String(length=16), nullable=False, server_default="expense"),
    )
    op.alter_column("transactions", "type", server_default=None)
    op.add_column("transactions", sa.Column("to_account_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_transactions_to_account_id_accounts"),
        "transactions",
        "accounts",
        ["to_account_id"],
        ["id"],
    )
    op.create_index(
        op.f("ix_transactions_to_account_id"), "transactions", ["to_account_id"], unique=False
    )
    op.create_check_constraint(
        "type_valid", "transactions", "type IN ('expense', 'income', 'transfer')"
    )
    op.create_check_constraint(
        "type_fields_consistent",
        "transactions",
        "(type = 'transfer' AND category_id IS NULL AND to_account_id IS NOT NULL"
        " AND to_account_id <> account_id)"
        " OR (type <> 'transfer' AND category_id IS NOT NULL AND to_account_id IS NULL)",
    )

    op.execute(PREVIOUS_VIEW)
    op.execute(VIEW_COMMENT)
