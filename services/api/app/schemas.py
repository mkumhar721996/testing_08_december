from datetime import datetime

from pydantic import BaseModel


class UserOut(BaseModel):
    id: str
    display_name: str


class ProjectOut(BaseModel):
    id: str
    name: str


class DefectOut(BaseModel):
    id: str
    project: ProjectOut
    title: str
    severity: str
    reporter: UserOut
    priority: str | None
    attachment_count: int
    created_at: datetime
