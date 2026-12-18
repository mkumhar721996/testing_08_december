from dataclasses import dataclass
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, insert
from sqlalchemy.pool import StaticPool

from app.auth import CurrentUser, get_current_user
from app.deps import get_conn
from app.main import app
from app.schema import (
    create_schema,
    defect_attachments,
    defects,
    project_members,
    projects,
    users,
)

BASE = datetime(2026, 12, 1, 9, 0, 0)


@dataclass
class Seed:
    maya: int
    tomas: int
    outsider: int
    project_a: int
    project_b: int
    project_empty: int
    defect_a1: int
    defect_with_everything: int
    project_a_defect_ids: list[int]
    project_b_defect_ids: list[int]
    project_21: int


@pytest.fixture
def engine():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    create_schema(engine)
    return engine


def add_defect(conn, project_id, title, reporter_id, when, **extra) -> int:
    values = {
        "project_id": project_id,
        "title": title,
        "description": f"About {title}",
        "severity": "High",
        "status": "Open",
        "reporter_id": reporter_id,
        "created_at": when,
    }
    values.update(extra)
    return conn.execute(insert(defects).values(**values)).inserted_primary_key[0]


@pytest.fixture
def seed(engine) -> Seed:
    with engine.begin() as conn:
        def make_user(name):
            return conn.execute(
                insert(users).values(name=name, email=f"{name.split()[0].lower()}@example.test")
            ).inserted_primary_key[0]

        def make_project(name):
            return conn.execute(insert(projects).values(name=name)).inserted_primary_key[0]

        maya, tomas, outsider = (
            make_user("Maya Kowalski"),
            make_user("Tomas Alvarez"),
            make_user("Olga Outsider"),
        )
        a, b, empty, p21 = (
            make_project("Payments portal"),
            make_project("Mobile app"),
            make_project("Warehouse scanner"),
            make_project("Twenty one"),
        )
        for project in (a, b, empty, p21):
            conn.execute(insert(project_members).values(project_id=project, user_id=maya))
        conn.execute(insert(project_members).values(project_id=a, user_id=tomas))

        # Inserted out of chronological order so ordering by id would be wrong.
        a_newest_id_lowest = add_defect(
            conn, a, "Safari checkout button does nothing after timeout", tomas,
            BASE + timedelta(days=5), assignee_id=maya,
        )
        a_oldest = add_defect(conn, a, "Receipt email shows the wrong billing address", maya, BASE)
        a_middle = add_defect(conn, a, "Card form accepts expired dates", tomas, BASE + timedelta(days=2))
        everything = add_defect(
            conn, a, "Refund total rounds down by one unit", tomas, BASE + timedelta(days=3),
            assignee_id=maya, priority="High",
            steps_to_reproduce="Create a JPY order\nRefund part of it",
            environment="Safari 17 on macOS 14, staging build 2.8.1",
        )
        conn.execute(
            insert(defect_attachments).values(
                defect_id=everything, filename="checkout-error.png",
                size_bytes=1887436, content_type="image/png",
            )
        )
        b1 = add_defect(conn, b, "App closes when the camera permission is denied", tomas, BASE)
        for i in range(21):
            # Defect 1 is the oldest; ids ascend with age so the oldest is first inserted.
            add_defect(conn, p21, f"Defect {i + 1}", maya, BASE + timedelta(hours=i))
        return Seed(
            maya=maya, tomas=tomas, outsider=outsider,
            project_a=a, project_b=b, project_empty=empty, project_21=p21,
            defect_a1=a_newest_id_lowest, defect_with_everything=everything,
            project_a_defect_ids=[a_newest_id_lowest, a_oldest, a_middle, everything],
            project_b_defect_ids=[b1],
        )


@pytest.fixture
def client(engine, seed):
    current = {"user": None}

    def conn_override():
        with engine.connect() as conn:
            yield conn

    def user_override():
        return current["user"]

    app.dependency_overrides[get_conn] = conn_override
    app.dependency_overrides[get_current_user] = user_override
    test_client = TestClient(app)
    test_client.current = current
    yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def as_user(client):
    def sign_in(user_id: int) -> TestClient:
        client.current["user"] = CurrentUser(id=user_id, name="Test user")
        return client

    return sign_in
