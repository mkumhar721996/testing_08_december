from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Actor:
    id: int
    name: str


@dataclass(frozen=True)
class HistoryEntry:
    id: int
    defect_id: int
    kind: str
    field: str
    old_value: str | None
    new_value: str | None
    reason: str | None
    actor_id: int
    actor_name: str
    created_at: datetime
