"""/auth endpoints and /me."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, SessionDep, SettingsDep
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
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
