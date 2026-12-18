from datetime import datetime

from sqlalchemy import Connection, insert, select

from app.history.schemas import Actor, HistoryEntry
from app.history.tables import defect_history

REASON_STATUSES = frozenset({"Rejected", "Reopened"})


class ReasonRequired(Exception):
    pass


def _add(
    conn: Connection,
    defect_id: int,
    actor: Actor,
    kind: str,
    field: str,
    old: object,
    new: object,
    reason: str | None = None,
    now: datetime | None = None,
) -> HistoryEntry:
    values = dict(
        defect_id=defect_id,
        kind=kind,
        field=field,
        old_value=None if old is None else str(old),
        new_value=None if new is None else str(new),
        reason=reason,
        actor_id=actor.id,
        actor_name=actor.name,
    )
    if now is not None:
        values["created_at"] = now
    entry_id = conn.execute(insert(defect_history).values(**values)).inserted_primary_key[0]
    row = conn.execute(select(defect_history).where(defect_history.c.id == entry_id)).one()
    return HistoryEntry(**row._mapping)


def record_field_changes(
    conn: Connection, defect_id: int, actor: Actor, old: dict, new: dict
) -> list[HistoryEntry]:
    return [
        _add(conn, defect_id, actor, "field", key, old.get(key), value)
        for key, value in new.items()
        if old.get(key) != value
    ]


def record_status_change(
    conn: Connection,
    defect_id: int,
    actor: Actor,
    old: str,
    new: str,
    reason: str | None,
    now: datetime | None = None,
) -> HistoryEntry:
    reason = reason.strip() if reason else None
    if new in REASON_STATUSES and not reason:
        raise ReasonRequired(new)
    return _add(conn, defect_id, actor, "status", "status", old, new, reason, now)


def list_history(conn: Connection, defect_id: int) -> list[HistoryEntry]:
    rows = conn.execute(
        select(defect_history)
        .where(defect_history.c.defect_id == defect_id)
        .order_by(defect_history.c.created_at.desc(), defect_history.c.id.desc())
    )
    return [HistoryEntry(**r._mapping) for r in rows]
