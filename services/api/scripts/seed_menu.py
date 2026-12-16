"""Create the menu tables and seed sample dishes when they are empty (safe to re-run).

Run from services/api: uv run python -m scripts.seed_menu
"""

from sqlalchemy import func, insert, select

from app.db import get_engine
from app.menu.repository import menu_categories, menu_items, metadata

CATEGORIES = [
    ("starters", "Starters"),
    ("mains", "Mains"),
    ("sides", "Sides"),
    ("desserts", "Desserts"),
    ("drinks", "Drinks"),
]

# (id, category, name, description, price_cents, sold_out, allergens)
ITEMS = [
    ("pizza-bread", "starters", "Pizza Bread", "Wood-fired dough brushed with garlic butter and oregano.", 650, False, ["gluten", "milk"]),
    ("caesar-salad", "starters", "Caesar Salad", "Cos lettuce, parmesan, croutons and an anchovy dressing.", 900, False, ["gluten", "fish", "eggs", "milk"]),
    ("tomato-soup", "starters", "Roasted tomato soup", "Slow-roasted tomatoes, basil oil and a warm sourdough roll.", 750, False, ["gluten"]),
    ("margherita-pizza", "mains", "Margherita Pizza", "Tomato, fior di latte mozzarella and fresh basil on a thin base.", 1300, False, ["gluten", "milk"]),
    ("mushroom-risotto", "mains", "Wild mushroom risotto", "Carnaroli rice with porcini, thyme and aged parmesan.", 1700, False, ["milk"]),
    ("braised-lamb", "mains", "Slow-braised lamb shoulder", "White beans, charred greens and salsa verde.", 2400, True, ["celery", "mustard"]),
    ("chips", "sides", "Triple-cooked chips", "Hand-cut, with rosemary salt.", 450, False, []),
    ("toffee-pudding", "desserts", "Sticky toffee pudding", "Date sponge with butterscotch sauce and vanilla ice cream.", 800, False, ["gluten", "milk", "eggs"]),
    ("elderflower", "drinks", "Sparkling elderflower", "House-pressed elderflower cordial over ice with mint.", 400, False, []),
]


def main() -> None:
    engine = get_engine()
    metadata.create_all(engine)
    with engine.begin() as conn:
        if conn.scalar(select(func.count()).select_from(menu_items)):
            print("menu already seeded")
            return
        if not conn.scalar(select(func.count()).select_from(menu_categories)):
            conn.execute(
                insert(menu_categories),
                [{"id": id_, "name": name, "position": pos} for pos, (id_, name) in enumerate(CATEGORIES, 1)],
            )
        conn.execute(
            insert(menu_items),
            [
                {
                    "id": id_,
                    "category_id": cat,
                    "name": name,
                    "description": desc,
                    "price_cents": price,
                    "position": pos,
                    "sold_out": sold_out,
                    "photo_url": None,
                    "allergens": allergens,
                }
                for pos, (id_, cat, name, desc, price, sold_out, allergens) in enumerate(ITEMS, 1)
            ],
        )
    print("menu seeded")


if __name__ == "__main__":
    main()
