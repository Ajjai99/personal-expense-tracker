"""Request/response bodies for categories, accounts, transactions and budgets."""

import uuid
from datetime import UTC, datetime
from typing import Annotated, ClassVar, Self

from pydantic import AfterValidator, AwareDatetime, Field, model_validator
from pydantic.alias_generators import to_camel

from app.schemas.common import MAX_AMOUNT_PAISE, ApiModel, Trimmed

# Money in paise: a positive whole number.
Paise = Annotated[int, Field(gt=0, le=MAX_AMOUNT_PAISE)]
HexColor = Annotated[str, Field(pattern=r"^#[0-9A-Fa-f]{6}$")]


def _to_utc(value: datetime) -> datetime:
    return value.astimezone(UTC)


# Any timezone is accepted on input; the API always stores and returns UTC ("...Z"),
# so a create response and a later read show the exact same value.
UtcDatetime = Annotated[AwareDatetime, AfterValidator(_to_utc)]


# --- Categories --------------------------------------------------------------


class CategoryCreate(ApiModel):
    name: Annotated[str, Trimmed(50)]
    icon: Annotated[str, Trimmed(50)]
    color: HexColor


class CategoryRead(CategoryCreate):
    id: uuid.UUID


class _PartialUpdate(ApiModel):
    """Base for PATCH bodies: omitted fields stay unchanged, and fields listed in
    `_required_if_sent` may be omitted but not set to null."""

    _required_if_sent: ClassVar[tuple[str, ...]] = ()

    @model_validator(mode="after")
    def reject_null_for_required_fields(self) -> Self:
        for field in self._required_if_sent:
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{to_camel(field)} cannot be empty.")
        return self


class CategoryUpdate(_PartialUpdate):
    """Partial update of name, icon and colour."""

    _required_if_sent: ClassVar[tuple[str, ...]] = ("name", "icon", "color")

    name: Annotated[str, Trimmed(50)] | None = None
    icon: Annotated[str, Trimmed(50)] | None = None
    color: HexColor | None = None


# --- Accounts ----------------------------------------------------------------


class AccountCreate(ApiModel):
    name: Annotated[str, Trimmed(50)]
    mask: Annotated[str, Field(pattern=r"^\d{4}$")] | None = None


class AccountRead(AccountCreate):
    id: uuid.UUID


class AccountUpdate(_PartialUpdate):
    """Send `"mask": null` to remove the last 4 digits."""

    _required_if_sent: ClassVar[tuple[str, ...]] = ("name",)

    name: Annotated[str, Trimmed(50)] | None = None
    mask: Annotated[str, Field(pattern=r"^\d{4}$")] | None = None


# --- Transactions ------------------------------------------------------------


class TransactionCreate(ApiModel):
    """An expense: every transaction is money spent."""

    amount: Paise
    category_id: uuid.UUID
    account_id: uuid.UUID
    merchant: Annotated[str, Trimmed(120)]
    note: Annotated[str, Trimmed(500)] | None = None
    # Exposed as "date" to match the mobile app; must include a timezone offset.
    occurred_at: UtcDatetime = Field(alias="date")
    is_recurring: bool = False


class TransactionUpdate(ApiModel):
    """Partial update: only the fields sent are changed (the result is re-validated)."""

    amount: Paise | None = None
    category_id: uuid.UUID | None = None
    account_id: uuid.UUID | None = None
    merchant: Annotated[str, Trimmed(120)] | None = None
    note: Annotated[str, Trimmed(500)] | None = None
    occurred_at: UtcDatetime | None = Field(default=None, alias="date")
    is_recurring: bool | None = None


class TransactionRead(ApiModel):
    id: uuid.UUID
    amount: int
    category_id: uuid.UUID
    account_id: uuid.UUID
    merchant: str
    note: str | None
    occurred_at: UtcDatetime = Field(alias="date")
    is_recurring: bool


class TransactionPage(ApiModel):
    items: list[TransactionRead]
    # Offset for the next page, or null when there are no more results.
    next_offset: int | None


# --- Budgets -----------------------------------------------------------------


class BudgetCreate(ApiModel):
    category_id: uuid.UUID
    # Exposed as "limit" to match the mobile app's Budget type.
    limit_amount: Paise = Field(alias="limit")


class BudgetUpdate(ApiModel):
    limit_amount: Paise = Field(alias="limit")


class BudgetRead(BudgetCreate):
    id: uuid.UUID
