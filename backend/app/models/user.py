from datetime import datetime

from sqlalchemy import BigInteger, CheckConstraint, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class User(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "monthly_limit IS NULL OR monthly_limit > 0", name="monthly_limit_positive"
        ),
    )

    # Stored lower-cased (normalised by the API schemas), so a plain unique index suffices.
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    # Argon2id hash string; includes its own salt and parameters.
    password_hash: Mapped[str] = mapped_column(String(255))

    # --- Set during the welcome setup (all optional) -------------------------
    # Overall spending cap for a calendar month; per-category caps are Budgets.
    monthly_limit: Mapped[int | None] = mapped_column(
        BigInteger, comment="Monthly spending limit in paise (₹1 = 100 paise)"
    )
    # When the welcome setup was finished or skipped; NULL means "show it".
    onboarding_completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
