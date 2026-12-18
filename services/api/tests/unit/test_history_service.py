from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, insert
from sqlalchemy.pool import StaticPool

from app.db import init_schema
from app.history.schemas import Actor
from app.history.service import (
    ReasonRequired,
    record_field_changes,
    record_status_change,
    list_history,
)
from app.history.status import change_status, get_status
from app.history.tables import defect_history


@pytest.fixture
def conn():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    init_schema(engine)
    with engine.begin() as c:
        yield c


@pytest.fixture
def actor():
    return Actor(id=7, name="Asha Rao")


def insert_entry_at(conn, defect_id, when):
    conn.execute(
        insert(defect_history).values(
            defect_id=defect_id,
            kind="field",
            field="title",
            old_value="a",
            new_value="b",
            actor_id=7,
            actor_name="Asha Rao",
            created_at=when,
        )
    )


def now():
    return datetime.now(UTC).replace(tzinfo=None)


def test_field_change_recorded(conn, actor):
    out = record_field_changes(
        conn, 1, actor, {"title": "A", "severity": "Low"}, {"title": "B", "severity": "Low"}
    )
    assert [(e.field, e.old_value, e.new_value) for e in out] == [("title", "A", "B")]
    assert [e.field for e in list_history(conn, 1)] == ["title"]


def test_status_change_recorded(conn, actor):
    change_status(conn, 1, actor, "Fixed", None)
    e = list_history(conn, 1)[0]
    assert (e.kind, e.old_value, e.new_value) == ("status", "Open", "Fixed")
    assert get_status(conn, 1) == "Fixed"


def test_entry_has_actor(conn, actor):
    record_status_change(conn, 1, actor, "Open", "Fixed", None)
    e = list_history(conn, 1)[0]
    assert e.actor_name == actor.name
    assert e.actor_id == actor.id


def test_entry_has_timestamp(conn, actor):
    frozen_now = datetime(2026, 12, 18, 10, 0, 0)
    record_status_change(conn, 1, actor, "Open", "Fixed", None, now=frozen_now)
    assert list_history(conn, 1)[0].created_at == frozen_now


def test_entry_just_under_three_years_is_listed(conn, actor):
    insert_entry_at(conn, 1, now() - timedelta(days=3 * 365 - 1))
    assert len(list_history(conn, 1)) == 1


def test_history_newest_first(conn, actor):
    t0 = datetime(2026, 1, 1, 9, 0, 0)
    insert_entry_at(conn, 1, t0)
    insert_entry_at(conn, 1, t0 + timedelta(hours=1))
    assert [e.created_at for e in list_history(conn, 1)] == [t0 + timedelta(hours=1), t0]


@pytest.mark.parametrize("status", ["Rejected", "Reopened"])
@pytest.mark.parametrize("reason", [None, "", "   "])
def test_reason_required_leaves_status(conn, actor, status, reason):
    with pytest.raises(ReasonRequired):
        change_status(conn, 1, actor, status, reason)
    assert get_status(conn, 1) == "Open"
    assert list_history(conn, 1) == []


def test_reason_stored(conn, actor):
    change_status(conn, 1, actor, "Rejected", "Cannot reproduce")
    assert list_history(conn, 1)[0].reason == "Cannot reproduce"
