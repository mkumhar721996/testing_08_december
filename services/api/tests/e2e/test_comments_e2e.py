from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.comments.models import Comment, create_tables
from app.comments.store import SqlCommentStore
from app.config import get_settings


@pytest.fixture
def session():
    engine = create_engine(get_settings().database_url)
    try:
        with engine.connect() as conn:
            conn.execute(text("select 1"))
    except Exception as exc:  # noqa: BLE001
        pytest.skip(f"database not reachable: {exc}")
    create_tables(engine)
    with Session(engine) as s:
        yield s
        s.query(Comment).filter(Comment.defect_id.like("e2e-%")).delete()
        s.commit()


def test_sql_store_lists_oldest_first_with_id_tiebreak(session):
    t0 = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)
    t1 = datetime(2026, 12, 1, 11, 0, tzinfo=UTC)
    for id_, t, body in [("b", t0, "tie-b"), ("a", t0, "tie-a"), ("c", t1, "later")]:
        session.add(
            Comment(id=id_, defect_id="e2e-1", author_id="u", author_name="U", body=body, created_at=t)
        )
    session.commit()
    bodies = [c.body for c in SqlCommentStore(session).list_for_defect("e2e-1")]
    assert bodies == ["tie-a", "tie-b", "later"]
