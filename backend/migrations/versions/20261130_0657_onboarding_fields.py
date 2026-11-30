"""Welcome setup: monthly income, payday and an "onboarding done" timestamp.

Existing users have already been using the app, so they're marked as done
(using their sign-up time) and won't be shown the setup.

Revision ID: d33b7b8c8eff
Revises: d9a1ee4a32d2
Create Date: 2026-11-30 06:57:00+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d33b7b8c8eff"
down_revision: str | None = "d9a1ee4a32d2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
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
    op.add_column(
        "users", sa.Column("onboarding_completed_at", sa.DateTime(timezone=True), nullable=True)
    )
    # Alembic doesn't detect CHECK constraints, so they're written here by hand.
    op.create_check_constraint(
        "income_positive", "users", "monthly_income IS NULL OR monthly_income > 0"
    )
    op.create_check_constraint("payday_valid", "users", "payday IS NULL OR payday BETWEEN 1 AND 31")

    # People who already use the app shouldn't be sent through the welcome setup.
    op.execute("UPDATE users SET onboarding_completed_at = created_at")


def downgrade() -> None:
    op.drop_constraint("payday_valid", "users", type_="check")
    op.drop_constraint("income_positive", "users", type_="check")
    op.drop_column("users", "onboarding_completed_at")
    op.drop_column("users", "payday")
    op.drop_column("users", "monthly_income")
