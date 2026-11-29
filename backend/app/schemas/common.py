"""Shared base for all request/response schemas."""

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    """JSON uses camelCase (matching the mobile app's TypeScript types);
    Python code uses snake_case. Both spellings are accepted on input.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        validate_by_name=True,
        validate_by_alias=True,
        from_attributes=True,  # build responses straight from ORM objects
        extra="forbid",  # reject unknown fields instead of silently ignoring typos
    )


def Trimmed(max_length: int, min_length: int = 1) -> StringConstraints:  # noqa: N802
    """Constraint for `Annotated[str, Trimmed(50)]`: strips surrounding
    whitespace, then checks the length (so "   " is rejected as empty)."""
    return StringConstraints(strip_whitespace=True, min_length=min_length, max_length=max_length)


# Upper bound for any single amount: ₹1,000 crore in paise. Guards against typos/overflow.
MAX_AMOUNT_PAISE = 10**12
