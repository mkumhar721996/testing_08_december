from typing import Protocol

from app.comments.models import Comment


class CurrentUserLike(Protocol):
    id: str
    display_name: str


class AccessPolicy(Protocol):
    def can_access_defect(self, user_id: str, defect_id: str) -> bool: ...


class CommentStore(Protocol):
    def add(self, defect_id: str, author_id: str, author_name: str, body: str) -> Comment: ...

    def list_for_defect(self, defect_id: str) -> list[Comment]:  # oldest first
        ...


class AccessDenied(Exception):
    pass


class CommentService:
    def __init__(self, store: CommentStore, access: AccessPolicy) -> None:
        self._store = store
        self._access = access

    def _require_access(self, user: CurrentUserLike, defect_id: str) -> None:
        if not self._access.can_access_defect(user.id, defect_id):
            raise AccessDenied(defect_id)

    def list_comments(self, user: CurrentUserLike, defect_id: str) -> list[Comment]:
        self._require_access(user, defect_id)
        return self._store.list_for_defect(defect_id)

    def add_comment(self, user: CurrentUserLike, defect_id: str, body: str) -> Comment:
        self._require_access(user, defect_id)
        body = body.strip()
        if not body:
            raise ValueError("Comment body must not be empty")
        return self._store.add(defect_id, user.id, user.display_name, body)
