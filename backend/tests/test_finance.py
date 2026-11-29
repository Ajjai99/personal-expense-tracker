"""Categories, accounts, transactions and budgets, including per-user isolation."""

from httpx import AsyncClient

from tests.conftest import bearer, register_user

API = "/api/v1"


async def lookup(client: AsyncClient, auth: dict) -> dict[str, str]:
    """Name → id for the user's starter categories and accounts."""
    headers = bearer(auth)
    categories = (await client.get(f"{API}/categories", headers=headers)).json()
    accounts = (await client.get(f"{API}/accounts", headers=headers)).json()
    return {row["name"]: row["id"] for row in categories + accounts}


def expense(ids: dict[str, str], **overrides) -> dict:
    return {
        "type": "expense",
        "amount": 45000,
        "categoryId": ids["Dining"],
        "accountId": ids["Bank Account"],
        "merchant": "Starbucks Coffee",
        "date": "2026-11-29T10:24:00+05:30",
        **overrides,
    }


# --- Transactions: create / read ---------------------------------------------


async def test_create_and_read_a_transaction_in_camel_case(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    response = await client.post(
        f"{API}/transactions", json=expense(ids, note="  Team coffee  "), headers=bearer(auth)
    )

    assert response.status_code == 201, response.text
    created = response.json()
    assert created == {
        "id": created["id"],
        "type": "expense",
        "amount": 45000,
        "categoryId": ids["Dining"],
        "accountId": ids["Bank Account"],
        "toAccountId": None,
        "merchant": "Starbucks Coffee",
        "note": "Team coffee",
        "date": "2026-11-29T04:54:00Z",  # stored and returned in UTC
        "isRecurring": False,
    }

    fetched = await client.get(f"{API}/transactions/{created['id']}", headers=bearer(auth))
    assert fetched.json() == created


async def test_transfer_between_two_accounts(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    transfer = {
        "type": "transfer",
        "amount": 3_000_000,
        "accountId": ids["Bank Account"],
        "toAccountId": ids["Credit Card"],
        "merchant": "Transfer to Savings",
        "date": "2026-11-02T09:00:00Z",
    }
    response = await client.post(f"{API}/transactions", json=transfer, headers=bearer(auth))
    assert response.status_code == 201
    assert response.json()["categoryId"] is None


async def test_transaction_rules_are_enforced(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    cases = [
        (expense(ids, amount=0), "amount"),
        (expense(ids, amount=12.5), "amount"),  # paise must be whole numbers
        (expense(ids, categoryId=None), "A category is required for expense transactions."),
        (
            expense(ids, toAccountId=ids["Credit Card"]),
            "Only transfers can have a destination account.",
        ),
        (expense(ids, date="2026-11-29T10:24:00"), "date"),  # timezone required
        (expense(ids, merchant="   "), "merchant"),
        (
            {
                **expense(ids),
                "type": "transfer",
                "categoryId": None,
                "toAccountId": ids["Bank Account"],
            },
            "Transfers need two different accounts.",
        ),
    ]
    for payload, expected in cases:
        response = await client.post(f"{API}/transactions", json=payload, headers=bearer(auth))
        assert response.status_code == 422, payload
        assert expected in response.json()["detail"], response.json()


async def test_category_must_match_the_transaction_type(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    response = await client.post(
        f"{API}/transactions", json=expense(ids, categoryId=ids["Salary"]), headers=bearer(auth)
    )
    assert response.status_code == 422
    assert response.json()["detail"] == (
        '"Salary" is an income category and can\'t be used for expense.'
    )


# --- Transactions: list / update / delete ------------------------------------


async def test_list_is_newest_first_with_filters_and_paging(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    headers = bearer(auth)
    for day in (1, 2, 3):
        await client.post(
            f"{API}/transactions",
            json=expense(ids, merchant=f"Day {day}", date=f"2026-11-0{day}T12:00:00Z"),
            headers=headers,
        )
    await client.post(
        f"{API}/transactions",
        json=expense(
            ids,
            type="income",
            categoryId=ids["Salary"],
            merchant="Salary",
            date="2026-11-01T09:00:00Z",
        ),
        headers=headers,
    )

    everything = (await client.get(f"{API}/transactions", headers=headers)).json()
    assert [t["merchant"] for t in everything["items"]] == ["Day 3", "Day 2", "Day 1", "Salary"]
    assert everything["nextOffset"] is None

    page = (await client.get(f"{API}/transactions?limit=2", headers=headers)).json()
    assert [t["merchant"] for t in page["items"]] == ["Day 3", "Day 2"]
    assert page["nextOffset"] == 2

    income = (await client.get(f"{API}/transactions?type=income", headers=headers)).json()
    assert [t["merchant"] for t in income["items"]] == ["Salary"]

    window = (
        await client.get(
            f"{API}/transactions",
            params={"from": "2026-11-02T00:00:00Z", "to": "2026-11-02T23:59:59Z"},
            headers=headers,
        )
    ).json()
    assert [t["merchant"] for t in window["items"]] == ["Day 2"]


async def test_partial_update_is_revalidated(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    headers = bearer(auth)
    created = (await client.post(f"{API}/transactions", json=expense(ids), headers=headers)).json()
    url = f"{API}/transactions/{created['id']}"

    updated = await client.patch(url, json={"amount": 50000, "note": "Edited"}, headers=headers)
    assert updated.status_code == 200
    assert updated.json()["amount"] == 50000
    assert updated.json()["merchant"] == "Starbucks Coffee"  # untouched

    # Turning it into a transfer without clearing the category is rejected...
    bad = await client.patch(
        url, json={"type": "transfer", "toAccountId": ids["Credit Card"]}, headers=headers
    )
    assert bad.status_code == 422
    assert bad.json()["detail"] == "Transfers cannot have a category."

    # ...but works when the request is consistent.
    good = await client.patch(
        url,
        json={"type": "transfer", "toAccountId": ids["Credit Card"], "categoryId": None},
        headers=headers,
    )
    assert good.status_code == 200
    assert good.json()["type"] == "transfer"


async def test_delete_transaction(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    headers = bearer(auth)
    created = (await client.post(f"{API}/transactions", json=expense(ids), headers=headers)).json()
    url = f"{API}/transactions/{created['id']}"

    assert (await client.delete(url, headers=headers)).status_code == 204
    assert (await client.get(url, headers=headers)).status_code == 404


# --- Categories / accounts ---------------------------------------------------


async def test_create_category_and_account_with_duplicate_protection(
    client: AsyncClient, auth: dict
):
    headers = bearer(auth)
    category = {"name": "Pets", "icon": "paw-outline", "color": "#FF8800", "kind": "expense"}
    assert (
        await client.post(f"{API}/categories", json=category, headers=headers)
    ).status_code == 201
    duplicate = await client.post(f"{API}/categories", json=category, headers=headers)
    assert duplicate.status_code == 409

    account = {"name": "Travel Card", "mask": "4021"}
    created = await client.post(f"{API}/accounts", json=account, headers=headers)
    assert created.status_code == 201
    assert created.json()["mask"] == "4021"

    bad_mask = await client.post(
        f"{API}/accounts", json={"name": "X", "mask": "12"}, headers=headers
    )
    assert bad_mask.status_code == 422


# --- Budgets -----------------------------------------------------------------


async def test_budget_lifecycle(client: AsyncClient, auth: dict):
    ids = await lookup(client, auth)
    headers = bearer(auth)

    created = await client.post(
        f"{API}/budgets", json={"categoryId": ids["Dining"], "limit": 2_000_000}, headers=headers
    )
    assert created.status_code == 201
    budget = created.json()
    assert budget["limit"] == 2_000_000

    duplicate = await client.post(
        f"{API}/budgets", json={"categoryId": ids["Dining"], "limit": 100}, headers=headers
    )
    assert duplicate.status_code == 409

    income_budget = await client.post(
        f"{API}/budgets", json={"categoryId": ids["Salary"], "limit": 100}, headers=headers
    )
    assert income_budget.status_code == 422

    updated = await client.put(
        f"{API}/budgets/{budget['id']}", json={"limit": 2_500_000}, headers=headers
    )
    assert updated.json()["limit"] == 2_500_000

    assert (
        await client.delete(f"{API}/budgets/{budget['id']}", headers=headers)
    ).status_code == 204
    assert (await client.get(f"{API}/budgets", headers=headers)).json() == []


# --- Isolation between users -------------------------------------------------


async def test_users_cannot_see_or_touch_each_others_data(client: AsyncClient, auth: dict):
    alice, alice_ids = auth, await lookup(client, auth)
    bob = await register_user(client, email="bob@example.com", name="Bob")
    bob_ids = await lookup(client, bob)

    alice_tx = (
        await client.post(f"{API}/transactions", json=expense(alice_ids), headers=bearer(alice))
    ).json()
    url = f"{API}/transactions/{alice_tx['id']}"

    # Bob can't list, read, edit or delete Alice's transaction...
    assert (await client.get(f"{API}/transactions", headers=bearer(bob))).json()["items"] == []
    assert (await client.get(url, headers=bearer(bob))).status_code == 404
    assert (await client.patch(url, json={"amount": 1}, headers=bearer(bob))).status_code == 404
    assert (await client.delete(url, headers=bearer(bob))).status_code == 404

    # ...or use her category/account in his own transactions or budgets.
    with_alice_category = expense(bob_ids, categoryId=alice_ids["Dining"])
    response = await client.post(
        f"{API}/transactions", json=with_alice_category, headers=bearer(bob)
    )
    assert response.status_code == 422
    assert response.json()["detail"] == "Category not found."

    with_alice_account = expense(bob_ids, accountId=alice_ids["Bank Account"])
    response = await client.post(
        f"{API}/transactions", json=with_alice_account, headers=bearer(bob)
    )
    assert response.json()["detail"] == "Account not found."

    budget = await client.post(
        f"{API}/budgets",
        json={"categoryId": alice_ids["Dining"], "limit": 100},
        headers=bearer(bob),
    )
    assert budget.status_code == 422

    # Alice's data is untouched.
    assert (await client.get(url, headers=bearer(alice))).json()["amount"] == 45000


async def test_finance_endpoints_require_login(client: AsyncClient):
    for path in ("/categories", "/accounts", "/transactions", "/budgets"):
        assert (await client.get(f"{API}{path}")).status_code == 401
