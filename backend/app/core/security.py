"""Password hashing and token helpers.

- Passwords: Argon2id via argon2-cffi (its default variant and parameters,
  which follow the RFC 9106 recommendations).
- Access tokens: short-lived JWTs signed with HS256 (PyJWT).
- Refresh tokens: opaque random strings. Only their SHA-256 hash is stored,
  so a database leak doesn't expose usable tokens.
"""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import Settings

_password_hasher = PasswordHasher()

# Hash of a throwaway password, used to spend the same time verifying a login
# for an email that doesn't exist. Without it, response timing would reveal
# which emails are registered.
_DUMMY_PASSWORD_HASH = _password_hasher.hash("timing-equaliser-not-a-real-password")

ACCESS_TOKEN_TYPE = "access"  # noqa: S105  # token category label, not a secret


# --- Passwords ---------------------------------------------------------------


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    """True when `password` matches `password_hash`. Never raises for bad input."""
    try:
        return _password_hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def verify_dummy_password(password: str) -> None:
    """Burns the same CPU time as a real check; see `_DUMMY_PASSWORD_HASH`."""
    verify_password(_DUMMY_PASSWORD_HASH, password)


def password_needs_rehash(password_hash: str) -> bool:
    """True when the hash used older/weaker parameters and should be upgraded."""
    return _password_hasher.check_needs_rehash(password_hash)


# --- Access tokens (JWT) -----------------------------------------------------


class InvalidAccessTokenError(Exception):
    """The access token is missing, malformed, expired or not issued by us."""


def create_access_token(user_id: uuid.UUID, settings: Settings) -> tuple[str, int]:
    """Returns `(token, lifetime_in_seconds)` for the given user."""
    now = datetime.now(UTC)
    lifetime = timedelta(minutes=settings.access_token_ttl_minutes)
    claims = {
        "sub": str(user_id),
        "type": ACCESS_TOKEN_TYPE,
        "iss": settings.jwt_issuer,
        "iat": now,
        "exp": now + lifetime,
    }
    token = jwt.encode(
        claims, settings.jwt_secret.get_secret_value(), algorithm=settings.jwt_algorithm
    )
    return token, int(lifetime.total_seconds())


def decode_access_token(token: str, settings: Settings) -> uuid.UUID:
    """Validates signature, expiry, issuer and type; returns the user id."""
    try:
        claims = jwt.decode(
            token,
            settings.jwt_secret.get_secret_value(),
            # Pinning the algorithm list blocks "alg: none" and algorithm-confusion attacks.
            algorithms=[settings.jwt_algorithm],
            issuer=settings.jwt_issuer,
            options={"require": ["sub", "exp", "iat", "iss", "type"]},
        )
        if claims["type"] != ACCESS_TOKEN_TYPE:
            raise InvalidAccessTokenError("Wrong token type")
        return uuid.UUID(claims["sub"])
    except (jwt.InvalidTokenError, ValueError) as error:
        raise InvalidAccessTokenError(str(error)) from error


# --- Refresh tokens (opaque) -------------------------------------------------


def generate_refresh_token() -> str:
    """~384 bits of randomness, URL-safe so it can travel in JSON or headers."""
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    """SHA-256 is enough here: the token is already high-entropy random data."""
    return hashlib.sha256(token.encode()).hexdigest()
