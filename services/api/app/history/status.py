from sqlalchemy import Connection, insert, select, update

from app.history.schemas import Actor, HistoryEntry
from app.history.service import record_status_change
from app.history.tables import defect_status


def get_status(conn: Connection, defect_id: int) -> str:
    status = conn.execute(
        select(defect_status.c.status).where(defect_status.c.defect_id == defect_id)
    ).scalar_one_or_none()
    return status or "Open"


def set_status(conn: Connection, defect_id: int, status: str) -> None:
    result = conn.execute(
        update(defect_status).where(defect_status.c.defect_id == defect_id).values(status=status)
    )
    if result.rowcount == 0:
        conn.execute(insert(defect_status).values(defect_id=defect_id, status=status))


def change_status(
    conn: Connection, defect_id: int, actor: Actor, new: str, reason: str | None
) -> HistoryEntry:
    """Record then store; ReasonRequired is raised before any write."""
    entry = record_status_change(conn, defect_id, actor, get_status(conn, defect_id), new, reason)
    set_status(conn, defect_id, new)
    return entry
