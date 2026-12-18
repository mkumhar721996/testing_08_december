from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db import get_session
from app.models import Project, ProjectMember, User
from app.schemas import ProjectOut

router = APIRouter()


@router.get("/projects")
def list_projects(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> list[ProjectOut]:
    """Only the projects the caller is a member of."""
    projects = session.scalars(
        select(Project)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .where(ProjectMember.user_id == user.id)
        .order_by(Project.name)
    )
    return [ProjectOut(id=p.id, name=p.name) for p in projects]
