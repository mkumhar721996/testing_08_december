from dataclasses import dataclass, field


@dataclass(frozen=True)
class MenuCategory:
    id: str
    name: str
    position: int


@dataclass(frozen=True)
class MenuItem:
    id: str
    category_id: str
    name: str
    description: str
    price_cents: int
    position: int
    sold_out: bool
    photo_url: str | None
    allergens: list[str] = field(default_factory=list)
