"""Make paise amounts easier to read when browsing the database.

- Column comments on transactions.amount and budgets.limit_amount explain
  the unit (shown by DBeaver on hover and by psql's `\\d+`).
- `transactions_view`: a read-only view with rupees and readable names,
  for browsing/reporting. The app never uses it; it reads the tables.

Revision ID: d9a1ee4a32d2
Revises: faf14f2e389e
Create Date: 2026-11-30 06:24:58.532043+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d9a1ee4a32d2"
down_revision: str | None = "faf14f2e389e"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PAISE_COMMENT = "Amount in paise (₹1 = 100 paise): 50000 means ₹500.00"

TRANSACTIONS_VIEW = """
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
    for table, column in (("budgets", "limit_amount"), ("transactions", "amount")):
        op.alter_column(
            table,
            column,
            existing_type=sa.BIGINT(),
            comment=PAISE_COMMENT,
            existing_nullable=False,
        )

    op.execute(TRANSACTIONS_VIEW)
    op.execute(
        "COMMENT ON VIEW transactions_view IS "
        "'Read-only, human-friendly transactions: amounts in rupees, names instead of ids. "
        "Newest first: ORDER BY occurred_at DESC.'"
    )


def downgrade() -> None:
    op.execute("DROP VIEW IF EXISTS transactions_view")

    for table, column in (("transactions", "amount"), ("budgets", "limit_amount")):
        op.alter_column(
            table,
            column,
            existing_type=sa.BIGINT(),
            comment=None,
            existing_comment=PAISE_COMMENT,
            existing_nullable=False,
        )
