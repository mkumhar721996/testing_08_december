from datetime import timedelta

import pytest

from app.comments.service import AccessDenied, CommentService
from app.api.deps import CurrentUser
from tests.unit.fakes import T0, AllowAll, DenyAll, InMemoryCommentStore, SpyStore

USER = CurrentUser(id="alice", display_name="Alice A")


def test_comments_listed_oldest_first():
    store = InMemoryCommentStore()
    store.add_at("d1", "a", "A", "second", t=T0 + timedelta(minutes=5))
    store.add_at("d1", "a", "A", "first", t=T0)
    svc = CommentService(store, AllowAll())
    assert [c.body for c in svc.list_comments(USER, "d1")] == ["first", "second"]


def test_access_checked_before_store_is_touched():
    store = SpyStore()
    svc = CommentService(store, DenyAll())
    with pytest.raises(AccessDenied):
        svc.add_comment(USER, "d1", "x")
    with pytest.raises(AccessDenied):
        svc.list_comments(USER, "d1")
    assert store.calls == []


def test_denied_user_adds_nothing():
    store = InMemoryCommentStore()
    with pytest.raises(AccessDenied):
        CommentService(store, DenyAll()).add_comment(USER, "d1", "x")
    assert store.list_for_defect("d1") == []


@pytest.mark.parametrize("body", ["", "   \n"])
def test_empty_body_is_rejected_and_not_stored(body):
    store = InMemoryCommentStore()
    with pytest.raises(ValueError):
        CommentService(store, AllowAll()).add_comment(USER, "d1", body)
    assert store.list_for_defect("d1") == []


def test_add_records_author_snapshot():
    store = InMemoryCommentStore()
    c = CommentService(store, AllowAll()).add_comment(USER, "d1", " hi ")
    assert (c.author_id, c.author_name, c.body) == ("alice", "Alice A", "hi")
