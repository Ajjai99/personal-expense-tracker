"""Endpoints for categories, accounts, transactions and budgets (all require login)."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Query, status
from pydantic import AwareDatetime

from app.api.deps import CurrentUser, SessionDep
from app.schemas.finance import (
    AccountCreate,
    AccountRead,
    BudgetCreate,
    BudgetRead,
    BudgetUpdate,
    CategoryCreate,
    CategoryRead,
    TransactionCreate,
    TransactionPage,
    TransactionRead,
    TransactionType,
    TransactionUpdate,
)
from app.services import finance_service as service

router = APIRouter()

# --- Categories ----------------------------------------------------------------


@router.get("/categories", tags=["categories"])
async def list_categories(user: CurrentUser, session: SessionDep) -> list[CategoryRead]:
    rows = await service.list_categories(session, user.id)
    return [CategoryRead.model_validate(row) for row in rows]


@router.post("/categories", tags=["categories"], status_code=status.HTTP_201_CREATED)
async def create_category(
    body: CategoryCreate, user: CurrentUser, session: SessionDep
) -> CategoryRead:
    return CategoryRead.model_validate(await service.create_category(session, user.id, body))


# --- Accounts ------------------------------------------------------------------


@router.get("/accounts", tags=["accounts"])
async def list_accounts(user: CurrentUser, session: SessionDep) -> list[AccountRead]:
    rows = await service.list_accounts(session, user.id)
    return [AccountRead.model_validate(row) for row in rows]


@router.post("/accounts", tags=["accounts"], status_code=status.HTTP_201_CREATED)
async def create_account(
    body: AccountCreate, user: CurrentUser, session: SessionDep
) -> AccountRead:
    return AccountRead.model_validate(await service.create_account(session, user.id, body))


# --- Transactions --------------------------------------------------------------


@router.get("/transactions", tags=["transactions"])
async def list_transactions(
    user: CurrentUser,
    session: SessionDep,
    start: Annotated[AwareDatetime | None, Query(alias="from")] = None,
    end: Annotated[AwareDatetime | None, Query(alias="to")] = None,
    type_: Annotated[TransactionType | None, Query(alias="type")] = None,
    limit: Annotated[int, Query(ge=1, le=1000)] = 500,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TransactionPage:
    """Newest first. Use `nextOffset` from the response to fetch the next page."""
    return await service.list_transactions(
        session, user.id, start=start, end=end, type_=type_, limit=limit, offset=offset
    )


@router.post("/transactions", tags=["transactions"], status_code=status.HTTP_201_CREATED)
async def create_transaction(
    body: TransactionCreate, user: CurrentUser, session: SessionDep
) -> TransactionRead:
    return TransactionRead.model_validate(await service.create_transaction(session, user.id, body))


@router.get("/transactions/{transaction_id}", tags=["transactions"])
async def get_transaction(
    transaction_id: uuid.UUID, user: CurrentUser, session: SessionDep
) -> TransactionRead:
    return TransactionRead.model_validate(
        await service.get_transaction(session, user.id, transaction_id)
    )


@router.patch("/transactions/{transaction_id}", tags=["transactions"])
async def update_transaction(
    transaction_id: uuid.UUID, body: TransactionUpdate, user: CurrentUser, session: SessionDep
) -> TransactionRead:
    """Change some fields of a transaction; fields not sent stay as they are."""
    return TransactionRead.model_validate(
        await service.update_transaction(session, user.id, transaction_id, body)
    )


@router.delete(
    "/transactions/{transaction_id}", tags=["transactions"], status_code=status.HTTP_204_NO_CONTENT
)
async def delete_transaction(
    transaction_id: uuid.UUID, user: CurrentUser, session: SessionDep
) -> None:
    await service.delete_transaction(session, user.id, transaction_id)


# --- Budgets -------------------------------------------------------------------


@router.get("/budgets", tags=["budgets"])
async def list_budgets(user: CurrentUser, session: SessionDep) -> list[BudgetRead]:
    rows = await service.list_budgets(session, user.id)
    return [BudgetRead.model_validate(row) for row in rows]


@router.post("/budgets", tags=["budgets"], status_code=status.HTTP_201_CREATED)
async def create_budget(body: BudgetCreate, user: CurrentUser, session: SessionDep) -> BudgetRead:
    return BudgetRead.model_validate(await service.create_budget(session, user.id, body))


@router.put("/budgets/{budget_id}", tags=["budgets"])
async def update_budget(
    budget_id: uuid.UUID, body: BudgetUpdate, user: CurrentUser, session: SessionDep
) -> BudgetRead:
    return BudgetRead.model_validate(await service.update_budget(session, user.id, budget_id, body))


@router.delete("/budgets/{budget_id}", tags=["budgets"], status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(budget_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> None:
    await service.delete_budget(session, user.id, budget_id)
