import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Column, Integer, MetaData, String, Table, create_engine, insert, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import get_session
from app.main import app
from app.models import Base

URL = "/onboarding-templates"


@pytest.fixture
def engine():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    return engine


@pytest.fixture
def client(engine):
    factory = sessionmaker(engine)

    def override():
        with factory() as session:
            yield session

    app.dependency_overrides[get_session] = override
    yield TestClient(app)
    app.dependency_overrides.clear()


def body(*tasks, name="General"):
    return {"name": name, "tasks": list(tasks)}


def task(title="Sign contract", days=0):
    return {"title": title, "days_after_start": days}


def test_create_template_appears_in_list(client):
    r = client.post(URL, json=body(task()))
    assert r.status_code == 201
    names = [t["name"] for t in client.get(URL).json()]
    assert "General" in names


def test_list_summarises_tasks(client):
    client.post(URL, json=body(task("A", 0), task("B", 30)))
    item = client.get(URL).json()[0]
    assert item["task_count"] == 2
    assert (item["min_days"], item["max_days"]) == (0, 30)
    assert item["updated_at"]


def test_update_template_replaces_tasks(client):
    id_ = client.post(URL, json=body(task("X", 1))).json()["id"]
    r = client.put(f"{URL}/{id_}", json=body(task("A", 2), task("B", 9), name="Renamed"))
    assert r.status_code == 200
    got = client.get(f"{URL}/{id_}").json()
    assert got["name"] == "Renamed"
    assert got["tasks"] == [
        {"title": "A", "days_after_start": 2},
        {"title": "B", "days_after_start": 9},
    ]


def test_update_unknown_is_404(client):
    assert client.put(f"{URL}/999", json=body(task())).status_code == 404


def test_delete_template_removes_it_from_list(client):
    id_ = client.post(URL, json=body(task())).json()["id"]
    assert client.delete(f"{URL}/{id_}").status_code == 204
    assert id_ not in [t["id"] for t in client.get(URL).json()]
    assert client.get(f"{URL}/{id_}").status_code == 404
    assert client.delete(f"{URL}/{id_}").status_code == 404


def test_task_returns_days_after_start(client):
    id_ = client.post(URL, json=body(task("Training", 7))).json()["id"]
    tasks = client.get(f"{URL}/{id_}").json()["tasks"]
    assert tasks[0]["days_after_start"] == 7


def test_no_table_references_template_tables():
    owned = {"onboarding_templates", "onboarding_template_tasks"}
    for table in Base.metadata.tables.values():
        if table.name in owned:
            continue
        assert not {fk.column.table.name for fk in table.foreign_keys} & owned


def test_delete_template_leaves_other_rows(client, engine):
    id_ = client.post(URL, json=body(task("Sign contract", 0))).json()["id"]
    scratch = Table(
        "scratch_assigned",
        MetaData(),
        Column("id", Integer, primary_key=True),
        Column("template_id", Integer),  # plain column, deliberately no FK
        Column("title", String),
        Column("days", Integer),
    )
    scratch.create(engine)
    with Session(engine) as s:
        s.execute(insert(scratch).values(template_id=id_, title="Sign contract", days=0))
        s.commit()
    assert client.put(f"{URL}/{id_}", json=body(task("Changed", 5))).status_code == 200
    assert client.delete(f"{URL}/{id_}").status_code == 204
    with Session(engine) as s:
        rows = s.execute(select(scratch.c.template_id, scratch.c.title, scratch.c.days)).all()
    assert rows == [(id_, "Sign contract", 0)]


def test_missing_days_rejected(client):
    r = client.post(URL, json=body({"title": "No days"}))
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"][-1] == "days_after_start"
    assert client.get(URL).json() == []


def test_negative_days_rejected(client):
    assert client.post(URL, json=body(task(days=-1))).status_code == 422
    assert client.get(URL).json() == []


def test_zero_days_accepted(client):
    r = client.post(URL, json=body(task(days=0)))
    assert r.status_code == 201
    assert r.json()["tasks"][0]["days_after_start"] == 0


def test_fractional_days_rejected(client):
    assert client.post(URL, json=body(task(days=1.5))).status_code == 422
    assert client.get(URL).json() == []


def test_string_days_rejected(client):
    assert client.post(URL, json=body(task(days="3"))).status_code == 422


def test_blank_name_and_no_tasks_rejected(client):
    assert client.post(URL, json=body(task(), name="   ")).status_code == 422
    assert client.post(URL, json={"name": "Empty", "tasks": []}).status_code == 422
    assert client.post(URL, json=body(task(title=" "))).status_code == 422
    assert client.get(URL).json() == []
