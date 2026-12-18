from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.auth import require_hr_admin
from app.db import get_session
from app.main import app
from app.models import Base, Employee, OnboardingTask


@pytest.fixture
def engine():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    return engine


@pytest.fixture
def client(engine):
    def override_session():
        with Session(engine) as s:
            yield s

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[require_hr_admin] = lambda: None
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def manager_id(engine):
    with Session(engine) as s:
        m = Employee(
            name="Priya Nair",
            work_email="priya.nair@product.example",
            job_title="Head of Engineering",
            start_date=date(2020, 1, 1),
        )
        s.add(m)
        s.commit()
        return m.id


def payload(manager_id, **extra):
    return {
        "name": "Jordan Okafor",
        "work_email": "jordan.okafor@product.example",
        "job_title": "Platform engineer",
        "manager_id": manager_id,
        "start_date": "2027-01-11",
        **extra,
    }


def employee_count(engine):
    with Session(engine) as s:
        return s.scalar(select(func.count()).select_from(Employee))


def test_post_employees_returns_201(client, manager_id):
    r = client.post("/employees", json=payload(manager_id))
    assert r.status_code == 201
    assert r.json()["onboarding_started_at"] is None


def test_post_employees_without_hr_admin_is_refused(client, manager_id):
    del app.dependency_overrides[require_hr_admin]
    assert client.post("/employees", json=payload(manager_id)).status_code in (401, 403)


def test_create_with_start_onboarding_sets_started_at(client, manager_id):
    r = client.post("/employees", json=payload(manager_id, start_onboarding=True))
    assert r.json()["onboarding_started_at"] is not None


def test_list_employees_fills_manager_select(client, manager_id):
    assert client.get("/employees").json() == [
        {"id": manager_id, "name": "Priya Nair", "job_title": "Head of Engineering"}
    ]


def test_unknown_manager_is_rejected_on_manager_id(client, engine):
    r = client.post("/employees", json=payload(999))
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "manager_id"]
    assert employee_count(engine) == 0


def test_start_onboarding_marks_started(client, manager_id):
    e = client.post("/employees", json=payload(manager_id)).json()
    assert client.post(f"/employees/{e['id']}/onboarding/start").status_code == 200
    assert client.get(f"/employees/{e['id']}").json()["onboarding_started_at"] is not None


def test_get_unknown_employee_is_404(client):
    assert client.get("/employees/999").status_code == 404


def test_assign_task_before_onboarding_started_is_refused(client, engine, manager_id):
    e = client.post("/employees", json=payload(manager_id)).json()
    r = client.post(f"/employees/{e['id']}/tasks", json={"title": "x"})
    assert r.status_code == 409
    with Session(engine) as s:
        assert s.scalars(select(OnboardingTask)).all() == []


def test_assign_task_after_onboarding_started_assigns(client, manager_id):
    e = client.post("/employees", json=payload(manager_id, start_onboarding=True)).json()
    r = client.post(f"/employees/{e['id']}/tasks", json={"title": "Set up laptop and accounts"})
    assert r.status_code == 201
    titles = [t["title"] for t in client.get(f"/employees/{e['id']}/tasks").json()]
    assert titles == ["Set up laptop and accounts"]


def test_duplicate_work_email_is_rejected(client, manager_id):
    r = client.post("/employees", json=payload(manager_id, work_email="PRIYA.nair@product.example"))
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "work_email"]


def test_duplicate_work_email_creates_no_record(client, engine, manager_id):
    before = employee_count(engine)
    client.post("/employees", json=payload(manager_id, work_email="priya.nair@product.example"))
    assert employee_count(engine) == before
