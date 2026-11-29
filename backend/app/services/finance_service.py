"""Transactions and budgets (categories and accounts live in catalog_service.py).

Every function takes the signed-in `user_id` and filters by it. Ids that
belong to another user are treated exactly like ids that don't exist, so
users can't discover each other's data.
"""

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError, ValidationFailedError
from app.models import Account, Budget, Category, Transaction
from app.schemas.finance import (
    BudgetCreate,
    BudgetUpdate,
    TransactionCreate,
    TransactionPage,
    TransactionRead,
    TransactionType,
    TransactionUpdate,
)
from app.services.common import add_unique, get_owned

# --- Transactions --------------------------------------------------------------


async def list_transactions(
    session: AsyncSession,
    user_id: uuid.UUID,
    *,
    start: datetime | None,
    end: datetime | None,
    type_: TransactionType | None,
    limit: int,
    offset: int,
) -> TransactionPage:
    """Newest first. `start`/`end` are inclusive bounds on the transaction date."""
    query = select(Transaction).where(Transaction.user_id == user_id)
    if start is not None:
        query = query.where(Transaction.occurred_at >= start)
    if end is not None:
        query = query.where(Transaction.occurred_at <= end)
    if type_ is not None:
        query = query.where(Transaction.type == type_)

    # Fetch one extra row to know whether another page exists (cheaper than COUNT(*)).
    rows = list(
        await session.scalars(
            query.order_by(Transaction.occurred_at.desc(), Transaction.id.desc())
            .limit(limit + 1)
            .offset(offset)
        )
    )
    has_more = len(rows) > limit
    return TransactionPage(
        items=[TransactionRead.model_validate(row) for row in rows[:limit]],
        next_offset=offset + limit if has_more else None,
    )


async def get_transaction(
    session: AsyncSession, user_id: uuid.UUID, transaction_id: uuid.UUID
) -> Transaction:
    transaction = await session.scalar(
        select(Transaction).where(Transaction.id == transaction_id, Transaction.user_id == user_id)
    )
    if transaction is None:
        raise NotFoundError("Transaction not found.")
    return transaction


async def create_transaction(
    session: AsyncSession, user_id: uuid.UUID, data: TransactionCreate
) -> Transaction:
    await _check_references(session, user_id, data)
    transaction = Transaction(user_id=user_id, **data.model_dump())
    session.add(transaction)
    await session.commit()
    return transaction


async def update_transaction(
    session: AsyncSession,
    user_id: uuid.UUID,
    transaction_id: uuid.UUID,
    changes: TransactionUpdate,
) -> Transaction:
    """Applies only the fields that were sent, then re-checks the full result
    (e.g. changing an expense into a transfer must also clear its category)."""
    transaction = await get_transaction(session, user_id, transaction_id)

    merged = TransactionRead.model_validate(transaction).model_dump(exclude={"id"})
    merged.update(changes.model_dump(exclude_unset=True))
    try:
        validated = TransactionCreate.model_validate(merged)
    except ValueError as error:
        raise ValidationFailedError(_first_error_message(error)) from error

    await _check_references(session, user_id, validated)
    for field, value in validated.model_dump().items():
        setattr(transaction, field, value)
    await session.commit()
    return transaction


async def delete_transaction(
    session: AsyncSession, user_id: uuid.UUID, transaction_id: uuid.UUID
) -> None:
    transaction = await get_transaction(session, user_id, transaction_id)
    await session.delete(transaction)
    await session.commit()


# --- Budgets -------------------------------------------------------------------


async def list_budgets(session: AsyncSession, user_id: uuid.UUID) -> list[Budget]:
    result = await session.scalars(
        select(Budget).where(Budget.user_id == user_id).order_by(Budget.created_at)
    )
    return list(result)


async def create_budget(session: AsyncSession, user_id: uuid.UUID, data: BudgetCreate) -> Budget:
    category = await get_owned(session, Category, data.category_id, user_id)
    if category is None or category.kind != "expense":
        raise ValidationFailedError("Budgets can only be set on your expense categories.")

    budget = Budget(user_id=user_id, **data.model_dump())
    await add_unique(session, budget, f'"{category.name}" already has a budget.')
    return budget


async def update_budget(
    session: AsyncSession, user_id: uuid.UUID, budget_id: uuid.UUID, data: BudgetUpdate
) -> Budget:
    budget = await _get_budget(session, user_id, budget_id)
    budget.limit_amount = data.limit_amount
    await session.commit()
    return budget


async def delete_budget(session: AsyncSession, user_id: uuid.UUID, budget_id: uuid.UUID) -> None:
    budget = await _get_budget(session, user_id, budget_id)
    await session.delete(budget)
    await session.commit()


# --- Helpers -------------------------------------------------------------------


async def _get_budget(session: AsyncSession, user_id: uuid.UUID, budget_id: uuid.UUID) -> Budget:
    budget = await get_owned(session, Budget, budget_id, user_id)
    if budget is None:
        raise NotFoundError("Budget not found.")
    return budget


async def _check_references(
    session: AsyncSession, user_id: uuid.UUID, data: TransactionCreate
) -> None:
    """Ensures the category and accounts exist, belong to the user and fit the type."""
    if await get_owned(session, Account, data.account_id, user_id) is None:
        raise ValidationFailedError("Account not found.")

    if data.type == "transfer":
        if await get_owned(session, Account, data.to_account_id, user_id) is None:
            raise ValidationFailedError("Destination account not found.")
        return

    category = await get_owned(session, Category, data.category_id, user_id)
    if category is None:
        raise ValidationFailedError("Category not found.")
    if category.kind != data.type:
        raise ValidationFailedError(
            f'"{category.name}" is an {category.kind} category and can\'t be used for {data.type}.'
        )


def _first_error_message(error: ValueError) -> str:
    """Pydantic errors list every problem; the app only needs the first one."""
    errors = getattr(error, "errors", None)
    if callable(errors) and errors():
        return str(errors()[0]["msg"]).removeprefix("Value error, ")
    return str(error)
