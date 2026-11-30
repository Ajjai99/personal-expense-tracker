"""Editing the profile (name/email) and changing the password while signed in."""

from httpx import AsyncClient

from tests.conftest import PASSWORD, bearer, register_user

API = "/api/v1"
NEW_PASSWORD = "a-brand-new-password"


async def update_me(client: AsyncClient, auth: dict, body: dict):
    return await client.patch(f"{API}/me", json=body, headers=bearer(auth))


async def change_password(client: AsyncClient, auth: dict, current: str, new: str):
    return await client.post(
        f"{API}/me/password",
        json={"currentPassword": current, "newPassword": new},
        headers=bearer(auth),
    )


async def login(client: AsyncClient, email: str, password: str):
    return await client.post(f"{API}/auth/login", json={"email": email, "password": password})


# --- Profile -------------------------------------------------------------------


async def test_rename_without_a_password(client: AsyncClient, auth: dict):
    response = await update_me(client, auth, {"name": "  Ajjai PR  "})
    assert response.status_code == 200
    assert response.json()["name"] == "Ajjai PR"
    assert (await client.get(f"{API}/me", headers=bearer(auth))).json()["name"] == "Ajjai PR"


async def test_changing_email_needs_the_current_password(client: AsyncClient, auth: dict):
    missing = await update_me(client, auth, {"email": "new@example.com"})
    assert missing.status_code == 422
    assert missing.json()["detail"] == "Enter your current password to change your email."

    # A wrong password is 422 (not 401), so the app doesn't treat it as an expired session.
    wrong = await update_me(
        client, auth, {"email": "new@example.com", "currentPassword": "wrong-password"}
    )
    assert wrong.status_code == 422
    assert wrong.json()["detail"] == "Your current password is incorrect."

    ok = await update_me(client, auth, {"email": "  NEW@Example.com ", "currentPassword": PASSWORD})
    assert ok.status_code == 200
    assert ok.json()["email"] == "new@example.com"

    # The new email works for login; the old one no longer does.
    assert (await login(client, "new@example.com", PASSWORD)).status_code == 200
    assert (await login(client, "ajjai@example.com", PASSWORD)).status_code == 401


async def test_keeping_the_same_email_needs_no_password(client: AsyncClient, auth: dict):
    response = await update_me(client, auth, {"email": "ajjai@example.com", "name": "A"})
    assert response.status_code == 200


async def test_email_already_used_by_someone_else(client: AsyncClient, auth: dict):
    await register_user(client, email="bob@example.com", name="Bob")
    response = await update_me(
        client, auth, {"email": "bob@example.com", "currentPassword": PASSWORD}
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "An account with this email already exists."


async def test_profile_fields_are_validated(client: AsyncClient, auth: dict):
    for body in ({"name": "   "}, {"name": None}, {"email": "not-an-email"}, {"email": None}):
        assert (await update_me(client, auth, body)).status_code == 422, body


# --- Password ------------------------------------------------------------------


async def test_change_password_and_log_in_with_it(client: AsyncClient, auth: dict):
    response = await change_password(client, auth, PASSWORD, NEW_PASSWORD)
    assert response.status_code == 200
    tokens = response.json()
    assert tokens["accessToken"] and tokens["refreshToken"]

    assert (await login(client, "ajjai@example.com", PASSWORD)).status_code == 401
    assert (await login(client, "ajjai@example.com", NEW_PASSWORD)).status_code == 200


async def test_change_password_signs_out_other_devices_but_not_this_one(
    client: AsyncClient, auth: dict
):
    other_device = (await login(client, "ajjai@example.com", PASSWORD)).json()

    tokens = (await change_password(client, auth, PASSWORD, NEW_PASSWORD)).json()

    refresh = f"{API}/auth/refresh"
    assert (
        await client.post(refresh, json={"refreshToken": other_device["refreshToken"]})
    ).status_code == 401
    assert (
        await client.post(refresh, json={"refreshToken": auth["refreshToken"]})
    ).status_code == 401
    assert (
        await client.post(refresh, json={"refreshToken": tokens["refreshToken"]})
    ).status_code == 200


async def test_change_password_rules(client: AsyncClient, auth: dict):
    wrong = await change_password(client, auth, "wrong-password", NEW_PASSWORD)
    assert wrong.status_code == 422
    assert wrong.json()["detail"] == "Your current password is incorrect."

    short = await change_password(client, auth, PASSWORD, "short")
    assert short.status_code == 422

    same = await change_password(client, auth, PASSWORD, PASSWORD)
    assert same.status_code == 422
    assert same.json()["detail"] == "Your new password must be different from the current one."


async def test_profile_endpoints_require_login(client: AsyncClient):
    assert (await client.patch(f"{API}/me", json={"name": "X"})).status_code == 401
    assert (
        await client.post(
            f"{API}/me/password", json={"currentPassword": "a", "newPassword": "bbbbbbbb"}
        )
    ).status_code == 401


# --- Welcome setup (income, payday, onboarding flag) ---------------------------


async def test_new_users_start_with_onboarding_pending(client: AsyncClient, auth: dict):
    assert auth["user"]["onboardingCompleted"] is False
    assert auth["user"]["monthlyIncome"] is None
    assert auth["user"]["payday"] is None


async def test_save_income_payday_and_finish_onboarding(client: AsyncClient, auth: dict):
    response = await update_me(
        client, auth, {"monthlyIncome": 5_000_000, "payday": 1, "onboardingCompleted": True}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["monthlyIncome"] == 5_000_000
    assert body["payday"] == 1
    assert body["onboardingCompleted"] is True

    # It sticks: logging in again (e.g. a new phone) doesn't show the setup again.
    again = await login(client, "ajjai@example.com", PASSWORD)
    assert again.json()["user"]["onboardingCompleted"] is True


async def test_skipping_marks_onboarding_done_without_income(client: AsyncClient, auth: dict):
    body = (await update_me(client, auth, {"onboardingCompleted": True})).json()
    assert body["onboardingCompleted"] is True
    assert body["monthlyIncome"] is None


async def test_income_can_be_cleared_and_untouched_fields_stay(client: AsyncClient, auth: dict):
    await update_me(client, auth, {"monthlyIncome": 5_000_000, "payday": 25})

    renamed = (await update_me(client, auth, {"name": "A"})).json()
    assert (renamed["monthlyIncome"], renamed["payday"]) == (5_000_000, 25)

    cleared = (await update_me(client, auth, {"monthlyIncome": None, "payday": None})).json()
    assert (cleared["monthlyIncome"], cleared["payday"]) == (None, None)


async def test_income_and_payday_are_validated(client: AsyncClient, auth: dict):
    for body in (
        {"monthlyIncome": 0},
        {"monthlyIncome": -5},
        {"payday": 0},
        {"payday": 32},
        {"onboardingCompleted": False},
    ):
        assert (await update_me(client, auth, body)).status_code == 422, body
