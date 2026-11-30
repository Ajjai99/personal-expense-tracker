"""/auth endpoints and /me."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, SessionDep, SettingsDep
from app.schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    DeleteAccountRequest,
    LoginRequest,
    ProfileUpdate,
    RefreshRequest,
    RegisterRequest,
    TokenPair,
    UserRead,
)
from app.services import auth_service

router = APIRouter(tags=["auth"])


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
async def register(
    body: RegisterRequest, session: SessionDep, settings: SettingsDep
) -> AuthResponse:
    """Create an account (with starter categories and accounts) and log in."""
    return await auth_service.register(session, body, settings)


@router.post("/auth/login")
async def login(body: LoginRequest, session: SessionDep, settings: SettingsDep) -> AuthResponse:
    """Exchange email and password for an access token and a refresh token."""
    return await auth_service.login(session, body, settings)


@router.post("/auth/refresh")
async def refresh(body: RefreshRequest, session: SessionDep, settings: SettingsDep) -> TokenPair:
    """Exchange a refresh token for a new pair. The old refresh token stops working."""
    return await auth_service.refresh(session, body.refresh_token, settings)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(body: RefreshRequest, session: SessionDep) -> None:
    """End the session that owns this refresh token (safe to call more than once)."""
    await auth_service.logout(session, body.refresh_token)


@router.get("/me")
async def me(user: CurrentUser) -> UserRead:
    """The signed-in user's profile."""
    return UserRead.model_validate(user)


@router.patch("/me")
async def update_me(body: ProfileUpdate, user: CurrentUser, session: SessionDep) -> UserRead:
    """Change your name and/or email (a new email requires `currentPassword`)."""
    return await auth_service.update_profile(session, user, body)


@router.post("/me/password")
async def change_password(
    body: ChangePasswordRequest, user: CurrentUser, session: SessionDep, settings: SettingsDep
) -> TokenPair:
    """Change your password. Other devices are signed out; this one gets new tokens."""
    return await auth_service.change_password(session, user, body, settings)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(body: DeleteAccountRequest, user: CurrentUser, session: SessionDep) -> None:
    """Permanently delete your account and all of its data (needs `currentPassword`).

    This can't be undone: transactions, categories, accounts, budgets and every
    login session are removed immediately.
    """
    await auth_service.delete_account(session, user, body)
