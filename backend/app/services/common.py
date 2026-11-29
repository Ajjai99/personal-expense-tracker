"""Helpers shared by the services. Every lookup is scoped to the signed-in user."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError
from app.models import Account, Budget, Category


async def get_owned[T: (Category, Account, Budget)](
    session: AsyncSession, model: type[T], row_id: uuid.UUID | None, user_id: uuid.UUID
) -> T | None:
    """Loads a row only if it belongs to the user; otherwise returns None.

    Treating "someone else's" exactly like "doesn't exist" means users can't
    discover each other's ids.
    """
    if row_id is None:
        return None
    return await session.scalar(select(model).where(model.id == row_id, model.user_id == user_id))


async def next_position(
    session: AsyncSession, model: type[Category] | type[Account], user_id: uuid.UUID
) -> int:
    """New categories/accounts go after the existing ones."""
    highest = await session.scalar(select(func.max(model.position)).where(model.user_id == user_id))
    return 0 if highest is None else highest + 1


async def commit_unique(session: AsyncSession, conflict_message: str) -> None:
    """Commits, turning a unique-constraint violation into a friendly 409."""
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise ConflictError(conflict_message) from error


async def add_unique(session: AsyncSession, row: object, conflict_message: str) -> None:
    """Inserts a row; see `commit_unique`."""
    session.add(row)
    await commit_unique(session, conflict_message)


def plural(count: int, word: str) -> str:
    """plural(1, "transaction") → "1 transaction"; plural(3, …) → "3 transactions"."""
    return f"{count} {word}{'' if count == 1 else 's'}"
