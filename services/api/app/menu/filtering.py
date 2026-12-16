from collections.abc import Sequence

from app.menu.models import MenuItem


def filter_items(items: Sequence[MenuItem], q: str | None, category_id: str | None) -> list[MenuItem]:
    """Keep items whose name contains q (case-insensitive) AND that are in the category."""
    needle = (q or "").strip().casefold()
    return [
        item
        for item in items
        if (not needle or needle in item.name.casefold())
        and (category_id is None or item.category_id == category_id)
    ]
