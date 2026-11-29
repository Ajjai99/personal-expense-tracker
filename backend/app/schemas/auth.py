"""Auth request/response bodies. Limits match the mobile app's validation.ts."""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, EmailStr, Field

from app.schemas.common import ApiModel, Trimmed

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


class RefreshRequest(ApiModel):
    refresh_token: str = Field(min_length=1, max_length=200)


class UserRead(ApiModel):
    id: uuid.UUID
    name: str
    email: str
    created_at: datetime


class TokenPair(ApiModel):
    access_token: str
    refresh_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105  # OAuth scheme name, not a secret
    # Access token lifetime in seconds, so the client can refresh before expiry.
    expires_in: int


class AuthResponse(TokenPair):
    user: UserRead
