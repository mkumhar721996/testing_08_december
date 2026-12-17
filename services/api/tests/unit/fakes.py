from datetime import UTC, datetime, timedelta
from itertools import count

from app.comments.models import Comment

T0 = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)


class InMemoryCommentStore:
    def __init__(self) -> None:
        self._rows: list[Comment] = []
        self._ids = count(1)
        self._clock = T0

    def add_at(self, defect_id, author_id, author_name, body, t):
        row = Comment(
            id=str(next(self._ids)),
            defect_id=defect_id,
            author_id=author_id,
            author_name=author_name,
            body=body,
            created_at=t,
        )
        self._rows.append(row)
        return row

    def add(self, defect_id, author_id, author_name, body):
        self._clock += timedelta(seconds=1)
        return self.add_at(defect_id, author_id, author_name, body, self._clock)

    def list_for_defect(self, defect_id):
        rows = [r for r in self._rows if r.defect_id == defect_id]
        return sorted(rows, key=lambda r: (r.created_at, r.id))


class AllowList:
    def __init__(self, defect_ids: set[str]) -> None:
        self.defect_ids = defect_ids

    def can_access_defect(self, user_id: str, defect_id: str) -> bool:
        return defect_id in self.defect_ids


class AllowAll:
    def can_access_defect(self, user_id: str, defect_id: str) -> bool:
        return True


class DenyAll:
    def can_access_defect(self, user_id: str, defect_id: str) -> bool:
        return False


class SpyStore:
    def __init__(self) -> None:
        self.calls: list[str] = []

    def add(self, *args):
        self.calls.append("add")
        raise AssertionError("store must not be touched")

    def list_for_defect(self, defect_id):
        self.calls.append("list")
        raise AssertionError("store must not be touched")
