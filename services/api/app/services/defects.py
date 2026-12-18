from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models import Attachment, Defect, Project, ProjectMember, Severity

MAX_TITLE = 255
MAX_DESCRIPTION = 10_000
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
MAX_ATTACHMENTS = 5
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "pdf", "txt", "log"}
MAGIC_BYTES = {
    "png": b"\x89PNG\r\n\x1a\n",
    "jpg": b"\xff\xd8\xff",
    "jpeg": b"\xff\xd8\xff",
    "pdf": b"%PDF-",
}


@dataclass
class FieldError:
    field: str
    message: str


@dataclass
class IncomingFile:
    filename: str
    content_type: str
    data: bytes


class DefectRuleError(Exception):
    def __init__(self, errors: list[FieldError]):
        super().__init__("; ".join(e.message for e in errors))
        self.errors = errors


class NotProjectMember(Exception):
    pass


class ProjectNotFound(Exception):
    pass


def create_defect(
    session: Session,
    *,
    user_id: str,
    project_id: str,
    title: str,
    description: str,
    severity: str,
    steps: str | None,
    environment: str | None,
    files: list[IncomingFile],
) -> Defect:
    """Log a defect, or raise and store nothing. One commit at the end."""
    project = session.get(Project, project_id) if project_id else None
    if project is None:
        raise ProjectNotFound(project_id)
    if session.get(ProjectMember, (project_id, user_id)) is None:
        raise NotProjectMember(project_id)

    errors = _field_errors(title, description, severity) + _file_errors(files)
    if errors:
        raise DefectRuleError(errors)

    defect = Defect(
        project_id=project_id,
        reporter_id=user_id,
        title=title,
        description=description,
        severity=Severity(severity),
        steps_to_reproduce=steps or None,
        environment=environment or None,
        attachments=[
            Attachment(
                filename=f.filename,
                content_type=f.content_type,
                size_bytes=len(f.data),
                data=f.data,
            )
            for f in files
        ],
    )
    session.add(defect)
    session.commit()
    return defect


def _field_errors(title: str, description: str, severity: str) -> list[FieldError]:
    errors = []
    if not title.strip():
        errors.append(FieldError("title", "Enter a title."))
    elif len(title) > MAX_TITLE:
        errors.append(
            FieldError("title", f"The title is {len(title)} characters. Shorten it to {MAX_TITLE} or fewer.")
        )
    if not description.strip():
        errors.append(FieldError("description", "Describe what happened. A description is required."))
    elif len(description) > MAX_DESCRIPTION:
        errors.append(
            FieldError(
                "description",
                f"The description is {len(description):,} characters. Shorten it to {MAX_DESCRIPTION:,} or fewer.",
            )
        )
    if severity not in {s.value for s in Severity}:
        errors.append(FieldError("severity", "Choose a severity."))
    return errors


def _file_errors(files: list[IncomingFile]) -> list[FieldError]:
    errors = []
    if len(files) > MAX_ATTACHMENTS:
        errors.append(FieldError("files", f"A defect holds up to {MAX_ATTACHMENTS} files."))
    for f in files:
        ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
        if ext not in ALLOWED_EXTENSIONS:
            errors.append(
                FieldError("files", f"{f.filename}: attach a PNG, JPG, PDF, plain-text or log file.")
            )
        elif ext in MAGIC_BYTES and not f.data.startswith(MAGIC_BYTES[ext]):
            errors.append(
                FieldError("files", f"{f.filename}: the content is not a valid .{ext} file.")
            )
        elif len(f.data) > MAX_ATTACHMENT_BYTES:
            errors.append(FieldError("files", f"{f.filename}: files can be up to 10 MB."))
    return errors
