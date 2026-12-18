from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import Engine

from app.api.deps import get_current_user, get_project_membership
from app.db import get_engine
from app.history.schemas import Actor, HistoryEntry
from app.history.service import ReasonRequired, list_history
from app.history.status import change_status

router = APIRouter()


class ActorOut(BaseModel):
    id: int
    name: str


class HistoryEntryOut(BaseModel):
    id: int
    kind: str
    field: str
    old_value: str | None
    new_value: str | None
    reason: str | None
    actor: ActorOut
    created_at: datetime

    @classmethod
    def from_entry(cls, e: HistoryEntry) -> "HistoryEntryOut":
        created = e.created_at if e.created_at.tzinfo else e.created_at.replace(tzinfo=UTC)
        return cls(
            id=e.id,
            kind=e.kind,
            field=e.field,
            old_value=e.old_value,
            new_value=e.new_value,
            reason=e.reason,
            actor=ActorOut(id=e.actor_id, name=e.actor_name),
            created_at=created.astimezone(UTC),
        )


class StatusChangeIn(BaseModel):
    status: str
    reason: str | None = None


def _require_member(is_member: bool) -> None:
    if not is_member:
        raise HTTPException(status_code=404, detail="not_found")


@router.get("/defects/{defect_id}/history", response_model=list[HistoryEntryOut])
def get_history(
    defect_id: int,
    is_member: bool = Depends(get_project_membership),
    engine: Engine = Depends(get_engine),
) -> list[HistoryEntryOut]:
    _require_member(is_member)
    with engine.connect() as conn:
        return [HistoryEntryOut.from_entry(e) for e in list_history(conn, defect_id)]


@router.post("/defects/{defect_id}/status", response_model=HistoryEntryOut)
def post_status(
    defect_id: int,
    body: StatusChangeIn,
    user: Actor = Depends(get_current_user),
    is_member: bool = Depends(get_project_membership),
    engine: Engine = Depends(get_engine),
) -> HistoryEntryOut:
    _require_member(is_member)
    try:
        with engine.begin() as conn:
            entry = change_status(conn, defect_id, user, body.status, body.reason)
    except ReasonRequired:
        raise HTTPException(status_code=422, detail="reason_required")
    return HistoryEntryOut.from_entry(entry)
