"""Editing and deleting categories and accounts, including moving their transactions."""

from httpx import AsyncClient

from tests.conftest import bearer, register_user

API = "/api/v1"


async def ids_by_name(client: AsyncClient, auth: dict) -> dict[str, str]:
    headers = bearer(auth)
    categories = (await client.get(f"{API}/categories", headers=headers)).json()
    accounts = (await client.get(f"{API}/accounts", headers=headers)).json()
    return {row["name"]: row["id"] for row in categories + accounts}


async def add_expense(client: AsyncClient, auth: dict, category_id: str, account_id: str) -> dict:
    response = await client.post(
        f"{API}/transactions",
        json={
            "type": "expense",
            "amount": 55000,
            "categoryId": category_id,
            "accountId": account_id,
            "merchant": "Movie",
            "date": "2026-11-28T19:00:00Z",
        },
        headers=bearer(auth),
    )
    assert response.status_code == 201, response.text
    return response.json()


async def get_transaction(client: AsyncClient, auth: dict, transaction_id: str) -> dict:
    return (await client.get(f"{API}/transactions/{transaction_id}", headers=bearer(auth))).json()


# --- Categories ----------------------------------------------------------------


async def test_edit_category_name_icon_and_colour(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    response = await client.patch(
        f"{API}/categories/{ids['Dining']}",
        json={"name": "  Eating Out ", "icon": "cafe-outline", "color": "#FF8800"},
        headers=bearer(auth),
    )
    assert response.status_code == 200
    assert response.json() | {"id": None} == {
        "id": None,
        "name": "Eating Out",
        "icon": "cafe-outline",
        "color": "#FF8800",
        "kind": "expense",
    }


async def test_category_kind_cannot_be_changed_and_names_cannot_be_blank(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    url = f"{API}/categories/{ids['Dining']}"

    kind_change = await client.patch(url, json={"kind": "income"}, headers=bearer(auth))
    assert kind_change.status_code == 422  # unknown field: kind is not editable

    blank = await client.patch(url, json={"name": None}, headers=bearer(auth))
    assert blank.status_code == 422
    assert blank.json()["detail"] == "name cannot be empty."


async def test_renaming_to_an_existing_name_is_a_conflict(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    response = await client.patch(
        f"{API}/categories/{ids['Dining']}", json={"name": "Groceries"}, headers=bearer(auth)
    )
    assert response.status_code == 409
    assert response.json()["detail"] == 'You already have an expense category named "Groceries".'


async def test_delete_unused_category(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    response = await client.delete(f"{API}/categories/{ids['Health']}", headers=bearer(auth))
    assert response.status_code == 204
    assert "Health" not in await ids_by_name(client, auth)


async def test_deleting_a_used_category_requires_a_target(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    await add_expense(client, auth, ids["Entertainment"], ids["Cash"])

    response = await client.delete(f"{API}/categories/{ids['Entertainment']}", headers=bearer(auth))
    assert response.status_code == 409
    assert response.json()["detail"] == (
        '"Entertainment" is used by 1 transaction. '
        "Choose another category to move them to before deleting it."
    )


async def test_delete_category_moves_its_transactions_and_drops_its_budget(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    headers = bearer(auth)
    movie = await add_expense(client, auth, ids["Entertainment"], ids["Cash"])
    await client.post(
        f"{API}/budgets",
        json={"categoryId": ids["Entertainment"], "limit": 300000},
        headers=headers,
    )

    response = await client.delete(
        f"{API}/categories/{ids['Entertainment']}",
        params={"moveTo": ids["Dining"]},
        headers=headers,
    )

    assert response.status_code == 204
    assert (await get_transaction(client, auth, movie["id"]))["categoryId"] == ids["Dining"]
    assert (await client.get(f"{API}/budgets", headers=headers)).json() == []


async def test_transactions_can_only_move_to_a_category_of_the_same_kind(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    await add_expense(client, auth, ids["Dining"], ids["Cash"])

    for target in (ids["Salary"], ids["Dining"]):  # wrong kind, and itself
        response = await client.delete(
            f"{API}/categories/{ids['Dining']}", params={"moveTo": target}, headers=bearer(auth)
        )
        assert response.status_code == 422, target


async def test_the_last_category_of_a_kind_cannot_be_deleted(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    headers = bearer(auth)
    assert (
        await client.delete(f"{API}/categories/{ids['Freelance']}", headers=headers)
    ).status_code == 204
    assert (
        await client.delete(f"{API}/categories/{ids['Other']}", headers=headers)
    ).status_code == 204

    last = await client.delete(f"{API}/categories/{ids['Salary']}", headers=headers)
    assert last.status_code == 409
    assert last.json()["detail"] == "You need at least one income category."


# --- Accounts ------------------------------------------------------------------


async def test_rename_account_and_set_or_clear_its_last_four_digits(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    url = f"{API}/accounts/{ids['Credit Card']}"

    renamed = await client.patch(
        url, json={"name": "HDFC Credit Card", "mask": "4021"}, headers=bearer(auth)
    )
    assert renamed.json() | {"id": None} == {"id": None, "name": "HDFC Credit Card", "mask": "4021"}

    cleared = await client.patch(url, json={"mask": None}, headers=bearer(auth))
    assert cleared.json()["mask"] is None
    assert cleared.json()["name"] == "HDFC Credit Card"  # untouched


async def test_delete_account_moves_expenses_and_both_sides_of_transfers(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    headers = bearer(auth)
    movie = await add_expense(client, auth, ids["Dining"], ids["Credit Card"])
    transfer = (
        await client.post(
            f"{API}/transactions",
            json={
                "type": "transfer",
                "amount": 100000,
                "accountId": ids["Bank Account"],
                "toAccountId": ids["Credit Card"],
                "merchant": "Card bill",
                "date": "2026-11-28T09:00:00Z",
            },
            headers=headers,
        )
    ).json()

    response = await client.delete(
        f"{API}/accounts/{ids['Credit Card']}", params={"moveTo": ids["Cash"]}, headers=headers
    )

    assert response.status_code == 204
    assert (await get_transaction(client, auth, movie["id"]))["accountId"] == ids["Cash"]
    assert (await get_transaction(client, auth, transfer["id"]))["toAccountId"] == ids["Cash"]


async def test_cannot_merge_two_accounts_that_have_transfers_between_them(
    client: AsyncClient, auth: dict
):
    ids = await ids_by_name(client, auth)
    headers = bearer(auth)
    await client.post(
        f"{API}/transactions",
        json={
            "type": "transfer",
            "amount": 100000,
            "accountId": ids["Bank Account"],
            "toAccountId": ids["Cash"],
            "merchant": "ATM",
            "date": "2026-11-28T09:00:00Z",
        },
        headers=headers,
    )

    response = await client.delete(
        f"{API}/accounts/{ids['Cash']}", params={"moveTo": ids["Bank Account"]}, headers=headers
    )
    assert response.status_code == 409
    assert response.json()["detail"].startswith('1 transfer between "Cash" and "Bank Account"')


async def test_the_last_account_cannot_be_deleted(client: AsyncClient, auth: dict):
    ids = await ids_by_name(client, auth)
    headers = bearer(auth)
    await client.delete(f"{API}/accounts/{ids['Credit Card']}", headers=headers)
    await client.delete(f"{API}/accounts/{ids['Cash']}", headers=headers)

    last = await client.delete(f"{API}/accounts/{ids['Bank Account']}", headers=headers)
    assert last.status_code == 409
    assert last.json()["detail"] == "You need at least one account."


async def test_cannot_edit_delete_or_move_into_another_users_rows(client: AsyncClient, auth: dict):
    alice = auth
    alice_ids = await ids_by_name(client, alice)
    bob = await register_user(client, email="bob@example.com", name="Bob")
    bob_ids = await ids_by_name(client, bob)
    await add_expense(client, bob, bob_ids["Dining"], bob_ids["Cash"])

    assert (
        await client.patch(
            f"{API}/accounts/{alice_ids['Cash']}", json={"name": "Mine"}, headers=bearer(bob)
        )
    ).status_code == 404
    assert (
        await client.delete(f"{API}/categories/{alice_ids['Dining']}", headers=bearer(bob))
    ).status_code == 404
    # Bob can't move his transactions into Alice's category.
    move = await client.delete(
        f"{API}/categories/{bob_ids['Dining']}",
        params={"moveTo": alice_ids["Groceries"]},
        headers=bearer(bob),
    )
    assert move.status_code == 422
