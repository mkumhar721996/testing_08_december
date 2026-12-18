from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db import get_session
from app.models import User
from app.schemas import DefectOut, ProjectOut, UserOut
from app.services.defects import (
    DefectRuleError,
    IncomingFile,
    NotProjectMember,
    ProjectNotFound,
    create_defect,
)

router = APIRouter()


@router.post("/projects/{project_id}/defects", status_code=201, response_model=DefectOut)
async def log_defect(
    project_id: str,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
    title: Annotated[str, Form()] = "",
    description: Annotated[str, Form()] = "",
    severity: Annotated[str, Form()] = "",
    steps: Annotated[str | None, Form()] = None,
    environment: Annotated[str | None, Form()] = None,
    files: Annotated[list[UploadFile] | None, File()] = None,
):
    # Unknown form fields (priority, reporter) are never read.
    incoming = [
        IncomingFile(f.filename or "", f.content_type or "", await f.read())
        for f in files or []
        if f.filename
    ]
    try:
        defect = create_defect(
            session,
            user_id=user.id,
            project_id=project_id,
            title=title,
            description=description,
            severity=severity,
            steps=steps,
            environment=environment,
            files=incoming,
        )
    except ProjectNotFound:
        raise HTTPException(status_code=404, detail="Project not found")
    except NotProjectMember:
        raise HTTPException(status_code=403, detail="Not a member of this project")
    except DefectRuleError as err:
        return JSONResponse(
            status_code=422,
            content={"errors": [{"field": e.field, "message": e.message} for e in err.errors]},
        )
    return DefectOut(
        id=defect.id,
        project=ProjectOut(id=defect.project.id, name=defect.project.name),
        title=defect.title,
        severity=defect.severity.value,
        reporter=UserOut(id=defect.reporter.id, display_name=defect.reporter.display_name),
        priority=defect.priority.value if defect.priority else None,
        attachment_count=len(defect.attachments),
        created_at=defect.created_at,
    )
