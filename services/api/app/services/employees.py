from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Employee, OnboardingTask
from app.schemas import EmployeeCreate


class DuplicateWorkEmail(Exception):
    pass


class OnboardingNotStarted(Exception):
    pass


class EmployeeNotFound(Exception):
    pass


def _email_is_held(session: Session, work_email: str) -> bool:
    return session.scalar(select(Employee.id).where(Employee.work_email == work_email)) is not None


def _get(session: Session, employee_id: int) -> Employee:
    employee = session.get(Employee, employee_id)
    if employee is None:
        raise EmployeeNotFound(employee_id)
    return employee


def create_employee(session: Session, data: EmployeeCreate) -> Employee:
    work_email = data.work_email.strip().lower()
    if _email_is_held(session, work_email):
        raise DuplicateWorkEmail(work_email)
    employee = Employee(
        name=data.name.strip(),
        work_email=work_email,
        job_title=data.job_title.strip(),
        manager_id=data.manager_id,
        start_date=data.start_date,
        onboarding_started_at=datetime.now(UTC) if data.start_onboarding else None,
    )
    session.add(employee)
    try:
        session.flush()
    except IntegrityError as error:
        session.rollback()
        if _email_is_held(session, work_email) or "work_email" in str(error.orig):
            raise DuplicateWorkEmail(work_email) from error
        raise
    session.commit()
    return employee


def start_onboarding(session: Session, employee_id: int) -> Employee:
    employee = _get(session, employee_id)
    if employee.onboarding_started_at is None:
        employee.onboarding_started_at = datetime.now(UTC)
        session.commit()
    return employee


def assign_task(session: Session, employee_id: int, title: str) -> OnboardingTask:
    employee = _get(session, employee_id)
    if employee.onboarding_started_at is None:
        raise OnboardingNotStarted(employee_id)
    task = OnboardingTask(employee_id=employee.id, title=title.strip())
    session.add(task)
    session.commit()
    return task
