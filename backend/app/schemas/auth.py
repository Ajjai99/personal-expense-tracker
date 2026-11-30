"""Auth request/response bodies. Limits match the mobile app's validation.ts."""

import uuid
from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import AfterValidator, EmailStr, Field, model_validator

from app.schemas.common import MAX_AMOUNT_PAISE, ApiModel, Trimmed

PASSWORD_MIN_LENGTH = 8
# Caps the work Argon2 does per request (very long inputs are a cheap DoS vector).
PASSWORD_MAX_LENGTH = 128

# Lower-cased so "Ajjai@X.com" and "ajjai@x.com" are the same account.
NormalizedEmail = Annotated[EmailStr, AfterValidator(lambda email: email.lower())]


class RegisterRequest(ApiModel):
    name: Annotated[str, Trimmed(100)]
    email: NormalizedEmail = Field(max_length=254)
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=PASSWORD_MAX_LENGTH)


class LoginRequest(ApiModel):
    email: NormalizedEmail = Field(max_length=254)
    # No minimum length at login: just check it against the stored hash.
    password: str = Field(min_length=1, max_length=PASSWORD_MAX_LENGTH)


class ProfileUpdate(ApiModel):
    """Change profile fields. Omitted fields stay as they are.

    Changing the email also needs `currentPassword`, so someone holding an
    unlocked phone can't take over the account by redirecting it.
    """

    name: Annotated[str, Trimmed(100)] | None = None
    email: NormalizedEmail | None = Field(default=None, max_length=254)
    current_password: str | None = Field(default=None, max_length=PASSWORD_MAX_LENGTH)
    # Send null to clear. Paise, e.g. 5000000 = ₹50,000 a month.
    monthly_income: int | None = Field(default=None, gt=0, le=MAX_AMOUNT_PAISE)
    payday: int | None = Field(default=None, ge=1, le=31)
    # Only `true` is meaningful: marks the welcome setup as done (finished or skipped).
    onboarding_completed: Literal[True] | None = None

    @model_validator(mode="after")
    def reject_nulls(self) -> Self:
        for field in ("name", "email"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be empty.")
        return self


class ChangePasswordRequest(ApiModel):
    current_password: str = Field(min_length=1, max_length=PASSWORD_MAX_LENGTH)
    new_password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=PASSWORD_MAX_LENGTH)

    @model_validator(mode="after")
    def must_change(self) -> Self:
        if self.new_password == self.current_password:
            raise ValueError("Your new password must be different from the current one.")
        return self


class DeleteAccountRequest(ApiModel):
    """Deleting the account is permanent, so the current password is required."""

    current_password: str = Field(min_length=1, max_length=PASSWORD_MAX_LENGTH)


class RefreshRequest(ApiModel):
    refresh_token: str = Field(min_length=1, max_length=200)


class UserRead(ApiModel):
    id: uuid.UUID
    name: str
    email: str
    created_at: datetime
    monthly_income: int | None
    payday: int | None
    # True once the welcome setup was finished or skipped.
    onboarding_completed: bool

    @model_validator(mode="before")
    @classmethod
    def from_user(cls, value: object) -> object:
        """Derives `onboarding_completed` from the stored timestamp."""
        if hasattr(value, "onboarding_completed_at"):
            return {
                "id": value.id,
                "name": value.name,
                "email": value.email,
                "created_at": value.created_at,
                "monthly_income": value.monthly_income,
                "payday": value.payday,
                "onboarding_completed": value.onboarding_completed_at is not None,
            }
        return value


class TokenPair(ApiModel):
    access_token: str
    refresh_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105  # OAuth scheme name, not a secret
    # Access token lifetime in seconds, so the client can refresh before expiry.
    expires_in: int


class AuthResponse(TokenPair):
    user: UserRead
