"""Registration, login, token refresh/rotation, logout and /me."""

from datetime import UTC, datetime, timedelta

import jwt
from httpx import AsyncClient
from sqlalchemy import select, update

from app.db.session import get_sessionmaker
from app.models import RefreshToken, User
from tests.conftest import PASSWORD, bearer, register_user

API = "/api/v1"


async def login(client: AsyncClient, email: str = "ajjai@example.com", password: str = PASSWORD):
    return await client.post(f"{API}/auth/login", json={"email": email, "password": password})


async def refresh(client: AsyncClient, token: str):
    return await client.post(f"{API}/auth/refresh", json={"refreshToken": token})


# --- Register ----------------------------------------------------------------


async def test_register_returns_tokens_and_profile(client: AsyncClient):
    body = await register_user(client, email="  Ajjai@Example.COM ", name="  Ajjai PR ")

    assert body["tokenType"] == "bearer"
    assert body["expiresIn"] == 15 * 60
    assert body["accessToken"] and body["refreshToken"]
    assert body["user"]["email"] == "ajjai@example.com"  # normalised
    assert body["user"]["name"] == "Ajjai PR"  # trimmed


async def test_register_stores_an_argon2id_hash_not_the_password(client: AsyncClient):
    await register_user(client)
    async with get_sessionmaker()() as session:
        user = await session.scalar(select(User))
    assert user is not None
    assert user.password_hash.startswith("$argon2id$")
    assert PASSWORD not in user.password_hash


async def test_register_creates_starter_categories_and_accounts(client: AsyncClient):
    auth = await register_user(client)

    categories = (await client.get(f"{API}/categories", headers=bearer(auth))).json()
    accounts = (await client.get(f"{API}/accounts", headers=bearer(auth))).json()

    assert len(categories) == 8
    assert categories[0]["name"] == "Dining"
    assert "kind" not in categories[0]
    assert [account["name"] for account in accounts] == ["Bank Account", "Credit Card", "Cash"]


async def test_register_rejects_duplicate_email_case_insensitively(client: AsyncClient):
    await register_user(client, email="ajjai@example.com")
    response = await client.post(
        f"{API}/auth/register",
        json={"name": "Other", "email": "AJJAI@example.com", "password": PASSWORD},
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "An account with this email already exists."


async def test_register_validates_input(client: AsyncClient):
    cases = [
        ({"name": "A", "email": "not-an-email", "password": PASSWORD}, "email"),
        ({"name": "A", "email": "a@example.com", "password": "short"}, "password"),
        ({"name": "   ", "email": "a@example.com", "password": PASSWORD}, "name"),
        ({"name": "A", "email": "a@example.com", "password": "x" * 129}, "password"),
    ]
    for payload, field in cases:
        response = await client.post(f"{API}/auth/register", json=payload)
        assert response.status_code == 422, payload
        assert response.json()["detail"].startswith(field), response.json()


# --- Login -------------------------------------------------------------------


async def test_login_succeeds_with_any_email_casing(client: AsyncClient):
    await register_user(client)
    response = await login(client, email="AJJAI@example.com")
    assert response.status_code == 200
    assert response.json()["user"]["email"] == "ajjai@example.com"


async def test_login_gives_the_same_error_for_wrong_password_and_unknown_email(
    client: AsyncClient,
):
    await register_user(client)
    wrong_password = await login(client, password="wrong-password")
    unknown_email = await login(client, email="nobody@example.com")

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert (
        wrong_password.json() == unknown_email.json() == {"detail": "Incorrect email or password."}
    )


# --- Access tokens / me ------------------------------------------------------


async def test_me_requires_a_valid_access_token(client: AsyncClient, auth: dict):
    assert (await client.get(f"{API}/me", headers=bearer(auth))).json()["name"] == "Ajjai"

    missing = await client.get(f"{API}/me")
    garbage = await client.get(f"{API}/me", headers={"Authorization": "Bearer nope"})
    assert missing.status_code == garbage.status_code == 401
    assert missing.headers["www-authenticate"] == "Bearer"


async def test_expired_or_forged_access_tokens_are_rejected(client: AsyncClient, auth: dict):
    claims = jwt.decode(auth["accessToken"], options={"verify_signature": False})

    expired = {**claims, "exp": datetime.now(UTC) - timedelta(seconds=1)}
    expired_token = jwt.encode(
        expired, "test-secret-that-is-at-least-32-characters-long", algorithm="HS256"
    )
    forged_token = jwt.encode(
        claims, "a-different-secret-of-at-least-32-chars!!", algorithm="HS256"
    )
    unsigned_token = jwt.encode(claims, key=None, algorithm="none")

    for token in (expired_token, forged_token, unsigned_token):
        response = await client.get(f"{API}/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401


async def test_refresh_token_cannot_be_used_as_access_token(client: AsyncClient, auth: dict):
    response = await client.get(
        f"{API}/me", headers={"Authorization": f"Bearer {auth['refreshToken']}"}
    )
    assert response.status_code == 401


# --- Refresh rotation --------------------------------------------------------


async def test_refresh_rotates_the_token(client: AsyncClient, auth: dict):
    response = await refresh(client, auth["refreshToken"])
    assert response.status_code == 200
    new = response.json()

    assert new["refreshToken"] != auth["refreshToken"]
    assert (await client.get(f"{API}/me", headers=bearer(new))).status_code == 200


async def test_reusing_a_rotated_refresh_token_revokes_the_whole_session(
    client: AsyncClient, auth: dict
):
    first_rotation = (await refresh(client, auth["refreshToken"])).json()

    # An attacker replays the old token: rejected...
    replay = await refresh(client, auth["refreshToken"])
    assert replay.status_code == 401
    # ...and the legitimate, newer token is now revoked too.
    assert (await refresh(client, first_rotation["refreshToken"])).status_code == 401


async def test_sessions_on_different_devices_are_independent(client: AsyncClient, auth: dict):
    phone = auth
    tablet = (await login(client)).json()

    await refresh(client, phone["refreshToken"])
    await refresh(client, phone["refreshToken"])  # reuse → phone's session revoked

    assert (await refresh(client, tablet["refreshToken"])).status_code == 200


async def test_expired_refresh_token_is_rejected(client: AsyncClient, auth: dict):
    async with get_sessionmaker()() as session:
        await session.execute(
            update(RefreshToken).values(expires_at=datetime.now(UTC) - timedelta(minutes=1))
        )
        await session.commit()

    response = await refresh(client, auth["refreshToken"])
    assert response.status_code == 401
    assert response.json()["detail"] == "Your session has expired. Please log in again."


async def test_unknown_refresh_token_is_rejected(client: AsyncClient):
    assert (await refresh(client, "not-a-real-token")).status_code == 401


# --- Logout ------------------------------------------------------------------


async def test_logout_revokes_the_session_and_is_idempotent(client: AsyncClient, auth: dict):
    payload = {"refreshToken": auth["refreshToken"]}
    assert (await client.post(f"{API}/auth/logout", json=payload)).status_code == 204
    assert (await client.post(f"{API}/auth/logout", json=payload)).status_code == 204
    assert (await refresh(client, auth["refreshToken"])).status_code == 401


async def test_refresh_tokens_are_stored_hashed(client: AsyncClient, auth: dict):
    async with get_sessionmaker()() as session:
        stored = await session.scalar(select(RefreshToken))
    assert stored is not None
    assert stored.token_hash != auth["refreshToken"]
    assert len(stored.token_hash) == 64
