"""Deleting an account removes the user and every row that belongs to them."""

import uuid

from httpx import AsyncClient
from sqlalchemy import func, select

from app.db.session import get_sessionmaker
from app.models import Account, Budget, Category, RefreshToken, Transaction, User
from tests.conftest import PASSWORD, bearer, register_user

API = "/api/v1"
USER_TABLES = (Category, Account, Transaction, Budget, RefreshToken)


async def delete_me(client: AsyncClient, auth: dict, password: str = PASSWORD):
    return await client.request(
        "DELETE", f"{API}/me", json={"currentPassword": password}, headers=bearer(auth)
    )


async def rows_owned_by(user_id: str) -> dict[str, int]:
    """Row count per table for one user (users table included)."""
    uid = uuid.UUID(user_id)
    async with get_sessionmaker()() as session:
        counts = {
            model.__tablename__: await session.scalar(
                select(func.count()).select_from(model).where(model.user_id == uid)
            )
            for model in USER_TABLES
        }
        counts["users"] = await session.scalar(
            select(func.count()).select_from(User).where(User.id == uid)
        )
    return counts


async def add_some_data(client: AsyncClient, auth: dict) -> None:
    headers = bearer(auth)
    categories = (await client.get(f"{API}/categories", headers=headers)).json()
    accounts = (await client.get(f"{API}/accounts", headers=headers)).json()
    dining = next(c["id"] for c in categories if c["name"] == "Dining")
    await client.post(
        f"{API}/budgets", json={"categoryId": dining, "limit": 100_000}, headers=headers
    )
    await client.post(
        f"{API}/transactions",
        json={
            "type": "expense",
            "amount": 45_000,
            "categoryId": dining,
            "accountId": accounts[0]["id"],
            "merchant": "Coffee",
            "date": "2026-11-28T09:00:00Z",
        },
        headers=headers,
    )


async def test_deletes_the_user_and_all_of_their_data(client: AsyncClient, auth: dict):
    await add_some_data(client, auth)
    user_id = auth["user"]["id"]
    before = await rows_owned_by(user_id)
    assert all(count > 0 for count in before.values()), before

    response = await delete_me(client, auth)

    assert response.status_code == 204
    assert await rows_owned_by(user_id) == dict.fromkeys(before, 0)


async def test_other_users_are_untouched(client: AsyncClient, auth: dict):
    bob = await register_user(client, email="bob@example.com", name="Bob")
    await add_some_data(client, bob)
    bob_before = await rows_owned_by(bob["user"]["id"])

    await delete_me(client, auth)

    assert await rows_owned_by(bob["user"]["id"]) == bob_before


async def test_the_account_is_unusable_afterwards(client: AsyncClient, auth: dict):
    await delete_me(client, auth)

    # The access token no longer works, the session can't be refreshed,
    # and the email can't log in.
    assert (await client.get(f"{API}/me", headers=bearer(auth))).status_code == 401
    refresh = await client.post(f"{API}/auth/refresh", json={"refreshToken": auth["refreshToken"]})
    assert refresh.status_code == 401
    login = await client.post(
        f"{API}/auth/login", json={"email": "ajjai@example.com", "password": PASSWORD}
    )
    assert login.status_code == 401


async def test_the_email_can_be_used_again(client: AsyncClient, auth: dict):
    await delete_me(client, auth)
    again = await register_user(client, email="ajjai@example.com")
    assert again["user"]["onboardingCompleted"] is False


async def test_requires_the_correct_password(client: AsyncClient, auth: dict):
    wrong = await delete_me(client, auth, password="wrong-password")
    # 422, not 401: a typo must not look like an expired session to the app.
    assert wrong.status_code == 422
    assert wrong.json()["detail"] == "Your current password is incorrect."
    assert (await client.get(f"{API}/me", headers=bearer(auth))).status_code == 200


async def test_requires_login(client: AsyncClient):
    response = await client.request("DELETE", f"{API}/me", json={"currentPassword": PASSWORD})
    assert response.status_code == 401
