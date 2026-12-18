from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import Connection, select

from app.auth import CurrentUser, get_current_user
from app.deps import get_conn
from app.schema import project_members, projects

router = APIRouter()


class ProjectOut(BaseModel):
    id: int
    name: str


def require_member(conn: Connection, user: CurrentUser, project_id: int) -> None:
    """404 for an unknown project, 403 for a caller who is not a member.

    Shared by the defect list and detail so the two access checks cannot drift.
    """
    if conn.execute(select(projects.c.id).where(projects.c.id == project_id)).first() is None:
        raise HTTPException(status_code=404, detail="project_not_found")
    is_member = conn.execute(
        select(project_members.c.user_id).where(
            project_members.c.project_id == project_id,
            project_members.c.user_id == user.id,
        )
    ).first()
    if is_member is None:
        raise HTTPException(status_code=403, detail="not_a_member")


@router.get("/projects", response_model=list[ProjectOut])
def list_my_projects(
    conn: Annotated[Connection, Depends(get_conn)],
    user: Annotated[CurrentUser, Depends(get_current_user)],
):
    rows = conn.execute(
        select(projects.c.id, projects.c.name)
        .join(project_members, project_members.c.project_id == projects.c.id)
        .where(project_members.c.user_id == user.id)
        .order_by(projects.c.name, projects.c.id)
    )
    return [ProjectOut(id=r.id, name=r.name) for r in rows]
