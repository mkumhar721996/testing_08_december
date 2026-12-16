from app.menu.filtering import filter_items
from app.menu.models import MenuItem


def item(name: str, category_id: str, position: int = 1) -> MenuItem:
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


ITEMS = [
    item("Margherita Pizza", "mains"),
    item("Caesar Salad", "starters"),
    item("Pizza Bread", "starters", 2),
    item("Sticky toffee pudding", "desserts"),
]


def names(items):
    return [i.name for i in items]


class TestFilterItems:
    def test_name_match_ac1_ac4(self):
        assert names(filter_items(ITEMS, "Pizza", None)) == ["Margherita Pizza", "Pizza Bread"]

    def test_case_insensitive_partial_ac6(self):
        assert names(filter_items(ITEMS, "gherita", None)) == ["Margherita Pizza"]

    def test_category_ac2_ac5(self):
        result = names(filter_items(ITEMS, None, "starters"))
        assert result == ["Caesar Salad", "Pizza Bread"]
        assert "Sticky toffee pudding" not in result

    def test_no_match_ac3(self):
        assert filter_items(ITEMS, "Sushi", None) == []

    def test_name_and_category_ac7(self):
        assert names(filter_items(ITEMS, "pizza", "starters")) == ["Pizza Bread"]

    def test_blank_query_is_no_query(self):
        assert len(filter_items(ITEMS, "   ", None)) == len(ITEMS)
        assert len(filter_items(ITEMS, None, None)) == len(ITEMS)
