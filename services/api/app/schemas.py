from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, StrictInt


class TaskIn(BaseModel):
    title: str = Field(min_length=1)
    days_after_start: StrictInt = Field(ge=0, le=36500)

    model_config = ConfigDict(str_strip_whitespace=True)


class TemplateIn(BaseModel):
    name: str = Field(min_length=1)
    tasks: list[TaskIn] = Field(min_length=1)

    model_config = ConfigDict(str_strip_whitespace=True)


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    days_after_start: int


class TemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    updated_at: datetime
    tasks: list[TaskOut]


class TemplateSummary(BaseModel):
    id: int
    name: str
    task_count: int
    min_days: int | None
    max_days: int | None
    updated_at: datetime
