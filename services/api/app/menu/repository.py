from typing import Protocol

from sqlalchemy import (
    ARRAY,
    Boolean,
    Column,
    Engine,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    ForeignKey,
    select,
)

from app.menu.models import MenuCategory, MenuItem

metadata = MetaData()

menu_categories = Table(
    "menu_categories",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("position", Integer, nullable=False),
)

menu_items = Table(
    "menu_items",
    metadata,
    Column("id", String, primary_key=True),
    Column("category_id", String, ForeignKey("menu_categories.id"), nullable=False),
    Column("name", String, nullable=False),
    Column("description", Text, nullable=False, server_default=""),
    Column("price_cents", Integer, nullable=False),
    Column("position", Integer, nullable=False),
    Column("sold_out", Boolean, nullable=False, server_default="false"),
    Column("photo_url", String, nullable=True),
    Column("allergens", ARRAY(String), nullable=False, server_default="{}"),
)


class MenuRepository(Protocol):
    def list_categories(self) -> list[MenuCategory]: ...

    def list_items(self) -> list[MenuItem]: ...


class PostgresMenuRepository:
    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def list_categories(self) -> list[MenuCategory]:
        with self._engine.connect() as conn:
            rows = conn.execute(select(menu_categories).order_by(menu_categories.c.position))
            return [MenuCategory(id=r.id, name=r.name, position=r.position) for r in rows]

    def list_items(self) -> list[MenuItem]:
        with self._engine.connect() as conn:
            rows = conn.execute(select(menu_items).order_by(menu_items.c.position))
            return [
                MenuItem(
                    id=r.id,
                    category_id=r.category_id,
                    name=r.name,
                    description=r.description,
                    price_cents=r.price_cents,
                    position=r.position,
                    sold_out=r.sold_out,
                    photo_url=r.photo_url,
                    allergens=list(r.allergens),
                )
                for r in rows
            ]
