"""Domain errors raised by services and turned into HTTP responses in main.py.

Services raise these instead of HTTPException, so they stay independent of
FastAPI and their messages are written for end users (the app shows them).
"""

from http import HTTPStatus


class AppError(Exception):
    status_code: int = HTTPStatus.BAD_REQUEST

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(AppError):
    status_code = HTTPStatus.NOT_FOUND


class ConflictError(AppError):
    status_code = HTTPStatus.CONFLICT


class ValidationFailedError(AppError):
    """Input is well-formed but breaks a business rule (e.g. someone else's category)."""

    status_code = HTTPStatus.UNPROCESSABLE_ENTITY


class AuthenticationError(AppError):
    status_code = HTTPStatus.UNAUTHORIZED
