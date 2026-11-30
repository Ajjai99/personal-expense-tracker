from datetime import datetime

from sqlalchemy import BigInteger, CheckConstraint, DateTime, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class User(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("monthly_income IS NULL OR monthly_income > 0", name="income_positive"),
        CheckConstraint("payday IS NULL OR payday BETWEEN 1 AND 31", name="payday_valid"),
    )

    # Stored lower-cased (normalised by the API schemas), so a plain unique index suffices.
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    # Argon2id hash string; includes its own salt and parameters.
    password_hash: Mapped[str] = mapped_column(String(255))

    # --- Set during the welcome setup (all optional) -------------------------
    monthly_income: Mapped[int | None] = mapped_column(
        BigInteger, comment="Expected monthly take-home income in paise (₹1 = 100 paise)"
    )
    # Day of the month the salary usually arrives (31 means "last day").
    payday: Mapped[int | None] = mapped_column(SmallInteger)
    # When the welcome setup was finished or skipped; NULL means "show it".
    onboarding_completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
