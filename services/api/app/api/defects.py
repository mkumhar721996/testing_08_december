from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import Connection, desc, func, select
from sqlalchemy.orm import aliased

from app.api.projects import require_member
from app.auth import CurrentUser, get_current_user
from app.deps import get_conn
from app.schema import defect_attachments, defects, projects, users

PAGE_SIZE = 20

router = APIRouter()
reporter = aliased(users, name="reporter")
assignee = aliased(users, name="assignee")


class PersonOut(BaseModel):
    id: int
    name: str


class DefectSummary(BaseModel):
    id: int
    key: str
    title: str
    severity: str
    status: str
    reporter: PersonOut
    assignee: PersonOut | None
    created_at: datetime


class DefectPage(BaseModel):
    items: list[DefectSummary]
    page: int
    page_size: int
    total: int
    total_pages: int


class ProjectRef(BaseModel):
    id: int
    name: str


class AttachmentOut(BaseModel):
    id: int
    filename: str
    size_bytes: int


class DefectDetail(DefectSummary):
    description: str
    priority: str | None
    steps_to_reproduce: str | None
    environment: str | None
    project: ProjectRef
    attachments: list[AttachmentOut]


def _person(person_id: int | None, name: str | None) -> PersonOut | None:
    return None if person_id is None else PersonOut(id=person_id, name=name)


def _defect_query():
    return (
        select(
            defects,
            reporter.c.name.label("reporter_name"),
            assignee.c.name.label("assignee_name"),
        )
        .join(reporter, reporter.c.id == defects.c.reporter_id)
        .outerjoin(assignee, assignee.c.id == defects.c.assignee_id)
    )


def _summary_fields(row) -> dict:
    return {
        "id": row.id,
        "key": f"DEF-{row.id}",
        "title": row.title,
        "severity": row.severity,
        "status": row.status,
        "reporter": _person(row.reporter_id, row.reporter_name),
        "assignee": _person(row.assignee_id, row.assignee_name),
        "created_at": row.created_at,
    }


@router.get("/projects/{project_id}/defects", response_model=DefectPage)
def list_defects(
    project_id: int,
    conn: Annotated[Connection, Depends(get_conn)],
    user: Annotated[CurrentUser, Depends(get_current_user)],
    page: Annotated[int, Query(ge=1)] = 1,
):
    require_member(conn, user, project_id)
    total = conn.execute(
        select(func.count()).select_from(defects).where(defects.c.project_id == project_id)
    ).scalar_one()
    rows = conn.execute(
        _defect_query()
        .where(defects.c.project_id == project_id)
        .order_by(desc(defects.c.created_at), desc(defects.c.id))
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE)
    )
    return DefectPage(
        items=[DefectSummary(**_summary_fields(r)) for r in rows],
        page=page,
        page_size=PAGE_SIZE,
        total=total,
        total_pages=-(-total // PAGE_SIZE),
    )


@router.get("/defects/{defect_id}", response_model=DefectDetail)
def get_defect(
    defect_id: int,
    conn: Annotated[Connection, Depends(get_conn)],
    user: Annotated[CurrentUser, Depends(get_current_user)],
):
    row = conn.execute(
        _defect_query().where(defects.c.id == defect_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="defect_not_found")
    require_member(conn, user, row.project_id)
    project = conn.execute(
        select(projects.c.id, projects.c.name).where(projects.c.id == row.project_id)
    ).one()
    files = conn.execute(
        select(
            defect_attachments.c.id,
            defect_attachments.c.filename,
            defect_attachments.c.size_bytes,
        )
        .where(defect_attachments.c.defect_id == defect_id)
        .order_by(defect_attachments.c.id)
    )
    return DefectDetail(
        **_summary_fields(row),
        description=row.description,
        priority=row.priority,
        steps_to_reproduce=row.steps_to_reproduce,
        environment=row.environment,
        project=ProjectRef(id=project.id, name=project.name),
        attachments=[AttachmentOut(id=f.id, filename=f.filename, size_bytes=f.size_bytes) for f in files],
    )
