from sqlalchemy import select
from sqlalchemy.orm import Session

from app.comments.models import Comment


class SqlCommentStore:
    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, defect_id: str, author_id: str, author_name: str, body: str) -> Comment:
        comment = Comment(
            defect_id=defect_id, author_id=author_id, author_name=author_name, body=body
        )
        self._session.add(comment)
        self._session.commit()
        self._session.refresh(comment)
        return comment

    def list_for_defect(self, defect_id: str) -> list[Comment]:
        stmt = (
            select(Comment)
            .where(Comment.defect_id == defect_id)
            .order_by(Comment.created_at.asc(), Comment.id.asc())
        )
        return list(self._session.scalars(stmt))
