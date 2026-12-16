import asyncio

import httpx

from app.main import app


async def _get(path: str, params: dict) -> httpx.Response:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        return await client.get(path, params=params)


def test_menu_search_against_seed_data():
    """Needs the seeded database: run `uv run python -m scripts.seed_menu` first."""
    response = asyncio.run(_get("/api/menu", {"q": "pizza"}))
    assert response.status_code == 200
    names = [i["name"] for s in response.json()["sections"] for i in s["items"]]
    assert names
    assert all("pizza" in n.lower() for n in names)
