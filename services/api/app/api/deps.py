from collections.abc import Iterator
from dataclasses import dataclass

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.comments.service import AccessPolicy, CommentStore
from app.comments.store import SqlCommentStore
from app.db import get_engine


@dataclass(frozen=True)
class CurrentUser:
    id: str
    display_name: str


class _DenyAll:
    def can_access_defect(self, user_id: str, defect_id: str) -> bool:
        return False


def get_current_user() -> CurrentUser:
    """Seam for the sign-in story; until it exists no caller is authenticated."""
    raise HTTPException(status_code=401, detail="Not authenticated")


def get_access_policy() -> AccessPolicy:
    """Seam for project-membership access; denies everything until a real policy is wired."""
    return _DenyAll()


def get_comment_store() -> Iterator[CommentStore]:
    with Session(get_engine()) as session:
        yield SqlCommentStore(session)
