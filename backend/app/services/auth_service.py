"""Registration, login, token refresh (with rotation), logout, profile and password."""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import security
from app.core.config import Settings
from app.core.errors import AuthenticationError, ConflictError, ValidationFailedError
from app.models import RefreshToken, User
from app.schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    DeleteAccountRequest,
    LoginRequest,
    ProfileUpdate,
    RegisterRequest,
    TokenPair,
    UserRead,
)
from app.services.defaults import add_default_data

# Deliberately vague: never reveal whether the email or the password was wrong.
INVALID_CREDENTIALS = "Incorrect email or password."
INVALID_SESSION = "Your session has expired. Please log in again."
EMAIL_TAKEN = "An account with this email already exists."
# Sent as 422, not 401: the app treats 401 as "session expired" and would log the user out.
WRONG_CURRENT_PASSWORD = "Your current password is incorrect."  # noqa: S105  # message, not a secret


async def register(
    session: AsyncSession, data: RegisterRequest, settings: Settings
) -> AuthResponse:
    """Creates the user with starter categories/accounts and logs them in."""
    if await _find_user_by_email(session, data.email):
        raise ConflictError(EMAIL_TAKEN)

    user = User(
        name=data.name, email=data.email, password_hash=security.hash_password(data.password)
    )
    session.add(user)
    try:
        await session.flush()  # assigns user.id and catches a duplicate email early
    except IntegrityError as error:
        # Another request registered the same email between our check and insert.
        await session.rollback()
        raise ConflictError(EMAIL_TAKEN) from error

    add_default_data(session, user.id)
    tokens = await _issue_tokens(session, user.id, family_id=uuid.uuid4(), settings=settings)
    await session.commit()
    return _auth_response(user, tokens)


async def login(session: AsyncSession, data: LoginRequest, settings: Settings) -> AuthResponse:
    """Checks the password and starts a new session (a new refresh-token family)."""
    user = await _find_user_by_email(session, data.email)

    if user is None:
        security.verify_dummy_password(data.password)  # keep timing identical
        raise AuthenticationError(INVALID_CREDENTIALS)
    if not security.verify_password(user.password_hash, data.password):
        raise AuthenticationError(INVALID_CREDENTIALS)

    # Transparently upgrade hashes made with older Argon2 parameters.
    if security.password_needs_rehash(user.password_hash):
        user.password_hash = security.hash_password(data.password)

    tokens = await _issue_tokens(session, user.id, family_id=uuid.uuid4(), settings=settings)
    await session.commit()
    return _auth_response(user, tokens)


async def refresh(session: AsyncSession, raw_token: str, settings: Settings) -> TokenPair:
    """Exchanges a refresh token for a new pair and revokes the old one.

    Presenting an already-revoked token means it was copied and used twice
    (by the app and by someone else), so the whole session is revoked.
    """
    now = datetime.now(UTC)
    stored = await session.scalar(
        select(RefreshToken)
        .where(RefreshToken.token_hash == security.hash_refresh_token(raw_token))
        # Lock the row so two simultaneous refreshes can't both succeed.
        .with_for_update()
    )

    if stored is None:
        raise AuthenticationError(INVALID_SESSION)

    if stored.revoked_at is not None:
        await _revoke_family(session, stored.family_id, now)
        await session.commit()
        raise AuthenticationError(INVALID_SESSION)

    if stored.expires_at <= now:
        raise AuthenticationError(INVALID_SESSION)

    stored.revoked_at = now
    tokens = await _issue_tokens(session, stored.user_id, stored.family_id, settings)
    await session.commit()
    return tokens


async def logout(session: AsyncSession, raw_token: str) -> None:
    """Ends the session that owns this refresh token. Unknown tokens are ignored,
    so logging out twice (or with a stale token) is harmless."""
    stored = await session.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == security.hash_refresh_token(raw_token)
        )
    )
    if stored is not None:
        await _revoke_family(session, stored.family_id, datetime.now(UTC))
        await session.commit()


# --- Profile -----------------------------------------------------------------


async def update_profile(session: AsyncSession, user: User, data: ProfileUpdate) -> UserRead:
    """Changes profile fields. A new email needs the current password.

    Income and payday may be cleared by sending null; omitted fields are untouched.
    """
    if data.name is not None:
        user.name = data.name

    sent = data.model_fields_set
    if "monthly_income" in sent:
        user.monthly_income = data.monthly_income
    if "payday" in sent:
        user.payday = data.payday
    if data.onboarding_completed and user.onboarding_completed_at is None:
        user.onboarding_completed_at = datetime.now(UTC)

    if data.email is not None and data.email != user.email:
        if not data.current_password or not security.verify_password(
            user.password_hash, data.current_password
        ):
            raise ValidationFailedError(
                "Enter your current password to change your email."
                if not data.current_password
                else WRONG_CURRENT_PASSWORD
            )
        if await _find_user_by_email(session, data.email):
            raise ConflictError(EMAIL_TAKEN)
        user.email = data.email

    try:
        await session.commit()
    except IntegrityError as error:  # same email registered by someone else just now
        await session.rollback()
        raise ConflictError(EMAIL_TAKEN) from error
    return UserRead.model_validate(user)


async def change_password(
    session: AsyncSession, user: User, data: ChangePasswordRequest, settings: Settings
) -> TokenPair:
    """Sets a new password and signs out every other device.

    All existing sessions are revoked, and a fresh session is returned for
    the device that made the change, so it stays signed in.
    """
    if not security.verify_password(user.password_hash, data.current_password):
        raise ValidationFailedError(WRONG_CURRENT_PASSWORD)

    user.password_hash = security.hash_password(data.new_password)
    now = datetime.now(UTC)
    await session.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    tokens = await _issue_tokens(session, user.id, family_id=uuid.uuid4(), settings=settings)
    await session.commit()
    return tokens


async def delete_account(session: AsyncSession, user: User, data: DeleteAccountRequest) -> None:
    """Permanently deletes the user and everything that belongs to them.

    Deleting the `users` row is enough: every user-owned table (categories,
    accounts, transactions, budgets, refresh tokens) references it with
    ON DELETE CASCADE, so PostgreSQL removes all of it in the same transaction,
    and all sessions on every device stop working.
    TODO(blob-storage): also delete the user's receipt files once they exist.
    """
    if not security.verify_password(user.password_hash, data.current_password):
        raise ValidationFailedError(WRONG_CURRENT_PASSWORD)
    await session.delete(user)
    await session.commit()


# --- Helpers -----------------------------------------------------------------


async def _find_user_by_email(session: AsyncSession, email: str) -> User | None:
    return await session.scalar(select(User).where(User.email == email))


async def _issue_tokens(
    session: AsyncSession, user_id: uuid.UUID, family_id: uuid.UUID, settings: Settings
) -> TokenPair:
    """Creates an access token and stores the hash of a new refresh token."""
    access_token, expires_in = security.create_access_token(user_id, settings)
    refresh_token = security.generate_refresh_token()

    session.add(
        RefreshToken(
            user_id=user_id,
            family_id=family_id,
            token_hash=security.hash_refresh_token(refresh_token),
            expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_ttl_days),
        )
    )
    return TokenPair(access_token=access_token, refresh_token=refresh_token, expires_in=expires_in)


async def _revoke_family(session: AsyncSession, family_id: uuid.UUID, now: datetime) -> None:
    await session.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )


def _auth_response(user: User, tokens: TokenPair) -> AuthResponse:
    return AuthResponse(**tokens.model_dump(), user=UserRead.model_validate(user))
