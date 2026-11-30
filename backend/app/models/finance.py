"""Categories, accounts, transactions and budgets: all owned by a user.

Money is stored as BIGINT paise (₹1 = 100 paise), never as floats.
Every row carries `user_id`, and every query filters by it.
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

# Kept as CHECK-constrained strings rather than native Postgres enums,
# because adding a value to a native enum needs awkward migrations.
CATEGORY_KINDS = ("expense", "income")

# Shown by DBeaver/psql (`\d+ transactions`) so nobody mistakes 50000 for ₹50,000.
PAISE_COMMENT = "Amount in paise (₹1 = 100 paise): 50000 means ₹500.00"
TRANSACTION_TYPES = ("expense", "income", "transfer")


def _in_list(column: str, values: tuple[str, ...]) -> str:
    quoted = ", ".join(f"'{value}'" for value in values)
    return f"{column} IN ({quoted})"


class Category(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "categories"
    __table_args__ = (
        CheckConstraint(_in_list("kind", CATEGORY_KINDS), name="kind_valid"),
        UniqueConstraint("user_id", "kind", "name", name="uq_categories_user_kind_name"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(50))
    # Ionicons glyph name used by the mobile app, e.g. "restaurant-outline".
    icon: Mapped[str] = mapped_column(String(50))
    # Hex colour, e.g. "#A855F7".
    color: Mapped[str] = mapped_column(String(7))
    kind: Mapped[str] = mapped_column(String(16))
    # Display order (lowest first). Starter rows follow the design's order.
    position: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")


class Account(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "accounts"
    __table_args__ = (UniqueConstraint("user_id", "name", name="uq_accounts_user_name"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(50))
    # Last 4 digits of the card/account, shown as "Credit Card ··4021". Optional.
    mask: Mapped[str | None] = mapped_column(String(4))
    # Display order (lowest first). Starter rows follow the design's order.
    position: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")


class Transaction(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint(_in_list("type", TRANSACTION_TYPES), name="type_valid"),
        CheckConstraint("amount > 0", name="amount_positive"),
        # Transfers move money between two different accounts and have no category;
        # expenses and income always have a category and no destination account.
        CheckConstraint(
            "(type = 'transfer' AND category_id IS NULL AND to_account_id IS NOT NULL"
            " AND to_account_id <> account_id)"
            " OR (type <> 'transfer' AND category_id IS NOT NULL AND to_account_id IS NULL)",
            name="type_fields_consistent",
        ),
        # Lists are always "this user's transactions, newest first".
        Index("ix_transactions_user_id_occurred_at", "user_id", "occurred_at"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    type: Mapped[str] = mapped_column(String(16))
    # Always positive; `type` says whether money came in or went out.
    amount: Mapped[int] = mapped_column(BigInteger, comment=PAISE_COMMENT)
    # No ON DELETE action: a category or account that is still in use can't be deleted.
    category_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("categories.id"), index=True)
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    to_account_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("accounts.id"), index=True)
    merchant: Mapped[str] = mapped_column(String(120))
    note: Mapped[str | None] = mapped_column(String(500))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False)


class Budget(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Monthly spending limit for one expense category."""

    __tablename__ = "budgets"
    __table_args__ = (
        CheckConstraint("limit_amount > 0", name="limit_positive"),
        UniqueConstraint("user_id", "category_id", name="uq_budgets_user_category"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("categories.id", ondelete="CASCADE"))
    limit_amount: Mapped[int] = mapped_column(BigInteger, comment=PAISE_COMMENT)
