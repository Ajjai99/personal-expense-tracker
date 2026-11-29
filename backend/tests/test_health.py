from httpx import AsyncClient


async def test_liveness(client: AsyncClient):
    response = await client.get("/health")
    assert response.json() == {"status": "ok"}


async def test_readiness_checks_the_database(client: AsyncClient):
    response = await client.get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


async def test_swagger_docs_are_served(client: AsyncClient):
    assert (await client.get("/docs")).status_code == 200
    schema = (await client.get("/openapi.json")).json()
    assert "/api/v1/auth/login" in schema["paths"]
