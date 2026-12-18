import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app.api import deps
from app.db import get_engine, init_schema
from app.history.schemas import Actor
from app.history.service import list_history, record_field_changes
from app.history.status import get_status, set_status
from app.main import app

ACTOR = Actor(id=7, name="Asha Rao")


@pytest.fixture
def engine():
    eng = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    init_schema(eng)
    return eng


@pytest.fixture
def actor():
    return ACTOR


def _client(engine, member):
    app.dependency_overrides[get_engine] = lambda: engine
    app.dependency_overrides[deps.get_current_user] = lambda: ACTOR
    app.dependency_overrides[deps.get_project_membership] = lambda: member
    return TestClient(app)


@pytest.fixture(autouse=True)
def _clear():
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def client_as_member(engine):
    return _client(engine, True)


@pytest.fixture
def client_as_non_member(engine):
    return _client(engine, False)


@pytest.fixture
def client_as_member_closed_defect(engine):
    with engine.begin() as c:
        set_status(c, 2, "Closed")
    return _client(engine, True)


@pytest.fixture
def bare_client():
    return TestClient(app)


@pytest.fixture
def seeded_entry(engine):
    with engine.begin() as c:
        return record_field_changes(c, 1, ACTOR, {"title": "secret-old"}, {"title": "secret-new"})[0]


def test_member_sees_history(client_as_member, seeded_entry):
    r = client_as_member.get("/defects/1/history")
    assert r.status_code == 200
    assert [e["id"] for e in r.json()] == [seeded_entry.id]
    assert r.json()[0]["actor"] == {"id": ACTOR.id, "name": ACTOR.name}
    assert r.json()[0]["created_at"].endswith("Z") or "+" in r.json()[0]["created_at"]


def test_non_member_sees_no_history(client_as_non_member, seeded_entry):
    r = client_as_non_member.get("/defects/1/history")
    assert r.status_code == 404
    assert seeded_entry.new_value not in r.text


def test_non_member_cannot_change_status(client_as_non_member, engine):
    r = client_as_non_member.post("/defects/1/status", json={"status": "Fixed"})
    assert r.status_code == 404
    with engine.connect() as c:
        assert get_status(c, 1) == "Open"


def test_saved_field_change_visible_via_api(client_as_member, engine, actor):
    with engine.begin() as c:
        record_field_changes(c, 1, actor, {"severity": "Low"}, {"severity": "High"})
    top = client_as_member.get("/defects/1/history").json()[0]
    assert (top["kind"], top["field"], top["old_value"], top["new_value"]) == (
        "field",
        "severity",
        "Low",
        "High",
    )


def test_default_seams_deny(bare_client):
    assert bare_client.get("/defects/1/history").status_code == 401
    assert bare_client.post("/defects/1/status", json={"status": "Fixed"}).status_code == 401


def test_default_membership_denies():
    assert deps.get_project_membership(1, ACTOR) is False
    with pytest.raises(HTTPException):
        deps.get_current_user()


@pytest.mark.parametrize("reason", [None, "", "   "])
def test_reject_without_reason_keeps_status(client_as_member, engine, reason):
    r = client_as_member.post("/defects/1/status", json={"status": "Rejected", "reason": reason})
    assert r.status_code == 422
    assert r.json() == {"detail": "reason_required"}
    with engine.connect() as c:
        assert get_status(c, 1) == "Open"
        assert list_history(c, 1) == []
    assert client_as_member.get("/defects/1/history").json() == []


@pytest.mark.parametrize("reason", [None, "", "   "])
def test_reopen_without_reason_keeps_status(client_as_member_closed_defect, engine, reason):
    r = client_as_member_closed_defect.post("/defects/2/status", json={"status": "Reopened", "reason": reason})
    assert r.status_code == 422
    with engine.connect() as c:
        assert get_status(c, 2) == "Closed"


def test_reject_reason_in_history(client_as_member):
    r = client_as_member.post("/defects/1/status", json={"status": "Rejected", "reason": "Cannot reproduce"})
    assert r.status_code == 200
    top = client_as_member.get("/defects/1/history").json()[0]
    assert (top["kind"], top["new_value"], top["reason"]) == ("status", "Rejected", "Cannot reproduce")
