"""Categories and accounts: list, create, edit and delete.

Deleting one that transactions still use requires `move_to`: those
transactions are re-assigned to that category/account first, so no history
is lost and totals stay correct.
"""

import uuid

from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, NotFoundError, ValidationFailedError
from app.models import Account, Category, Transaction
from app.schemas.finance import AccountCreate, AccountUpdate, CategoryCreate, CategoryUpdate
from app.services.common import add_unique, commit_unique, get_owned, next_position, plural

# --- Categories ----------------------------------------------------------------


async def list_categories(session: AsyncSession, user_id: uuid.UUID) -> list[Category]:
    result = await session.scalars(
        select(Category)
        .where(Category.user_id == user_id)
        .order_by(Category.position, Category.name)
    )
    return list(result)


async def create_category(
    session: AsyncSession, user_id: uuid.UUID, data: CategoryCreate
) -> Category:
    position = await next_position(session, Category, user_id)
    category = Category(user_id=user_id, position=position, **data.model_dump())
    await add_unique(session, category, _category_taken(data.kind, data.name))
    return category


async def update_category(
    session: AsyncSession, user_id: uuid.UUID, category_id: uuid.UUID, changes: CategoryUpdate
) -> Category:
    """Renames / re-styles a category. Its kind (expense/income) can't change,
    because existing transactions depend on it."""
    category = await _get_category(session, user_id, category_id)
    for field, value in changes.model_dump(exclude_unset=True).items():
        setattr(category, field, value)
    await commit_unique(session, _category_taken(category.kind, category.name))
    return category


async def delete_category(
    session: AsyncSession, user_id: uuid.UUID, category_id: uuid.UUID, move_to: uuid.UUID | None
) -> None:
    category = await _get_category(session, user_id, category_id)

    remaining = await session.scalar(
        select(func.count())
        .select_from(Category)
        .where(Category.user_id == user_id, Category.kind == category.kind)
    )
    if remaining == 1:
        raise ConflictError(f"You need at least one {category.kind} category.")

    used_by = await session.scalar(
        select(func.count()).select_from(Transaction).where(Transaction.category_id == category.id)
    )
    if used_by:
        target = await _move_target(
            session, user_id, Category, category.id, move_to, used_by, category.name, "category"
        )
        if target.kind != category.kind:
            raise ValidationFailedError(
                f"Choose another {category.kind} category to move the transactions to."
            )
        await session.execute(
            update(Transaction)
            .where(Transaction.category_id == category.id)
            .values(category_id=target.id)
        )

    # The category's budget (if any) is removed by the database (ON DELETE CASCADE).
    await session.delete(category)
    await session.commit()


# --- Accounts ------------------------------------------------------------------


async def list_accounts(session: AsyncSession, user_id: uuid.UUID) -> list[Account]:
    result = await session.scalars(
        select(Account).where(Account.user_id == user_id).order_by(Account.position, Account.name)
    )
    return list(result)


async def create_account(session: AsyncSession, user_id: uuid.UUID, data: AccountCreate) -> Account:
    position = await next_position(session, Account, user_id)
    account = Account(user_id=user_id, position=position, **data.model_dump())
    await add_unique(session, account, _account_taken(data.name))
    return account


async def update_account(
    session: AsyncSession, user_id: uuid.UUID, account_id: uuid.UUID, changes: AccountUpdate
) -> Account:
    """Renames an account or changes/clears its last 4 digits (send `mask: null` to clear)."""
    account = await _get_account(session, user_id, account_id)
    for field, value in changes.model_dump(exclude_unset=True).items():
        setattr(account, field, value)
    await commit_unique(session, _account_taken(account.name))
    return account


async def delete_account(
    session: AsyncSession, user_id: uuid.UUID, account_id: uuid.UUID, move_to: uuid.UUID | None
) -> None:
    account = await _get_account(session, user_id, account_id)

    remaining = await session.scalar(
        select(func.count()).select_from(Account).where(Account.user_id == user_id)
    )
    if remaining == 1:
        raise ConflictError("You need at least one account.")

    uses_account = or_(
        Transaction.account_id == account.id, Transaction.to_account_id == account.id
    )
    used_by = await session.scalar(
        select(func.count()).select_from(Transaction).where(uses_account)
    )
    if used_by:
        target = await _move_target(
            session, user_id, Account, account.id, move_to, used_by, account.name, "account"
        )
        await _ensure_no_transfers_between(session, account, target)
        await session.execute(
            update(Transaction)
            .where(Transaction.account_id == account.id)
            .values(account_id=target.id)
        )
        await session.execute(
            update(Transaction)
            .where(Transaction.to_account_id == account.id)
            .values(to_account_id=target.id)
        )

    await session.delete(account)
    await session.commit()


# --- Helpers -------------------------------------------------------------------


async def _get_category(
    session: AsyncSession, user_id: uuid.UUID, category_id: uuid.UUID
) -> Category:
    category = await get_owned(session, Category, category_id, user_id)
    if category is None:
        raise NotFoundError("Category not found.")
    return category


async def _get_account(session: AsyncSession, user_id: uuid.UUID, account_id: uuid.UUID) -> Account:
    account = await get_owned(session, Account, account_id, user_id)
    if account is None:
        raise NotFoundError("Account not found.")
    return account


async def _move_target[T: (Category, Account)](
    session: AsyncSession,
    user_id: uuid.UUID,
    model: type[T],
    deleting_id: uuid.UUID,
    move_to: uuid.UUID | None,
    used_by: int,
    name: str,
    noun: str,
) -> T:
    """Resolves where an in-use category/account's transactions should go."""
    if move_to is None:
        raise ConflictError(
            f'"{name}" is used by {plural(used_by, "transaction")}. '
            f"Choose another {noun} to move them to before deleting it."
        )
    target = await get_owned(session, model, move_to, user_id)
    if target is None or target.id == deleting_id:
        raise ValidationFailedError(f"Choose another {noun} to move the transactions to.")
    return target


async def _ensure_no_transfers_between(
    session: AsyncSession, account: Account, target: Account
) -> None:
    """Merging two accounts would turn transfers between them into
    "from X to X", which isn't a real transfer, so that is refused."""
    between = await session.scalar(
        select(func.count())
        .select_from(Transaction)
        .where(
            or_(
                (Transaction.account_id == account.id) & (Transaction.to_account_id == target.id),
                (Transaction.account_id == target.id) & (Transaction.to_account_id == account.id),
            )
        )
    )
    if between:
        raise ConflictError(
            f'{plural(between, "transfer")} between "{account.name}" and "{target.name}" '
            "can't be merged into one account. Delete those transfers first, "
            "or choose a different account."
        )


def _category_taken(kind: str, name: str) -> str:
    return f'You already have an {kind} category named "{name}".'


def _account_taken(name: str) -> str:
    return f'You already have an account named "{name}".'
