from fastapi.testclient import TestClient

from app.api.menu import get_menu_repository
from app.main import app
from app.menu.models import MenuCategory, MenuItem


def item(name: str, category_id: str, position: int) -> MenuItem:
    return MenuItem(
        id=name.lower().replace(" ", "-"),
        category_id=category_id,
        name=name,
        description="",
        price_cents=1000,
        position=position,
        sold_out=False,
        photo_url=None,
        allergens=[],
    )


class FakeRepo:
    def list_categories(self):
        return [
            MenuCategory(id="mains", name="Mains", position=2),
            MenuCategory(id="starters", name="Starters", position=1),
            MenuCategory(id="desserts", name="Desserts", position=3),
        ]

    def list_items(self):
        return [
            item("Margherita Pizza", "mains", 1),
            item("Pizza Bread", "starters", 1),
            item("Caesar Salad", "starters", 2),
            item("Sticky toffee pudding", "desserts", 1),
        ]


def names(body):
    return [i["name"] for s in body["sections"] for i in s["items"]]


class TestMenuApi:
    def setup_method(self):
        app.dependency_overrides[get_menu_repository] = lambda: FakeRepo()
        self.client = TestClient(app)

    def teardown_method(self):
        app.dependency_overrides.clear()

    def test_unfiltered_groups_by_category_position(self):
        r = self.client.get("/api/menu")
        assert r.status_code == 200
        body = r.json()
        assert [c["id"] for c in body["categories"]] == ["starters", "mains", "desserts"]
        assert [s["category"]["id"] for s in body["sections"]] == ["starters", "mains", "desserts"]
        assert body["total_count"] == 4

    def test_name_search_without_credentials_ac1_ac4_ac6(self):
        r = self.client.get("/api/menu", params={"q": "Pizza"})
        assert r.status_code == 200
        assert names(r.json()) == ["Pizza Bread", "Margherita Pizza"]
        assert names(self.client.get("/api/menu", params={"q": "gherita"}).json()) == [
            "Margherita Pizza"
        ]

    def test_category_without_credentials_ac2_ac5(self):
        r = self.client.get("/api/menu", params={"category": "starters"})
        assert r.status_code == 200
        sections = r.json()["sections"]
        assert sections and all(s["category"]["id"] == "starters" for s in sections)

    def test_no_match_ac3(self):
        body = self.client.get("/api/menu", params={"q": "Sushi"}).json()
        assert body["sections"] == []
        assert body["total_count"] == 4

    def test_name_and_category_ac7(self):
        r = self.client.get("/api/menu", params={"q": "pizza", "category": "starters"})
        assert names(r.json()) == ["Pizza Bread"]

    def test_query_too_long_is_422(self):
        assert self.client.get("/api/menu", params={"q": "x" * 101}).status_code == 422

    def test_unknown_category_is_empty(self):
        r = self.client.get("/api/menu", params={"category": "nope"})
        assert r.status_code == 200
        assert r.json()["sections"] == []
