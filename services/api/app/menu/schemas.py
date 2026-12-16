from pydantic import BaseModel


class CategoryOut(BaseModel):
    id: str
    name: str


class MenuItemOut(BaseModel):
    id: str
    name: str
    description: str
    price_cents: int
    sold_out: bool
    photo_url: str | None
    allergens: list[str]


class MenuSectionOut(BaseModel):
    category: CategoryOut
    items: list[MenuItemOut]


class MenuResponse(BaseModel):
    categories: list[CategoryOut]
    sections: list[MenuSectionOut]
    total_count: int
