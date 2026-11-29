"""Endpoints for the user's categories and accounts (all require login)."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, SessionDep
from app.schemas.finance import (
    AccountCreate,
    AccountRead,
    AccountUpdate,
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
)
from app.services import catalog_service as service

router = APIRouter()

# Where to move the transactions of an in-use category/account being deleted.
MoveTo = Annotated[
    uuid.UUID | None,
    Query(alias="moveTo", description="Required when transactions still use it."),
]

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


@router.patch("/categories/{category_id}", tags=["categories"])
async def update_category(
    category_id: uuid.UUID, body: CategoryUpdate, user: CurrentUser, session: SessionDep
) -> CategoryRead:
    """Change the name, icon or colour. The kind (expense/income) is fixed."""
    category = await service.update_category(session, user.id, category_id, body)
    return CategoryRead.model_validate(category)


@router.delete(
    "/categories/{category_id}", tags=["categories"], status_code=status.HTTP_204_NO_CONTENT
)
async def delete_category(
    category_id: uuid.UUID, user: CurrentUser, session: SessionDep, move_to: MoveTo = None
) -> None:
    """Delete a category. If transactions use it, pass `moveTo` (another category of
    the same kind) and they are moved there first. Its budget is deleted too."""
    await service.delete_category(session, user.id, category_id, move_to)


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


@router.patch("/accounts/{account_id}", tags=["accounts"])
async def update_account(
    account_id: uuid.UUID, body: AccountUpdate, user: CurrentUser, session: SessionDep
) -> AccountRead:
    """Rename an account or change its last 4 digits (`"mask": null` removes them)."""
    return AccountRead.model_validate(
        await service.update_account(session, user.id, account_id, body)
    )


@router.delete("/accounts/{account_id}", tags=["accounts"], status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: uuid.UUID, user: CurrentUser, session: SessionDep, move_to: MoveTo = None
) -> None:
    """Delete an account. If transactions use it, pass `moveTo` (another account)
    and they are moved there first. You must keep at least one account."""
    await service.delete_account(session, user.id, account_id, move_to)
