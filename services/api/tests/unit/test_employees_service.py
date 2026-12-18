from datetime import date

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.models import Base, Employee, OnboardingTask
from app.schemas import EmployeeCreate
from app.services.employees import (
    DuplicateWorkEmail,
    OnboardingNotStarted,
    assign_task,
    create_employee,
    start_onboarding,
)


@pytest.fixture
def session():
    engine = create_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as s:
        yield s


@pytest.fixture
def manager(session):
    m = Employee(
        name="Priya Nair",
        work_email="priya.nair@product.example",
        job_title="Head of Engineering",
        start_date=date(2020, 1, 1),
    )
    session.add(m)
    session.commit()
    return m


def payload(manager, email="jordan.okafor@product.example", **extra):
    return EmployeeCreate(
        name="Jordan Okafor",
        work_email=email,
        job_title="Platform engineer",
        manager_id=manager.id,
        start_date=date(2027, 1, 11),
        **extra,
    )


def count(session):
    return session.scalar(select(func.count()).select_from(Employee))


def test_create_employee_with_unheld_email_creates_record(session, manager):
    e = create_employee(session, payload(manager))
    assert e.id is not None
    assert session.get(Employee, e.id).work_email == "jordan.okafor@product.example"


def test_create_with_start_onboarding_sets_started_at(session, manager):
    e = create_employee(session, payload(manager, start_onboarding=True))
    assert e.onboarding_started_at is not None


def test_create_without_start_leaves_onboarding_not_started(session, manager):
    assert create_employee(session, payload(manager)).onboarding_started_at is None


def test_start_onboarding_marks_started(session, manager):
    e = create_employee(session, payload(manager))
    assert start_onboarding(session, e.id).onboarding_started_at is not None


def test_assign_task_before_onboarding_started_is_refused(session, manager):
    e = create_employee(session, payload(manager))
    with pytest.raises(OnboardingNotStarted):
        assign_task(session, e.id, "Set up laptop and accounts")
    assert session.scalars(select(OnboardingTask)).all() == []


def test_assign_task_after_onboarding_started_assigns(session, manager):
    e = create_employee(session, payload(manager, start_onboarding=True))
    t = assign_task(session, e.id, "Set up laptop and accounts")
    assert t.employee_id == e.id


def test_duplicate_work_email_is_rejected(session, manager):
    with pytest.raises(DuplicateWorkEmail):
        create_employee(session, payload(manager, email="PRIYA.Nair@Product.example"))


def test_duplicate_work_email_creates_no_record(session, manager):
    before = count(session)
    with pytest.raises(DuplicateWorkEmail):
        create_employee(session, payload(manager, email="priya.nair@product.example"))
    assert count(session) == before


def test_unique_constraint_backstop(session, manager, monkeypatch):
    session.add(
        Employee(
            name="Other",
            work_email="priya.nair@product.example",
            job_title="x",
            start_date=date(2027, 1, 1),
        )
    )
    with pytest.raises(IntegrityError):
        session.flush()
    session.rollback()

    # A race: the pre-check sees no holder, so only the constraint can refuse.
    monkeypatch.setattr("app.services.employees._email_is_held", lambda *_: False)
    before = count(session)
    with pytest.raises(DuplicateWorkEmail):
        create_employee(session, payload(manager, email="priya.nair@product.example"))
    assert count(session) == before
