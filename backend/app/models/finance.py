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

# Shown by DBeaver/psql (`\d+ transactions`) so nobody mistakes 50000 for ₹50,000.
PAISE_COMMENT = "Amount in paise (₹1 = 100 paise): 50000 means ₹500.00"


class Category(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "categories"
    __table_args__ = (UniqueConstraint("user_id", "name", name="uq_categories_user_name"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(50))
    # Icon key the mobile app maps to a Phosphor icon, e.g. "restaurant-outline"
    # (see mobile/src/components/ui/category-icon.tsx).
    icon: Mapped[str] = mapped_column(String(50))
    # Hex colour, e.g. "#A855F7".
    color: Mapped[str] = mapped_column(String(7))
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
    """One expense. The app tracks spending only: there is no income or transfer."""

    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("amount > 0", name="amount_positive"),
        # Lists are always "this user's transactions, newest first".
        Index("ix_transactions_user_id_occurred_at", "user_id", "occurred_at"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    amount: Mapped[int] = mapped_column(BigInteger, comment=PAISE_COMMENT)
    # No ON DELETE action: a category or account that is still in use can't be deleted.
    category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("categories.id"), index=True)
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    merchant: Mapped[str] = mapped_column(String(120))
    note: Mapped[str | None] = mapped_column(String(500))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False)


class Budget(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Monthly spending limit for one category."""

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
