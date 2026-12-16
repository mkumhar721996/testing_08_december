from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.db import get_engine
from app.menu.filtering import filter_items
from app.menu.repository import MenuRepository, PostgresMenuRepository
from app.menu.schemas import CategoryOut, MenuItemOut, MenuResponse, MenuSectionOut

router = APIRouter()


def get_menu_repository() -> MenuRepository:
    return PostgresMenuRepository(get_engine())


@router.get("/api/menu", response_model=MenuResponse)
def get_menu(
    repo: Annotated[MenuRepository, Depends(get_menu_repository)],
    q: Annotated[str | None, Query(max_length=100)] = None,
    category: str | None = None,
) -> MenuResponse:
    """Public read of the menu: no auth dependency, the menu is customer-facing."""
    categories = sorted(repo.list_categories(), key=lambda c: c.position)
    all_items = repo.list_items()
    matches = sorted(filter_items(all_items, q, category), key=lambda i: i.position)
    sections = []
    for c in categories:
        items = [i for i in matches if i.category_id == c.id]
        if items:
            sections.append(
                MenuSectionOut(
                    category=CategoryOut(id=c.id, name=c.name),
                    items=[
                        MenuItemOut(
                            id=i.id,
                            name=i.name,
                            description=i.description,
                            price_cents=i.price_cents,
                            sold_out=i.sold_out,
                            photo_url=i.photo_url,
                            allergens=i.allergens,
                        )
                        for i in items
                    ],
                )
            )
    return MenuResponse(
        categories=[CategoryOut(id=c.id, name=c.name) for c in categories],
        sections=sections,
        total_count=len(all_items),
    )
