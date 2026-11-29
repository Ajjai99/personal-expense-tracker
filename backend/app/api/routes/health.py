"""Health probes for Docker and Azure Container Apps."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import text

from app.api.deps import SessionDep

router = APIRouter(tags=["health"])


@router.get("/health")
async def liveness() -> dict[str, str]:
    """Is the process up? Deliberately doesn't touch the database, so a DB
    outage doesn't make the platform restart healthy containers."""
    return {"status": "ok"}


@router.get("/health/ready")
async def readiness(session: SessionDep) -> dict[str, str]:
    """Can we serve traffic? Checks that the database answers."""
    try:
        await session.execute(text("SELECT 1"))
    except Exception as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database unavailable.") from error
    return {"status": "ready"}
