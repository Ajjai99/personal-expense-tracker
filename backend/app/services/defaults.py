"""Starter categories and accounts created for every new user.

Names, icons (Ionicons) and colours match the mobile app's theme so a fresh
account looks the same as the design.
"""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Account, Category

DEFAULT_CATEGORIES: list[dict[str, str]] = [
    {"name": "Dining", "icon": "restaurant-outline", "color": "#A855F7"},
    {"name": "Groceries", "icon": "cart-outline", "color": "#24C9A0"},
    {"name": "Transport", "icon": "bus-outline", "color": "#818CF8"},
    {"name": "Shopping", "icon": "bag-handle-outline", "color": "#4295F5"},
    {"name": "Health", "icon": "heart-outline", "color": "#FB7185"},
    {"name": "Housing", "icon": "home-outline", "color": "#F5A623"},
    {"name": "Entertainment", "icon": "film-outline", "color": "#FACC15"},
    {"name": "Other", "icon": "ellipsis-horizontal-circle-outline", "color": "#94A3B8"},
]

DEFAULT_ACCOUNT_NAMES = ["Bank Account", "Credit Card", "Cash"]


def add_default_data(session: AsyncSession, user_id: uuid.UUID) -> None:
    """Stages the starter rows; the caller commits them with the new user."""
    session.add_all(
        Category(user_id=user_id, position=index, **category)
        for index, category in enumerate(DEFAULT_CATEGORIES)
    )
    session.add_all(
        Account(user_id=user_id, name=name, position=index)
        for index, name in enumerate(DEFAULT_ACCOUNT_NAMES)
    )
