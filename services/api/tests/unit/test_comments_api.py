from datetime import datetime

import pytest
from fastapi import Request
from fastapi.testclient import TestClient

from app.api import deps
from app.api.deps import CurrentUser
from app.main import app
from tests.unit.fakes import AllowList, InMemoryCommentStore


@pytest.fixture
def store():
    return InMemoryCommentStore()


@pytest.fixture
def client_as(store):
    def make(user_id, display_name=None, can_access=frozenset()):
        user = CurrentUser(id=user_id, display_name=display_name or user_id)
        policy = AllowList(set(can_access))
        c = TestClient(app)
        # one client per user: override is applied per call via headers
        c.headers["x-test-user"] = user_id
        users[user_id] = (user, policy)
        return c

    users: dict = {}

    def current_user(request: Request):
        return users[request.headers["x-test-user"]][0]

    def policy(request: Request):
        return users[request.headers["x-test-user"]][1]

    app.dependency_overrides[deps.get_current_user] = current_user
    app.dependency_overrides[deps.get_access_policy] = policy
    app.dependency_overrides[deps.get_comment_store] = lambda: store
    yield make
    app.dependency_overrides.clear()



def test_comment_added_by_one_user_is_listed_for_another(client_as):
    alice = client_as("alice", can_access={"d1"})
    bob = client_as("bob", can_access={"d1"})
    r = alice.post("/defects/d1/comments", json={"body": "Repro on Safari too"})
    assert r.status_code == 201
    listed = bob.get("/defects/d1/comments").json()
    assert [c["body"] for c in listed] == ["Repro on Safari too"]


def test_comment_shows_author_and_time(client_as):
    alice = client_as("alice", display_name="Alice A", can_access={"d1"})
    alice.post("/defects/d1/comments", json={"body": "hi"})
    c = alice.get("/defects/d1/comments").json()[0]
    assert c["author_name"] == "Alice A" and c["author_id"] == "alice"
    assert datetime.fromisoformat(c["created_at"]).tzinfo is not None


def test_user_without_access_sees_no_comments(client_as, store):
    store.add("d1", "alice", "Alice A", "secret")
    eve = client_as("eve", can_access=set())
    r = eve.get("/defects/d1/comments")
    assert r.status_code == 404
    assert "secret" not in r.text


def test_user_without_access_cannot_add_comment(client_as, store):
    eve = client_as("eve", can_access=set())
    r = eve.post("/defects/d1/comments", json={"body": "let me in"})
    assert r.status_code == 404
    assert store.list_for_defect("d1") == []


@pytest.mark.parametrize("payload", [{"body": ""}, {"body": "   \n"}, {}])
def test_empty_comment_is_rejected(client_as, payload):
    alice = client_as("alice", can_access={"d1"})
    assert alice.post("/defects/d1/comments", json=payload).status_code == 422


def test_empty_comment_adds_nothing(client_as):
    alice = client_as("alice", can_access={"d1"})
    alice.post("/defects/d1/comments", json={"body": "first"})
    alice.post("/defects/d1/comments", json={"body": "  "})
    assert [c["body"] for c in alice.get("/defects/d1/comments").json()] == ["first"]


def test_comments_listed_oldest_first_over_http(client_as):
    alice = client_as("alice", can_access={"d1"})
    for body in ["one", "two", "three"]:
        alice.post("/defects/d1/comments", json={"body": body})
    assert [c["body"] for c in alice.get("/defects/d1/comments").json()] == ["one", "two", "three"]


def test_default_wiring_fails_closed():
    client = TestClient(app)
    assert client.get("/defects/d1/comments").status_code == 401
