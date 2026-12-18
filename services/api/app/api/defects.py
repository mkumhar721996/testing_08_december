from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db import get_session
from app.models import User
from app.schemas import DefectOut, ProjectOut, UserOut
from app.services.defects import (
    MAX_ATTACHMENT_BYTES,
    MAX_ATTACHMENTS,
    DefectRuleError,
    IncomingFile,
    NotProjectMember,
    ProjectNotFound,
    create_defect,
)

router = APIRouter()

READ_CHUNK_BYTES = 64 * 1024


async def _read_capped(f: UploadFile) -> bytes:
    """Read at most MAX_ATTACHMENT_BYTES + 1 bytes: enough for the rule check to flag an oversized file."""
    limit = MAX_ATTACHMENT_BYTES + 1
    buf = bytearray()
    while len(buf) < limit:
        chunk = await f.read(min(READ_CHUNK_BYTES, limit - len(buf)))
        if not chunk:
            break
        buf.extend(chunk)
    return bytes(buf)


def _too_many_files() -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "errors": [
                {"field": "files", "message": f"A defect holds up to {MAX_ATTACHMENTS} files."}
            ]
        },
    )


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
    named = [f for f in files or [] if f.filename]
    if len(named) > MAX_ATTACHMENTS:
        return _too_many_files()
    incoming = [
        IncomingFile(f.filename or "", f.content_type or "", await _read_capped(f))
        for f in named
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
